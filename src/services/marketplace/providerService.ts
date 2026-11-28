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
} from 'firebase/firestore';
import { getFirebaseFirestore } from '@/config/firebase';
import type {
  ProviderProfile,
  ProviderProfilePayload,
  ProviderVerificationStatus,
} from '@/types';

const PROVIDERS_COLLECTION = 'providers';

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

export const providerService = {
  async getProviderProfile(uid: string): Promise<ProviderProfile | null> {
    const db = requireDb();
    const snap = await getDoc(doc(db, PROVIDERS_COLLECTION, uid));
    if (!snap.exists()) {
      return null;
    }
    return snap.data() as ProviderProfile;
  },

  async listAllProviders(): Promise<ProviderProfile[]> {
    const db = requireDb();
    const q = query(collection(db, PROVIDERS_COLLECTION), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ProviderProfile);
  },

  async upsertProviderProfile(
    uid: string,
    payload: ProviderProfilePayload,
  ): Promise<ProviderProfile> {
    const db = requireDb();
    const ref = doc(db, PROVIDERS_COLLECTION, uid);
    const existing = await getDoc(ref);

    const sanitized = {
      companyName: payload.companyName.trim(),
      ownerName: payload.ownerName.trim(),
      phone: payload.phone.trim(),
      email: payload.email.trim().toLowerCase(),
      businessAddress: payload.businessAddress.trim(),
      district: payload.district.trim(),
      state: payload.state.trim(),
      serviceAreas: payload.serviceAreas.map((s) => s.trim()).filter(Boolean),
      transportCategories: payload.transportCategories,
      companyDescription: payload.companyDescription.trim(),
      updatedAt: serverTimestamp(),
    };

    if (existing.exists()) {
      await updateDoc(ref, sanitized);
    } else {
      await setDoc(ref, {
        uid,
        ...sanitized,
        verificationStatus: 'pending' as ProviderVerificationStatus,
        createdAt: serverTimestamp(),
      });
    }

    const saved = await getDoc(ref);
    if (!saved.exists()) {
      throw new Error('Failed to load saved provider profile.');
    }
    return saved.data() as ProviderProfile;
  },

  async updateVerificationStatus(
    providerUid: string,
    verificationStatus: ProviderVerificationStatus,
  ): Promise<void> {
    const db = requireDb();
    await updateDoc(doc(db, PROVIDERS_COLLECTION, providerUid), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
  },
};
