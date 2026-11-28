import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getFirebaseFirestore } from '@/config/firebase';
import type { RegisterPayload, SupportedLanguage, UserProfile } from '@/types';

const USERS_COLLECTION = 'users';

function buildRoleDetails(payload: RegisterPayload): Partial<UserProfile> {
  if (payload.role === 'BUSINESS_OWNER') {
    return {
      businessDetails: {
        businessName: payload.businessName?.trim() ?? '',
        businessLocation: payload.businessLocation?.trim() ?? '',
      },
    };
  }

  if (payload.role === 'TRANSPORT_PROVIDER') {
    return {
      providerDetails: {
        companyName: payload.companyName?.trim() ?? '',
        operatingLocations: payload.operatingLocations?.trim() ?? '',
        businessVerificationInfo: payload.businessVerificationInfo?.trim() ?? '',
      },
    };
  }

  return {
    driverDetails: {
      licenseNumber: payload.licenseNumber?.trim() ?? '',
      ...(payload.providerAssociation?.trim()
        ? { providerAssociation: payload.providerAssociation.trim() }
        : {}),
    },
  };
}

export const userService = {
  async getUserProfile(uid: string): Promise<UserProfile | null> {
    const db = getFirebaseFirestore();
    if (!db) {
      return null;
    }

    const userRef = doc(db, USERS_COLLECTION, uid);
    const snapshot = await getDoc(userRef);
    if (!snapshot.exists()) {
      return null;
    }

    return snapshot.data() as UserProfile;
  },

  async createUserProfile(uid: string, payload: RegisterPayload): Promise<UserProfile> {
    const db = getFirebaseFirestore();
    if (!db) {
      throw new Error('Firestore is not configured.');
    }

    // Security guard: public registration may never create an ADMIN profile.
    if ((payload.role as string) === 'ADMIN') {
      throw new Error('Admin accounts cannot be created through public registration.');
    }

    const userRef = doc(db, USERS_COLLECTION, uid);
    const roleDetails = buildRoleDetails(payload);

    const record = {
      uid,
      fullName: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim(),
      role: payload.role,
      preferredLanguage: payload.preferredLanguage,
      accountStatus: 'ACTIVE' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...roleDetails,
    };

    await setDoc(userRef, record);

    if (payload.role === 'DRIVER') {
      await setDoc(doc(db, 'driverProfiles', uid), {
        uid,
        fullName: payload.fullName.trim(),
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone.trim(),
        licenseNumber: payload.licenseNumber?.trim() ?? '',
        ...(payload.providerAssociation?.trim()
          ? { providerAssociation: payload.providerAssociation.trim() }
          : {}),
        isAvailable: true,
        updatedAt: serverTimestamp(),
      });
    }

    const createdSnapshot = await getDoc(userRef);
    if (createdSnapshot.exists()) {
      return createdSnapshot.data() as UserProfile;
    }

    return {
      ...record,
      createdAt: null,
      updatedAt: null,
    };
  },

  async updatePreferredLanguage(uid: string, preferredLanguage: SupportedLanguage): Promise<void> {
    const db = getFirebaseFirestore();
    if (!db) {
      return;
    }

    const userRef = doc(db, USERS_COLLECTION, uid);
    await updateDoc(userRef, {
      preferredLanguage,
      updatedAt: serverTimestamp(),
    });
  },
};
