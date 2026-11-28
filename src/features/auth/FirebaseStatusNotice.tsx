import { useTranslation } from 'react-i18next';
import { AlertBanner } from '@/components/ui';
import { authService } from '@/services';

export function FirebaseStatusNotice() {
  const { t } = useTranslation();
  const diagnostics = authService.getDiagnostics();

  if (diagnostics.configured) {
    return null;
  }

  return (
    <AlertBanner tone="warning" title={t('auth.firebaseNoticeTitle')}>
      <div className="space-y-1.5">
        <p>{t('auth.firebaseNoticeBody')}</p>
        {diagnostics.projectId && (
          <p className="font-mono-data text-[11px] text-charcoal">
            Project ID: <strong>{diagnostics.projectId}</strong> · Missing:{' '}
            {diagnostics.missingEnvKeys.join(', ')}
          </p>
        )}
      </div>
    </AlertBanner>
  );
}
