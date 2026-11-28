import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported, type Analytics } from 'firebase/analytics';
import { browserLocalPersistence, getAuth, setPersistence, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { env } from '@/configuration/env';

export type FirebaseEnvKey =
  | 'VITE_FIREBASE_API_KEY'
  | 'VITE_FIREBASE_AUTH_DOMAIN'
  | 'VITE_FIREBASE_PROJECT_ID'
  | 'VITE_FIREBASE_STORAGE_BUCKET'
  | 'VITE_FIREBASE_MESSAGING_SENDER_ID'
  | 'VITE_FIREBASE_APP_ID';

export interface FirebaseDiagnostics {
  projectId: string | null;
  configured: boolean;
  missingEnvKeys: FirebaseEnvKey[];
  services: {
    auth: boolean;
    firestore: boolean;
    storage: boolean;
    analytics: boolean;
  };
}

const PLACEHOLDER_PREFIXES = ['your-', 'placeholder', 'replace-', '<'];

function isUsableValue(value: string | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return !PLACEHOLDER_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

export function getFirebaseDiagnostics(): FirebaseDiagnostics {
  const { apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId, measurementId } =
    env.firebase;

  const missingEnvKeys: FirebaseEnvKey[] = [];
  if (!isUsableValue(apiKey)) missingEnvKeys.push('VITE_FIREBASE_API_KEY');
  if (!isUsableValue(authDomain)) missingEnvKeys.push('VITE_FIREBASE_AUTH_DOMAIN');
  if (!isUsableValue(projectId)) missingEnvKeys.push('VITE_FIREBASE_PROJECT_ID');
  if (!isUsableValue(storageBucket)) missingEnvKeys.push('VITE_FIREBASE_STORAGE_BUCKET');
  if (!isUsableValue(messagingSenderId)) missingEnvKeys.push('VITE_FIREBASE_MESSAGING_SENDER_ID');
  if (!isUsableValue(appId)) missingEnvKeys.push('VITE_FIREBASE_APP_ID');

  const coreReady =
    isUsableValue(apiKey) &&
    isUsableValue(authDomain) &&
    isUsableValue(projectId) &&
    isUsableValue(appId);

  const storageReady = coreReady && isUsableValue(storageBucket);
  const analyticsReady = coreReady && isUsableValue(measurementId);
  const allConfigured = missingEnvKeys.length === 0;

  return {
    projectId: isUsableValue(projectId) ? projectId.trim() : null,
    configured: allConfigured,
    missingEnvKeys,
    services: {
      auth: coreReady,
      firestore: coreReady,
      storage: storageReady,
      analytics: analyticsReady,
    },
  };
}

export function isFirebaseConfigured(): boolean {
  return getFirebaseDiagnostics().configured;
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let cachedStorage: FirebaseStorage | null = null;
let cachedAnalytics: Analytics | null = null;
let persistenceInitialized = false;

export function getFirebaseApp(): FirebaseApp | null {
  const diagnostics = getFirebaseDiagnostics();
  if (!diagnostics.services.auth) {
    return null;
  }

  if (cachedApp) {
    return cachedApp;
  }

  cachedApp = getApps().length > 0 ? getApp() : initializeApp(env.firebase);
  return cachedApp;
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) {
    return null;
  }

  if (!cachedAuth) {
    cachedAuth = getAuth(app);
  }

  if (!persistenceInitialized) {
    persistenceInitialized = true;
    void setPersistence(cachedAuth, browserLocalPersistence).catch(() => {
      // Browser storage may be restricted in private browsing contexts; Firebase falls back safely.
    });
  }

  return cachedAuth;
}

export function getFirebaseFirestore(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) {
    return null;
  }

  if (!cachedDb) {
    cachedDb = getFirestore(app);
  }

  return cachedDb;
}

export function getFirebaseStorage(): FirebaseStorage | null {
  const diagnostics = getFirebaseDiagnostics();
  if (!diagnostics.services.storage) {
    return null;
  }

  const app = getFirebaseApp();
  if (!app) {
    return null;
  }

  if (!cachedStorage) {
    cachedStorage = getStorage(app);
  }

  return cachedStorage;
}

export async function getFirebaseAnalytics(): Promise<Analytics | null> {
  const diagnostics = getFirebaseDiagnostics();
  if (!diagnostics.services.analytics || typeof window === 'undefined') {
    return null;
  }

  const app = getFirebaseApp();
  if (!app) {
    return null;
  }

  if (cachedAnalytics) {
    return cachedAnalytics;
  }

  const supported = await isAnalyticsSupported().catch(() => false);
  if (!supported) {
    return null;
  }

  cachedAnalytics = getAnalytics(app);
  return cachedAnalytics;
}
