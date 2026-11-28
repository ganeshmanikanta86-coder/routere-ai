import { useTranslation } from 'react-i18next';
import { ProviderWorkspace } from '@/features/provider';
import { useAuth, useDocumentTitle } from '@/hooks';
import { DashboardLayout } from '@/layouts';

export function ProviderDashboardPage() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  useDocumentTitle(t('dashboard.provider.pageTitle'));

  if (!profile) return null;

  return (
    <DashboardLayout
      title={t('dashboard.provider.title')}
      subtitle={t('dashboard.provider.subtitle')}
    >
      <ProviderWorkspace profile={profile} />
    </DashboardLayout>
  );
}
