import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { getFirebaseFirestore } from '@/config/firebase';
import { BOOKING_TRANSITIONS, isEligibleForQuotations } from '@/constants/marketplace';
import type { Booking, BookingStatus, Quotation, Shipment } from '@/types';

const BOOKINGS_COLLECTION = 'bookings';
const SHIPMENTS_COLLECTION = 'shipments';
const QUOTATIONS_COLLECTION = 'quotations';

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

function generateBookingCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `BK-${yy}${mm}-${suffix}`;
}

export const bookingService = {
  async getBusinessBookings(businessOwnerUid: string): Promise<Booking[]> {
    const db = requireDb();
    const q = query(
      collection(db, BOOKINGS_COLLECTION),
      where('businessOwnerUid', '==', businessOwnerUid),
      orderBy('createdAt', 'desc'),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Booking, 'id'>), id: d.id }));
  },

  async getProviderBookings(providerUid: string): Promise<Booking[]> {
    const db = requireDb();
    const q = query(
      collection(db, BOOKINGS_COLLECTION),
      where('providerUid', '==', providerUid),
      orderBy('createdAt', 'desc'),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Booking, 'id'>), id: d.id }));
  },

  async getDriverBookings(driverUid: string): Promise<Booking[]> {
    const db = requireDb();
    const q = query(
      collection(db, BOOKINGS_COLLECTION),
      where('assignedDriverUid', '==', driverUid),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<Booking, 'id'>), id: d.id }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  },

  async assignDriverToBooking(
    bookingId: string,
    providerUid: string,
    driver: { uid: string; fullName: string; phone: string },
  ): Promise<void> {
    const db = requireDb();
    const bookingRef = doc(db, BOOKINGS_COLLECTION, bookingId);

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) {
        throw new Error('Booking not found.');
      }
      const booking = snap.data() as Omit<Booking, 'id'>;
      if (booking.providerUid !== providerUid) {
        throw new Error('You are not authorized to assign a driver to this booking.');
      }
      if (booking.status !== 'confirmed' && booking.status !== 'provider_assigned') {
        throw new Error('Drivers can only be assigned before pickup starts.');
      }

      tx.update(bookingRef, {
        assignedDriverUid: driver.uid,
        assignedDriverName: driver.fullName,
        assignedDriverPhone: driver.phone,
        status: 'provider_assigned' as BookingStatus,
        updatedAt: serverTimestamp(),
      });
    });
  },

  /**
   * Atomically creates a confirmed booking, marks the shipment as 'booked',
   * marks the selected quotation as 'accepted', and rejects competing pending quotations.
   * Protected by both Firestore runTransaction and Firestore Security Rules (getAfter).
   */
  async confirmBookingFromQuotation(
    businessOwnerUid: string,
    shipmentId: string,
    selectedQuotationId: string,
  ): Promise<string> {
    const db = requireDb();

    // Pre-fetch quotation document IDs on this shipment so competing pending quotes
    // can be rejected atomically within the same Firestore transaction.
    const shipmentQuotesSnap = await getDocs(
      query(
        collection(db, QUOTATIONS_COLLECTION),
        where('shipmentId', '==', shipmentId),
        where('businessOwnerUid', '==', businessOwnerUid),
      ),
    );
    const competingQuoteIds = shipmentQuotesSnap.docs
      .filter((d) => d.id !== selectedQuotationId && d.data().status === 'pending')
      .map((d) => d.id);

    const bookingRef = doc(collection(db, BOOKINGS_COLLECTION));
    const shipmentRef = doc(db, SHIPMENTS_COLLECTION, shipmentId);
    const selectedQuoteRef = doc(db, QUOTATIONS_COLLECTION, selectedQuotationId);

    await runTransaction(db, async (tx) => {
      const shipmentSnap = await tx.get(shipmentRef);
      if (!shipmentSnap.exists()) {
        throw new Error('Shipment not found.');
      }

      const shipment = shipmentSnap.data() as Omit<Shipment, 'id'>;
      if (shipment.businessOwnerUid !== businessOwnerUid) {
        throw new Error('You are not authorized to book this shipment.');
      }
      if (shipment.activeBookingId !== null) {
        throw new Error('This shipment already has an active booking.');
      }
      if (!isEligibleForQuotations(shipment.status)) {
        throw new Error('This shipment is no longer open for booking.');
      }

      const selectedQuoteSnap = await tx.get(selectedQuoteRef);
      if (!selectedQuoteSnap.exists()) {
        throw new Error('Selected quotation not found.');
      }

      const quotation = selectedQuoteSnap.data() as Omit<Quotation, 'id'>;
      if (quotation.shipmentId !== shipmentId) {
        throw new Error('Quotation does not match the target shipment.');
      }
      if (quotation.status !== 'pending') {
        throw new Error('Selected quotation is no longer pending.');
      }

      const competingRefsToReject: ReturnType<typeof doc>[] = [];
      for (const competingId of competingQuoteIds) {
        const compRef = doc(db, QUOTATIONS_COLLECTION, competingId);
        const compSnap = await tx.get(compRef);
        if (compSnap.exists() && compSnap.data().status === 'pending') {
          competingRefsToReject.push(compRef);
        }
      }

      const pickupSummary = `${shipment.pickupVillageTown}, ${shipment.pickupDistrict}, ${shipment.pickupState}`;
      const destinationSummary = `${shipment.destinationVillageTown}, ${shipment.destinationDistrict}, ${shipment.destinationState}`;

      tx.set(bookingRef, {
        bookingCode: generateBookingCode(),
        shipmentId,
        shipmentCode: shipment.shipmentCode,
        shipmentTitle: shipment.title,
        selectedQuotationId,
        businessOwnerUid,
        providerUid: quotation.providerUid,
        providerCompanyName: quotation.providerCompanyName,
        selectedVehicleId: quotation.vehicleId,
        vehicleRegistration: quotation.vehicleRegistration,
        vehicleType: quotation.vehicleType,
        pickupSummary,
        destinationSummary,
        basePrice: quotation.offeredPrice,
        additionalCharges: quotation.additionalCharges,
        finalAgreedPrice: quotation.totalPrice,
        estimatedPickupDate: quotation.estimatedPickupDate,
        estimatedDeliveryDate: quotation.estimatedDeliveryDate,
        status: 'confirmed' as BookingStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.update(shipmentRef, {
        status: 'booked',
        activeBookingId: bookingRef.id,
        acceptedQuotationId: selectedQuotationId,
        updatedAt: serverTimestamp(),
      });

      tx.update(selectedQuoteRef, {
        status: 'accepted',
        updatedAt: serverTimestamp(),
      });

      for (const compRef of competingRefsToReject) {
        tx.update(compRef, {
          status: 'rejected',
          updatedAt: serverTimestamp(),
        });
      }
    });

    return bookingRef.id;
  },

  async advanceBookingStatus(bookingId: string, nextStatus: BookingStatus): Promise<void> {
    const db = requireDb();
    const bookingRef = doc(db, BOOKINGS_COLLECTION, bookingId);

    await runTransaction(db, async (tx) => {
      const bookingSnap = await tx.get(bookingRef);
      if (!bookingSnap.exists()) {
        throw new Error('Booking not found.');
      }

      const booking = bookingSnap.data() as Omit<Booking, 'id'>;
      const allowedNext = BOOKING_TRANSITIONS[booking.status];
      if (!allowedNext.includes(nextStatus)) {
        throw new Error(`Invalid booking transition from ${booking.status} to ${nextStatus}.`);
      }

      const shipmentRef = doc(db, SHIPMENTS_COLLECTION, booking.shipmentId);
      const shipmentSnap = await tx.get(shipmentRef);

      tx.update(bookingRef, {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      if (shipmentSnap.exists()) {
        const currentShipmentStatus = shipmentSnap.data().status as string;
        if (nextStatus === 'in_transit' && currentShipmentStatus === 'booked') {
          tx.update(shipmentRef, {
            status: 'in_transit',
            updatedAt: serverTimestamp(),
          });
        } else if (nextStatus === 'delivered' && currentShipmentStatus === 'in_transit') {
          tx.update(shipmentRef, {
            status: 'delivered',
            updatedAt: serverTimestamp(),
          });
        } else if (nextStatus === 'cancelled' && currentShipmentStatus === 'booked') {
          tx.update(shipmentRef, {
            status: 'cancelled',
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  },
};
