import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  query,
} from 'firebase/firestore';
import { getFirebaseFirestore } from '@/config/firebase';
import type { DriverDirectoryProfile, UserProfile } from '@/types';

const DRIVER_PROFILES_COLLECTION = 'driverProfiles';

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

export const driverService = {
  async getDriverProfile(uid: string): Promise<DriverDirectoryProfile | null> {
    const db = requireDb();
    const snap = await getDoc(doc(db, DRIVER_PROFILES_COLLECTION, uid));
    if (!snap.exists()) {
      return null;
    }
    return snap.data() as DriverDirectoryProfile;
  },

  async ensureDriverProfile(userProfile: UserProfile): Promise<DriverDirectoryProfile> {
    const db = requireDb();
    const ref = doc(db, DRIVER_PROFILES_COLLECTION, userProfile.uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return existing.data() as DriverDirectoryProfile;
    }

    const record = {
      uid: userProfile.uid,
      fullName: userProfile.fullName,
      email: userProfile.email,
      phone: userProfile.phone,
      licenseNumber: userProfile.driverDetails?.licenseNumber ?? '',
      ...(userProfile.driverDetails?.providerAssociation
        ? { providerAssociation: userProfile.driverDetails.providerAssociation }
        : {}),
      isAvailable: true,
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, record);
    const saved = await getDoc(ref);
    return (saved.exists() ? saved.data() : { ...record, updatedAt: null }) as DriverDirectoryProfile;
  },

  async setDriverAvailability(uid: string, isAvailable: boolean, userProfile: UserProfile): Promise<void> {
    const db = requireDb();
    const ref = doc(db, DRIVER_PROFILES_COLLECTION, uid);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid,
        fullName: userProfile.fullName,
        email: userProfile.email,
        phone: userProfile.phone,
        licenseNumber: userProfile.driverDetails?.licenseNumber ?? '',
        ...(userProfile.driverDetails?.providerAssociation
          ? { providerAssociation: userProfile.driverDetails.providerAssociation }
          : {}),
        isAvailable,
        updatedAt: serverTimestamp(),
      });
      return;
    }
    await updateDoc(ref, {
      isAvailable,
      updatedAt: serverTimestamp(),
    });
  },

  async listAvailableDrivers(): Promise<DriverDirectoryProfile[]> {
    const db = requireDb();
    const q = query(
      collection(db, DRIVER_PROFILES_COLLECTION),
      where('isAvailable', '==', true),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DriverDirectoryProfile);
  },
};
