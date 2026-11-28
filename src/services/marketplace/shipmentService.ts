import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseFirestore } from '@/config/firebase';
import {
  ELIGIBLE_QUOTATION_SHIPMENT_STATUSES,
  isCancellableShipment,
  isEditableShipment,
} from '@/constants/marketplace';
import type {
  Shipment,
  ShipmentFormPayload,
  ShipmentPrivateDetails,
  ShipmentWithPrivateDetails,
} from '@/types';

const SHIPMENTS_COLLECTION = 'shipments';
const PRIVATE_DETAILS_SUBCOLLECTION = 'privateDetails';
const PRIVATE_CONTACT_DOC = 'contact';

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

function generateShipmentCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `RR-${yy}${mm}${dd}-${suffix}`;
}

export const shipmentService = {
  async getShipmentPrivateDetails(shipmentId: string): Promise<ShipmentPrivateDetails | null> {
    const db = requireDb();
    const ref = doc(
      db,
      SHIPMENTS_COLLECTION,
      shipmentId,
      PRIVATE_DETAILS_SUBCOLLECTION,
      PRIVATE_CONTACT_DOC,
    );
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return null;
    }
    return snap.data() as ShipmentPrivateDetails;
  },

  async getBusinessShipments(businessOwnerUid: string): Promise<ShipmentWithPrivateDetails[]> {
    const db = requireDb();
    const q = query(
      collection(db, SHIPMENTS_COLLECTION),
      where('businessOwnerUid', '==', businessOwnerUid),
      orderBy('createdAt', 'desc'),
    );
    const snap = await getDocs(q);

    const results = await Promise.all(
      snap.docs.map(async (docSnap) => {
        const shipmentData = {
          ...(docSnap.data() as Omit<Shipment, 'id'>),
          id: docSnap.id,
        };
        const privateDetails = await shipmentService
          .getShipmentPrivateDetails(docSnap.id)
          .catch(() => null);
        return {
          ...shipmentData,
          privateDetails,
        };
      }),
    );

    return results;
  },

  async getMarketplaceShipments(): Promise<Shipment[]> {
    const db = requireDb();
    const q = query(
      collection(db, SHIPMENTS_COLLECTION),
      where('status', 'in', [...ELIGIBLE_QUOTATION_SHIPMENT_STATUSES]),
      orderBy('createdAt', 'desc'),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<Shipment, 'id'>),
      id: d.id,
    }));
  },

  async getShipmentById(shipmentId: string): Promise<Shipment | null> {
    const db = requireDb();
    const snap = await getDoc(doc(db, SHIPMENTS_COLLECTION, shipmentId));
    if (!snap.exists()) {
      return null;
    }
    return { ...(snap.data() as Omit<Shipment, 'id'>), id: snap.id };
  },

  async createShipment(
    businessOwnerUid: string,
    payload: ShipmentFormPayload,
  ): Promise<ShipmentWithPrivateDetails> {
    const db = requireDb();
    const shipmentRef = doc(collection(db, SHIPMENTS_COLLECTION));
    const privateRef = doc(
      db,
      SHIPMENTS_COLLECTION,
      shipmentRef.id,
      PRIVATE_DETAILS_SUBCOLLECTION,
      PRIVATE_CONTACT_DOC,
    );

    const shipmentCode = generateShipmentCode();
    const batch = writeBatch(db);

    batch.set(shipmentRef, {
      shipmentCode,
      businessOwnerUid,
      title: payload.title.trim(),
      cargoDescription: payload.cargoDescription.trim(),
      cargoCategory: payload.cargoCategory,
      loadType: payload.loadType,
      pickupVillageTown: payload.pickupVillageTown.trim(),
      pickupDistrict: payload.pickupDistrict.trim(),
      pickupState: payload.pickupState.trim(),
      destinationVillageTown: payload.destinationVillageTown.trim(),
      destinationDistrict: payload.destinationDistrict.trim(),
      destinationState: payload.destinationState.trim(),
      weightKg: Number(payload.weightKg),
      dimensionsCm: {
        length: Number(payload.lengthCm),
        width: Number(payload.widthCm),
        height: Number(payload.heightCm),
      },
      packageCount: Number(payload.packageCount),
      requiredVehicleType: payload.requiredVehicleType,
      pickupDate: payload.pickupDate,
      deliveryDeadline: payload.deliveryDeadline,
      specialHandling: payload.specialHandling.trim(),
      status: payload.targetStatus,
      acceptedQuotationId: null,
      activeBookingId: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(privateRef, {
      shipmentId: shipmentRef.id,
      businessOwnerUid,
      pickupAddress: payload.pickupAddress.trim(),
      destinationAddress: payload.destinationAddress.trim(),
      contactPerson: payload.contactPerson.trim(),
      contactPhone: payload.contactPhone.trim(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    const [createdSnap, privateDetails] = await Promise.all([
      getDoc(shipmentRef),
      shipmentService.getShipmentPrivateDetails(shipmentRef.id),
    ]);

    if (!createdSnap.exists()) {
      throw new Error('Created shipment could not be reloaded.');
    }

    return {
      ...(createdSnap.data() as Omit<Shipment, 'id'>),
      id: createdSnap.id,
      privateDetails,
    };
  },

  async updateShipment(
    shipment: Shipment,
    businessOwnerUid: string,
    payload: ShipmentFormPayload,
  ): Promise<void> {
    if (!isEditableShipment(shipment.status)) {
      throw new Error('This shipment can no longer be edited.');
    }

    const db = requireDb();
    const shipmentRef = doc(db, SHIPMENTS_COLLECTION, shipment.id);
    const privateRef = doc(
      db,
      SHIPMENTS_COLLECTION,
      shipment.id,
      PRIVATE_DETAILS_SUBCOLLECTION,
      PRIVATE_CONTACT_DOC,
    );

    const nextStatus =
      shipment.status === 'quotation_received' && payload.targetStatus === 'open'
        ? 'quotation_received'
        : payload.targetStatus;

    const batch = writeBatch(db);
    batch.update(shipmentRef, {
      title: payload.title.trim(),
      cargoDescription: payload.cargoDescription.trim(),
      cargoCategory: payload.cargoCategory,
      loadType: payload.loadType,
      pickupVillageTown: payload.pickupVillageTown.trim(),
      pickupDistrict: payload.pickupDistrict.trim(),
      pickupState: payload.pickupState.trim(),
      destinationVillageTown: payload.destinationVillageTown.trim(),
      destinationDistrict: payload.destinationDistrict.trim(),
      destinationState: payload.destinationState.trim(),
      weightKg: Number(payload.weightKg),
      dimensionsCm: {
        length: Number(payload.lengthCm),
        width: Number(payload.widthCm),
        height: Number(payload.heightCm),
      },
      packageCount: Number(payload.packageCount),
      requiredVehicleType: payload.requiredVehicleType,
      pickupDate: payload.pickupDate,
      deliveryDeadline: payload.deliveryDeadline,
      specialHandling: payload.specialHandling.trim(),
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    batch.set(
      privateRef,
      {
        shipmentId: shipment.id,
        businessOwnerUid,
        pickupAddress: payload.pickupAddress.trim(),
        destinationAddress: payload.destinationAddress.trim(),
        contactPerson: payload.contactPerson.trim(),
        contactPhone: payload.contactPhone.trim(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    await batch.commit();
  },

  async cancelShipment(shipment: Shipment): Promise<void> {
    if (!isCancellableShipment(shipment.status)) {
      throw new Error('Only unbooked shipments can be cancelled directly.');
    }

    const db = requireDb();
    await updateDoc(doc(db, SHIPMENTS_COLLECTION, shipment.id), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  },
};
