import { createContext } from 'react';
import type { User } from 'firebase/auth';
import type { SupportedLanguage, UserProfile } from '@/types';

export interface AuthContextValue {
  firebaseConfigured: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  isInitializing: boolean;
  profileError: string | null;
  refreshProfile: () => Promise<UserProfile | null>;
  establishSession: (nextProfile: UserProfile) => void;
  logout: () => Promise<void>;
  syncPreferredLanguage: (language: SupportedLanguage) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
