import { getFirebaseDiagnostics, getFirebaseStorage } from '@/config/firebase';

export const storageService = {
  isConfigured(): boolean {
    return getFirebaseDiagnostics().services.storage;
  },

  getStorageInstance() {
    return getFirebaseStorage();
  },
};
