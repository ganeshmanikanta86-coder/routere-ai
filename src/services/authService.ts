import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  getFirebaseAuth,
  getFirebaseDiagnostics,
  isFirebaseConfigured,
} from '@/config/firebase';
import type {
  AuthActionResult,
  LoginPayload,
  RegisterPayload,
  UserProfile,
} from '@/types';
import { userService } from './userService';

function mapFirebaseAuthError(error: unknown): AuthActionResult<never> {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
      case 'auth/invalid-email':
        return {
          ok: false,
          code: 'INVALID_CREDENTIALS',
          messageKey: 'auth.errors.invalidCredentials',
          fallbackMessage: 'Invalid email or password. Please check your credentials and try again.',
        };
      case 'auth/email-already-in-use':
        return {
          ok: false,
          code: 'EMAIL_IN_USE',
          messageKey: 'auth.errors.emailInUse',
          fallbackMessage: 'An account with this email address already exists.',
        };
      case 'auth/weak-password':
        return {
          ok: false,
          code: 'WEAK_PASSWORD',
          messageKey: 'auth.errors.weakPassword',
          fallbackMessage: 'Password must be stronger. Use at least 8 characters.',
        };
      case 'auth/too-many-requests':
        return {
          ok: false,
          code: 'TOO_MANY_REQUESTS',
          messageKey: 'auth.errors.tooManyRequests',
          fallbackMessage: 'Too many attempts. Please wait a moment and try again.',
        };
      case 'auth/network-request-failed':
        return {
          ok: false,
          code: 'NETWORK_ERROR',
          messageKey: 'auth.errors.networkError',
          fallbackMessage: 'Network error while contacting authentication service.',
        };
      default:
        break;
    }
  }

  return {
    ok: false,
    code: 'UNEXPECTED_ERROR',
    messageKey: 'auth.errors.unexpected',
    fallbackMessage: 'Authentication request could not be completed. Please try again.',
  };
}

export const authService = {
  isConfigured(): boolean {
    return isFirebaseConfigured();
  },

  getDiagnostics() {
    return getFirebaseDiagnostics();
  },

  async signIn(payload: LoginPayload): Promise<AuthActionResult<UserProfile>> {
    const email = payload.email.trim();
    if (!email || !payload.password) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        messageKey: 'auth.errors.missingCredentials',
        fallbackMessage: 'Email and password are required.',
      };
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      return {
        ok: false,
        code: 'AUTH_NOT_CONFIGURED',
        messageKey: 'auth.errors.notConfigured',
        fallbackMessage:
          'Firebase Authentication is not configured yet. Add VITE_FIREBASE_* variables to .env.local.',
      };
    }

    try {
      const credential = await signInWithEmailAndPassword(auth, email, payload.password);
      const profile = await userService.getUserProfile(credential.user.uid);

      if (!profile) {
        await signOut(auth);
        return {
          ok: false,
          code: 'PROFILE_MISSING',
          messageKey: 'auth.errors.profileMissing',
          fallbackMessage:
            'Your authentication account exists, but no Firestore user profile was found. Contact support or an administrator.',
        };
      }

      return {
        ok: true,
        code: 'SUCCESS',
        data: profile,
        fallbackMessage: 'Signed in successfully.',
      };
    } catch (error) {
      return mapFirebaseAuthError(error);
    }
  },

  async register(payload: RegisterPayload): Promise<AuthActionResult<UserProfile>> {
    if ((payload.role as string) === 'ADMIN') {
      return {
        ok: false,
        code: 'ADMIN_REGISTRATION_BLOCKED',
        messageKey: 'auth.errors.adminBlocked',
        fallbackMessage: 'Admin accounts cannot be created through public registration.',
      };
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      return {
        ok: false,
        code: 'AUTH_NOT_CONFIGURED',
        messageKey: 'auth.errors.notConfigured',
        fallbackMessage:
          'Firebase Authentication is not configured yet. Add VITE_FIREBASE_* variables to .env.local.',
      };
    }

    let createdAuthUser: Awaited<ReturnType<typeof createUserWithEmailAndPassword>>['user'] | null =
      null;

    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        payload.email.trim(),
        payload.password,
      );
      createdAuthUser = credential.user;

      await updateProfile(credential.user, {
        displayName: payload.fullName.trim(),
      });

      const profile = await userService.createUserProfile(credential.user.uid, payload);

      return {
        ok: true,
        code: 'SUCCESS',
        data: profile,
        fallbackMessage: 'Account created successfully.',
      };
    } catch (error) {
      // Clean up auth account if Firestore profile creation failed so partial users aren't left behind.
      if (createdAuthUser) {
        try {
          await deleteUser(createdAuthUser);
        } catch {
          // Ignore rollback cleanup failure if session expired.
        }
      }
      return mapFirebaseAuthError(error);
    }
  },

  async resetPassword(email: string): Promise<AuthActionResult<null>> {
    const trimmed = email.trim();
    if (!trimmed) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        messageKey: 'validation.emailRequired',
        fallbackMessage: 'Email address is required.',
      };
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      return {
        ok: false,
        code: 'AUTH_NOT_CONFIGURED',
        messageKey: 'auth.errors.notConfigured',
        fallbackMessage:
          'Firebase Authentication is not configured yet. Add VITE_FIREBASE_* variables to .env.local.',
      };
    }

    try {
      await sendPasswordResetEmail(auth, trimmed);
      return {
        ok: true,
        code: 'SUCCESS',
        data: null,
        messageKey: 'auth.reset.successMessage',
        fallbackMessage:
          'If an account exists for that email, a password reset link has been sent.',
      };
    } catch (error) {
      return mapFirebaseAuthError(error);
    }
  },

  async logout(): Promise<void> {
    const auth = getFirebaseAuth();
    if (!auth) return;
    await signOut(auth);
  },
};
