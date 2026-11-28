import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '@/configuration/routes';
import { getDashboardRouteForRole, normalizePublicRole } from '@/constants/roles';
import { RegisterForm } from '@/features/auth';
import { useAuth, useDocumentTitle } from '@/hooks';
import { AuthLayout } from '@/layouts';

export function RegisterPage() {
  const { t } = useTranslation();
  const { firebaseUser, profile } = useAuth();
  const [searchParams] = useSearchParams();
  const initialRole = normalizePublicRole(searchParams.get('role'));

  useDocumentTitle(t('auth.register.pageTitle'));

  if (firebaseUser && profile) {
    return <Navigate to={getDashboardRouteForRole(profile.role)} replace />;
  }

  return (
    <AuthLayout
      title={t('auth.register.heading')}
      subtitle={t('auth.register.subtitle')}
      alternateLabel={t('auth.register.alternateLabel')}
      alternateLinkLabel={t('auth.register.alternateLink')}
      alternateTo={ROUTES.LOGIN}
    >
      <RegisterForm initialRole={initialRole} />
    </AuthLayout>
  );
}
