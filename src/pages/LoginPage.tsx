import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router-dom';
import { ROUTES } from '@/configuration/routes';
import { resolvePostAuthDestination } from '@/constants/roles';
import { LoginForm } from '@/features/auth';
import { useAuth, useDocumentTitle } from '@/hooks';
import { AuthLayout } from '@/layouts';

export function LoginPage() {
  const { t } = useTranslation();
  const { firebaseUser, profile } = useAuth();
  const location = useLocation();

  useDocumentTitle(t('auth.login.pageTitle'));

  if (firebaseUser && profile) {
    const { to, openAssistant } = resolvePostAuthDestination(profile.role, location.state);
    return <Navigate to={to} replace state={openAssistant ? { openAssistant: true } : undefined} />;
  }

  return (
    <AuthLayout
      title={t('auth.login.heading')}
      subtitle={t('auth.login.subtitle')}
      alternateLabel={t('auth.login.alternateLabel')}
      alternateLinkLabel={t('auth.login.alternateLink')}
      alternateTo={ROUTES.REGISTER}
    >
      <LoginForm />
    </AuthLayout>
  );
}
