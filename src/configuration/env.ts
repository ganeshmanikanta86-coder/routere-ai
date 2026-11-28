export interface FirebasePublicConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export interface AppEnvironment {
  appName: string;
  appEnv: 'development' | 'staging' | 'production';
  apiBaseUrl: string;
  firebase: FirebasePublicConfig;
}

function readEnvString(value: string | undefined, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function normalizeAppEnv(value: string | undefined): AppEnvironment['appEnv'] {
  if (value === 'production' || value === 'staging') {
    return value;
  }
  return 'development';
}

export const env: AppEnvironment = {
  appName: readEnvString(import.meta.env.VITE_APP_NAME, 'RuralRoute AI'),
  appEnv: normalizeAppEnv(import.meta.env.VITE_APP_ENV),
  apiBaseUrl: readEnvString(import.meta.env.VITE_API_BASE_URL),
  firebase: {
    apiKey: readEnvString(import.meta.env.VITE_FIREBASE_API_KEY),
    authDomain: readEnvString(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
    projectId: readEnvString(import.meta.env.VITE_FIREBASE_PROJECT_ID),
    storageBucket: readEnvString(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
    messagingSenderId: readEnvString(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
    appId: readEnvString(import.meta.env.VITE_FIREBASE_APP_ID),
    measurementId: readEnvString(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID) || undefined,
  },
};
