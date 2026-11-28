import { useTranslation } from 'react-i18next';
import { DriverWorkspace } from '@/features/driver';
import { useAuth, useDocumentTitle } from '@/hooks';
import { DashboardLayout } from '@/layouts';

export function DriverDashboardPage() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  useDocumentTitle(t('dashboard.driver.pageTitle'));

  if (!profile) return null;

  return (
    <DashboardLayout
      title={t('dashboard.driver.title')}
      subtitle={t('dashboard.driver.subtitle')}
    >
      <DriverWorkspace profile={profile} />
    </DashboardLayout>
  );
}
