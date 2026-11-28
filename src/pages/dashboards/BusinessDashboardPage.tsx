import { useTranslation } from 'react-i18next';
import { BusinessWorkspace } from '@/features/business';
import { useAuth, useDocumentTitle } from '@/hooks';
import { DashboardLayout } from '@/layouts';

export function BusinessDashboardPage() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  useDocumentTitle(t('dashboard.business.pageTitle'));

  if (!profile) return null;

  return (
    <DashboardLayout
      title={t('dashboard.business.title')}
      subtitle={t('dashboard.business.subtitle')}
    >
      <BusinessWorkspace profile={profile} />
    </DashboardLayout>
  );
}
