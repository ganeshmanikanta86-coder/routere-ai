import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { useTranslation } from 'react-i18next';
import { getFirebaseAuth, isFirebaseConfigured } from '@/config/firebase';
import { isSupportedLanguage, STORAGE_LANGUAGE_KEY } from '@/configuration/i18n';
import { authService, userService } from '@/services';
import type { SupportedLanguage, UserProfile } from '@/types';
import { AuthContext } from './authContextObject';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const { i18n } = useTranslation();
  const firebaseConfigured = isFirebaseConfigured();

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(firebaseConfigured);
  const [profileError, setProfileError] = useState<string | null>(null);
  const profileRef = useRef<UserProfile | null>(null);

  const applyLanguagePreference = useCallback(
    async (loadedProfile: UserProfile | null) => {
      if (loadedProfile && isSupportedLanguage(loadedProfile.preferredLanguage)) {
        if (i18n.language !== loadedProfile.preferredLanguage) {
          await i18n.changeLanguage(loadedProfile.preferredLanguage);
        }
        try {
          window.localStorage.setItem(STORAGE_LANGUAGE_KEY, loadedProfile.preferredLanguage);
        } catch {
          // Ignore restricted storage environments.
        }
      }
    },
    [i18n],
  );

  const loadUserProfile = useCallback(
    async (user: User): Promise<UserProfile | null> => {
      try {
        setProfileError(null);
        let loadedProfile = await userService.getUserProfile(user.uid);
        if (!loadedProfile && profileRef.current?.uid === user.uid) {
          loadedProfile = profileRef.current;
        }
        profileRef.current = loadedProfile;
        setProfile(loadedProfile);
        await applyLanguagePreference(loadedProfile);
        return loadedProfile;
      } catch {
        setProfileError('Unable to load your user profile from Firestore.');
        profileRef.current = null;
        setProfile(null);
        return null;
      }
    },
    [applyLanguagePreference],
  );

  const establishSession = useCallback(
    (nextProfile: UserProfile) => {
      const currentUser = getFirebaseAuth()?.currentUser ?? null;
      if (currentUser) {
        setFirebaseUser(currentUser);
      }
      profileRef.current = nextProfile;
      setProfile(nextProfile);
      setProfileError(null);
      setIsInitializing(false);
      void applyLanguagePreference(nextProfile);
    },
    [applyLanguagePreference],
  );

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await loadUserProfile(user);
      } else {
        profileRef.current = null;
        setProfile(null);
        setProfileError(null);
      }
      setIsInitializing(false);
    });

    return () => unsubscribe();
  }, [loadUserProfile]);

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    const activeUser = getFirebaseAuth()?.currentUser ?? firebaseUser;
    if (!activeUser) {
      profileRef.current = null;
      setProfile(null);
      return null;
    }
    setFirebaseUser(activeUser);
    return loadUserProfile(activeUser);
  }, [firebaseUser, loadUserProfile]);

  const logout = useCallback(async (): Promise<void> => {
    await authService.logout();
    profileRef.current = null;
    setFirebaseUser(null);
    setProfile(null);
    setProfileError(null);
  }, []);

  const syncPreferredLanguage = useCallback(
    async (language: SupportedLanguage): Promise<void> => {
      await i18n.changeLanguage(language);
      try {
        window.localStorage.setItem(STORAGE_LANGUAGE_KEY, language);
      } catch {
        // Ignore restricted storage environments.
      }

      if (firebaseUser && profile && profile.preferredLanguage !== language) {
        setProfile((prev) => {
          const updated = prev ? { ...prev, preferredLanguage: language } : prev;
          profileRef.current = updated;
          return updated;
        });
        try {
          await userService.updatePreferredLanguage(firebaseUser.uid, language);
        } catch {
          // Preference still persists locally if Firestore write temporarily fails.
        }
      }
    },
    [firebaseUser, i18n, profile],
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseConfigured,
        firebaseUser,
        profile,
        isInitializing,
        profileError,
        refreshProfile,
        establishSession,
        logout,
        syncPreferredLanguage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
