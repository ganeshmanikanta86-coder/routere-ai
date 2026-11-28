import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFirebaseFirestore } from '@/config/firebase';
import type { Vehicle, VehiclePayload } from '@/types';

const VEHICLES_COLLECTION = 'vehicles';

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

export const vehicleService = {
  async getProviderVehicles(providerUid: string): Promise<Vehicle[]> {
    const db = requireDb();
    const q = query(
      collection(db, VEHICLES_COLLECTION),
      where('providerUid', '==', providerUid),
      orderBy('createdAt', 'desc'),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Vehicle, 'id'>), id: d.id }));
  },

  async createVehicle(providerUid: string, payload: VehiclePayload): Promise<Vehicle> {
    const db = requireDb();
    const ref = doc(collection(db, VEHICLES_COLLECTION));

    const record = {
      providerUid,
      registrationNumber: payload.registrationNumber.trim().toUpperCase(),
      vehicleType: payload.vehicleType,
      maxLoadCapacityKg: Number(payload.maxLoadCapacityKg),
      dimensionsCm: {
        length: Number(payload.lengthCm),
        width: Number(payload.widthCm),
        height: Number(payload.heightCm),
      },
      fuelType: payload.fuelType,
      serviceArea: payload.serviceArea.trim(),
      availabilityStatus: payload.isActive ? payload.availabilityStatus : 'inactive',
      isActive: payload.isActive,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, record);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Failed to load created vehicle.');
    }
    return { ...(snap.data() as Omit<Vehicle, 'id'>), id: snap.id };
  },

  async updateVehicle(vehicleId: string, payload: VehiclePayload): Promise<Vehicle> {
    const db = requireDb();
    const ref = doc(db, VEHICLES_COLLECTION, vehicleId);

    await updateDoc(ref, {
      registrationNumber: payload.registrationNumber.trim().toUpperCase(),
      vehicleType: payload.vehicleType,
      maxLoadCapacityKg: Number(payload.maxLoadCapacityKg),
      dimensionsCm: {
        length: Number(payload.lengthCm),
        width: Number(payload.widthCm),
        height: Number(payload.heightCm),
      },
      fuelType: payload.fuelType,
      serviceArea: payload.serviceArea.trim(),
      availabilityStatus: payload.isActive ? payload.availabilityStatus : 'inactive',
      isActive: payload.isActive,
      updatedAt: serverTimestamp(),
    });

    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Vehicle not found after update.');
    }
    return { ...(snap.data() as Omit<Vehicle, 'id'>), id: snap.id };
  },

  async setVehicleActiveState(vehicleId: string, isActive: boolean): Promise<void> {
    const db = requireDb();
    await updateDoc(doc(db, VEHICLES_COLLECTION, vehicleId), {
      isActive,
      availabilityStatus: isActive ? 'available' : 'inactive',
      updatedAt: serverTimestamp(),
    });
  },
};
