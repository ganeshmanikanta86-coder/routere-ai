import type { Timestamp } from 'firebase/firestore';

export type PublicUserRole = 'BUSINESS_OWNER' | 'TRANSPORT_PROVIDER' | 'DRIVER';

export type UserRole = PublicUserRole | 'ADMIN';

export type AccountStatus = 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED';

export type SupportedLanguage = 'en' | 'te' | 'hi';

export type AuthMode = 'login' | 'register';

export interface BusinessOwnerDetails {
  businessName: string;
  businessLocation: string;
}

export interface TransportProviderDetails {
  companyName: string;
  operatingLocations: string;
  businessVerificationInfo: string;
}

export interface DriverDetails {
  licenseNumber: string;
  providerAssociation?: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  preferredLanguage: SupportedLanguage;
  accountStatus: AccountStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  businessDetails?: BusinessOwnerDetails;
  providerDetails?: TransportProviderDetails;
  driverDetails?: DriverDetails;
}

export interface RoleOption {
  id: PublicUserRole;
  labelKey: string;
  taglineKey: string;
  descriptionKey: string;
  capabilityKeys: readonly string[];
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  role: PublicUserRole;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  preferredLanguage: SupportedLanguage;
  businessName?: string;
  businessLocation?: string;
  companyName?: string;
  operatingLocations?: string;
  businessVerificationInfo?: string;
  licenseNumber?: string;
  providerAssociation?: string;
}

export interface AuthActionResult<T = UserProfile> {
  ok: boolean;
  code:
    | 'SUCCESS'
    | 'AUTH_NOT_CONFIGURED'
    | 'INVALID_CREDENTIALS'
    | 'EMAIL_IN_USE'
    | 'WEAK_PASSWORD'
    | 'TOO_MANY_REQUESTS'
    | 'NETWORK_ERROR'
    | 'PROFILE_MISSING'
    | 'ADMIN_REGISTRATION_BLOCKED'
    | 'VALIDATION_ERROR'
    | 'UNEXPECTED_ERROR';
  data?: T;
  messageKey?: string;
  fallbackMessage: string;
}
