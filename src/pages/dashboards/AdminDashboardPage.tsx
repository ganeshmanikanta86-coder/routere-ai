import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AdminIntelligencePanel } from '@/features/intelligence';
import { AlertBanner, Button, Card, SkeletonRows, StatusBadge } from '@/components/ui';
import { useAuth, useDocumentTitle } from '@/hooks';
import { DashboardLayout } from '@/layouts';
import { providerService } from '@/services';
import type { ProviderProfile, ProviderVerificationStatus } from '@/types';

export function AdminDashboardPage() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  useDocumentTitle(t('dashboard.admin.pageTitle'));

  const [providers, setProviders] = useState<ProviderProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadProviders = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await providerService.listAllProviders();
      setProviders(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    let active = true;

    async function fetchInitial() {
      try {
        const list = await providerService.listAllProviders();
        if (!active) return;
        setProviders(list);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : t('marketplace.errors.loadFailed'));
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void fetchInitial();
    return () => {
      active = false;
    };
  }, [t]);

  if (!profile) return null;

  const handleVerification = async (
    providerUid: string,
    status: ProviderVerificationStatus,
  ) => {
    setUpdatingUid(providerUid);
    setFeedback(null);
    setError(null);
    try {
      await providerService.updateVerificationStatus(providerUid, status);
      setFeedback(
        status === 'verified'
          ? t('marketplace.admin.verifiedToast')
          : t('marketplace.admin.rejectedToast'),
      );
      await loadProviders();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setUpdatingUid(null);
    }
  };

  return (
    <DashboardLayout
      title={t('dashboard.admin.title')}
      subtitle={t('dashboard.admin.subtitle')}
    >
      <div className="space-y-6">
        <AlertBanner tone="info" title={t('dashboard.admin.securityBadge')}>
          {t('dashboard.phase2NoticeBody')}
        </AlertBanner>

        {feedback && (
          <AlertBanner tone="info" title={t('marketplace.successTitle')}>
            {feedback}
          </AlertBanner>
        )}
        {error && (
          <AlertBanner tone="error" title={t('marketplace.errors.actionFailed')}>
            {error}
          </AlertBanner>
        )}

        <Card surface="ivory" padding="lg" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-forest">
                {t('marketplace.admin.verificationQueueTitle')}
              </h2>
              <p className="text-xs text-charcoal-muted">
                {t('marketplace.admin.verificationQueueSubtitle')}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void loadProviders();
              }}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t('marketplace.actions.refresh')}
            </Button>
          </div>

          {isLoading ? (
            <SkeletonRows rows={3} />
          ) : providers.length === 0 ? (
            <p className="py-6 text-center text-sm text-charcoal-muted">
              {t('marketplace.admin.emptyProviders')}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-md border border-hairline bg-white">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-hairline bg-sand-light font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
                  <tr>
                    <th className="px-4 py-3">{t('marketplace.provider.profile.companyName')}</th>
                    <th className="px-4 py-3">{t('marketplace.provider.profile.ownerName')}</th>
                    <th className="px-4 py-3">{t('marketplace.fields.district')}</th>
                    <th className="px-4 py-3">{t('marketplace.provider.profile.serviceAreas')}</th>
                    <th className="px-4 py-3">{t('marketplace.fields.status')}</th>
                    <th className="px-4 py-3 text-right">{t('marketplace.fields.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {providers.map((item) => (
                    <tr key={item.uid}>
                      <td className="px-4 py-3.5">
                        <p className="font-display font-bold text-forest">{item.companyName}</p>
                        <p className="text-xs text-charcoal-muted">{item.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-medium text-charcoal">{item.ownerName}</p>
                        <p className="font-mono-data text-charcoal-muted">{item.phone}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-charcoal">
                        {item.district}, {item.state}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-charcoal-muted">
                        {item.serviceAreas.join(', ')}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge domain="verification" status={item.verificationStatus} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="primary"
                            isLoading={updatingUid === item.uid}
                            disabled={item.verificationStatus === 'verified'}
                            onClick={() => {
                              void handleVerification(item.uid, 'verified');
                            }}
                            leftIcon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                          >
                            {t('marketplace.admin.verifyButton')}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            isLoading={updatingUid === item.uid}
                            disabled={item.verificationStatus === 'rejected'}
                            onClick={() => {
                              void handleVerification(item.uid, 'rejected');
                            }}
                            leftIcon={<XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
                          >
                            {t('marketplace.admin.rejectButton')}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {profile && <AdminIntelligencePanel adminUid={profile.uid} />}
      </div>
    </DashboardLayout>
  );
}
