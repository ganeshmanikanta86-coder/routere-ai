import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFirebaseFirestore } from '@/config/firebase';
import { isEligibleForQuotations } from '@/constants/marketplace';
import type {
  ProviderProfile,
  Quotation,
  QuotationPayload,
  Shipment,
  Vehicle,
} from '@/types';

const QUOTATIONS_COLLECTION = 'quotations';
const SHIPMENTS_COLLECTION = 'shipments';

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

export const quotationService = {
  async getQuotationsForShipment(shipmentId: string): Promise<Quotation[]> {
    const db = requireDb();
    const q = query(
      collection(db, QUOTATIONS_COLLECTION),
      where('shipmentId', '==', shipmentId),
      orderBy('createdAt', 'desc'),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Quotation, 'id'>), id: d.id }));
  },

  async getQuotationsForBusinessOwner(businessOwnerUid: string): Promise<Quotation[]> {
    const db = requireDb();
    const q = query(
      collection(db, QUOTATIONS_COLLECTION),
      where('businessOwnerUid', '==', businessOwnerUid),
      orderBy('createdAt', 'desc'),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Quotation, 'id'>), id: d.id }));
  },

  async getQuotationsForProvider(providerUid: string): Promise<Quotation[]> {
    const db = requireDb();
    const q = query(
      collection(db, QUOTATIONS_COLLECTION),
      where('providerUid', '==', providerUid),
      orderBy('createdAt', 'desc'),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Quotation, 'id'>), id: d.id }));
  },

  async submitQuotation(
    provider: ProviderProfile,
    vehicle: Vehicle,
    shipment: Shipment,
    payload: QuotationPayload,
  ): Promise<string> {
    const db = requireDb();

    if (!vehicle.isActive) {
      throw new Error('Selected vehicle is inactive.');
    }

    if (vehicle.maxLoadCapacityKg < shipment.weightKg) {
      throw new Error('Selected vehicle capacity is lower than the cargo weight.');
    }

    const offeredPrice = Number(payload.offeredPrice);
    const additionalCharges = Number(payload.additionalCharges || 0);
    if (offeredPrice <= 0 || additionalCharges < 0) {
      throw new Error('Quotation pricing must be valid.');
    }

    // Check if this provider already has an active pending quotation for this shipment
    const existingSnap = await getDocs(
      query(
        collection(db, QUOTATIONS_COLLECTION),
        where('providerUid', '==', provider.uid),
        where('shipmentId', '==', shipment.id),
      ),
    );
    const hasPending = existingSnap.docs.some((d) => d.data().status === 'pending');
    if (hasPending) {
      throw new Error(
        'You already have a pending quotation on this shipment. Edit or withdraw your existing quotation instead.',
      );
    }

    const quotationRef = doc(collection(db, QUOTATIONS_COLLECTION));
    const shipmentRef = doc(db, SHIPMENTS_COLLECTION, shipment.id);

    await runTransaction(db, async (tx) => {
      const shipmentSnap = await tx.get(shipmentRef);
      if (!shipmentSnap.exists()) {
        throw new Error('Shipment no longer exists.');
      }

      const currentShipment = shipmentSnap.data() as Omit<Shipment, 'id'>;
      if (!isEligibleForQuotations(currentShipment.status)) {
        throw new Error('This shipment is no longer accepting quotations.');
      }

      const quotationRecord: Record<string, unknown> = {
        shipmentId: shipment.id,
        shipmentCode: currentShipment.shipmentCode,
        shipmentTitle: currentShipment.title,
        businessOwnerUid: currentShipment.businessOwnerUid,
        providerUid: provider.uid,
        providerCompanyName: provider.companyName,
        providerVerificationStatus: provider.verificationStatus,
        vehicleId: vehicle.id,
        vehicleRegistration: vehicle.registrationNumber,
        vehicleType: vehicle.vehicleType,
        vehicleCapacityKg: vehicle.maxLoadCapacityKg,
        offeredPrice,
        additionalCharges,
        totalPrice: offeredPrice + additionalCharges,
        estimatedPickupDate: payload.estimatedPickupDate,
        estimatedDeliveryDate: payload.estimatedDeliveryDate,
        message: payload.message.trim(),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (typeof provider.ratingAverage === 'number') {
        quotationRecord.providerRating = provider.ratingAverage;
      }

      tx.set(quotationRef, quotationRecord);

      if (currentShipment.status === 'open') {
        tx.update(shipmentRef, {
          status: 'quotation_received',
          updatedAt: serverTimestamp(),
        });
      }
    });

    return quotationRef.id;
  },

  async updateQuotation(
    quotation: Quotation,
    vehicle: Vehicle,
    shipmentWeightKg: number | null,
    payload: Omit<QuotationPayload, 'shipmentId'>,
  ): Promise<void> {
    if (quotation.status !== 'pending') {
      throw new Error('Only pending quotations can be edited.');
    }
    if (!vehicle.isActive) {
      throw new Error('Selected vehicle is inactive.');
    }
    if (shipmentWeightKg !== null && vehicle.maxLoadCapacityKg < shipmentWeightKg) {
      throw new Error('Selected vehicle capacity is lower than the cargo weight.');
    }

    const offeredPrice = Number(payload.offeredPrice);
    const additionalCharges = Number(payload.additionalCharges || 0);
    if (offeredPrice <= 0 || additionalCharges < 0) {
      throw new Error('Quotation pricing must be valid.');
    }

    const db = requireDb();
    await updateDoc(doc(db, QUOTATIONS_COLLECTION, quotation.id), {
      vehicleId: vehicle.id,
      vehicleRegistration: vehicle.registrationNumber,
      vehicleType: vehicle.vehicleType,
      vehicleCapacityKg: vehicle.maxLoadCapacityKg,
      offeredPrice,
      additionalCharges,
      totalPrice: offeredPrice + additionalCharges,
      estimatedPickupDate: payload.estimatedPickupDate,
      estimatedDeliveryDate: payload.estimatedDeliveryDate,
      message: payload.message.trim(),
      updatedAt: serverTimestamp(),
    });
  },

  async withdrawQuotation(quotation: Quotation): Promise<void> {
    if (quotation.status !== 'pending') {
      throw new Error('Only pending quotations can be withdrawn.');
    }

    const db = requireDb();
    await updateDoc(doc(db, QUOTATIONS_COLLECTION, quotation.id), {
      status: 'withdrawn',
      updatedAt: serverTimestamp(),
    });
  },
};
