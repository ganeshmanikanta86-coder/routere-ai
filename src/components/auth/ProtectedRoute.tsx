import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router-dom';
import { ROUTES } from '@/configuration/routes';
import { useAuth } from '@/hooks';
import type { UserRole } from '@/types';

interface ProtectedRouteProps {
  allowedRoles: readonly UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { t } = useTranslation();
  const { firebaseUser, profile, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand text-forest">
        <div className="flex items-center gap-3 rounded-md border border-hairline bg-white px-5 py-3.5 text-sm font-medium">
          <Loader2 className="h-4 w-4 animate-spin text-terracotta" aria-hidden="true" />
          <span>{t('common.loading')}</span>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !profile) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  }

  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to={ROUTES.UNAUTHORIZED} replace state={{ attemptedPath: location.pathname }} />;
  }

  return <>{children}</>;
}
