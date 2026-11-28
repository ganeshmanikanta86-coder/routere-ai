import { ROUTES } from '@/configuration/routes';
import type { PublicUserRole, RoleOption, UserRole } from '@/types';

export const PUBLIC_USER_ROLES: readonly RoleOption[] = [
  {
    id: 'BUSINESS_OWNER',
    labelKey: 'roles.BUSINESS_OWNER.label',
    taglineKey: 'roles.BUSINESS_OWNER.tagline',
    descriptionKey: 'roles.BUSINESS_OWNER.description',
    capabilityKeys: [
      'roles.BUSINESS_OWNER.capabilities.0',
      'roles.BUSINESS_OWNER.capabilities.1',
      'roles.BUSINESS_OWNER.capabilities.2',
    ],
  },
  {
    id: 'TRANSPORT_PROVIDER',
    labelKey: 'roles.TRANSPORT_PROVIDER.label',
    taglineKey: 'roles.TRANSPORT_PROVIDER.tagline',
    descriptionKey: 'roles.TRANSPORT_PROVIDER.description',
    capabilityKeys: [
      'roles.TRANSPORT_PROVIDER.capabilities.0',
      'roles.TRANSPORT_PROVIDER.capabilities.1',
      'roles.TRANSPORT_PROVIDER.capabilities.2',
    ],
  },
  {
    id: 'DRIVER',
    labelKey: 'roles.DRIVER.label',
    taglineKey: 'roles.DRIVER.tagline',
    descriptionKey: 'roles.DRIVER.description',
    capabilityKeys: [
      'roles.DRIVER.capabilities.0',
      'roles.DRIVER.capabilities.1',
      'roles.DRIVER.capabilities.2',
    ],
  },
] as const;

export const ROLE_MAP: Record<PublicUserRole, RoleOption> = {
  BUSINESS_OWNER: PUBLIC_USER_ROLES[0]!,
  TRANSPORT_PROVIDER: PUBLIC_USER_ROLES[1]!,
  DRIVER: PUBLIC_USER_ROLES[2]!,
};

export const ROLE_DASHBOARD_MAP: Record<UserRole, string> = {
  BUSINESS_OWNER: ROUTES.BUSINESS_DASHBOARD,
  TRANSPORT_PROVIDER: ROUTES.PROVIDER_DASHBOARD,
  DRIVER: ROUTES.DRIVER_DASHBOARD,
  ADMIN: ROUTES.ADMIN_DASHBOARD,
};

export function getDashboardRouteForRole(role: UserRole): string {
  return ROLE_DASHBOARD_MAP[role];
}

export interface PostAuthLocationState {
  from?: {
    pathname?: string;
    search?: string;
    hash?: string;
  };
  openAssistant?: boolean;
}

const ROLE_DASHBOARD_PREFIXES = ['/business/', '/provider/', '/driver/', '/admin/'] as const;

export function resolvePostAuthDestination(
  role: UserRole,
  locationState: unknown,
): { to: string; openAssistant: boolean } {
  const defaultDashboard = getDashboardRouteForRole(role);
  const state = (locationState ?? null) as PostAuthLocationState | null;
  const openAssistant = Boolean(state?.openAssistant);
  const fromPath = state?.from?.pathname;

  if (!fromPath || fromPath === ROUTES.LOGIN || fromPath === ROUTES.REGISTER) {
    return { to: defaultDashboard, openAssistant };
  }

  const isRoleDashboardPath = ROLE_DASHBOARD_PREFIXES.some((prefix) =>
    fromPath.startsWith(prefix),
  );
  if (isRoleDashboardPath && fromPath !== defaultDashboard) {
    return { to: defaultDashboard, openAssistant };
  }

  const suffix = `${state?.from?.search ?? ''}${state?.from?.hash ?? ''}`;
  return { to: `${fromPath}${suffix}`, openAssistant };
}

export function normalizePublicRole(value: string | null): PublicUserRole {
  if (!value) return 'BUSINESS_OWNER';
  const normalized = value.trim().toUpperCase();
  if (normalized === 'TRANSPORT_PROVIDER') return 'TRANSPORT_PROVIDER';
  if (normalized === 'DRIVER') return 'DRIVER';
  return 'BUSINESS_OWNER';
}

export function isValidPublicRole(value: string | null): value is PublicUserRole {
  if (!value) return false;
  const normalized = value.trim().toUpperCase();
  return (
    normalized === 'BUSINESS_OWNER' ||
    normalized === 'TRANSPORT_PROVIDER' ||
    normalized === 'DRIVER'
  );
}
