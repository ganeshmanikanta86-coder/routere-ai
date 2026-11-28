import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import { ROUTES } from '@/configuration/routes';
import { getDashboardRouteForRole } from '@/constants/roles';
import { ForgotPasswordForm } from '@/features/auth';
import { useAuth, useDocumentTitle } from '@/hooks';
import { AuthLayout } from '@/layouts';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const { firebaseUser, profile } = useAuth();

  useDocumentTitle(t('auth.reset.pageTitle'));

  if (firebaseUser && profile) {
    return <Navigate to={getDashboardRouteForRole(profile.role)} replace />;
  }

  return (
    <AuthLayout
      title={t('auth.reset.heading')}
      subtitle={t('auth.reset.subtitle')}
      alternateLabel={t('auth.reset.alternateLabel')}
      alternateLinkLabel={t('auth.reset.alternateLink')}
      alternateTo={ROUTES.LOGIN}
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
