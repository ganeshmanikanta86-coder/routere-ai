import { useTranslation } from 'react-i18next';
import { AlertBanner, Badge, Card } from '@/components/ui';
import { LANGUAGE_META } from '@/configuration/i18n';
import type { UserProfile } from '@/types';

interface DashboardModuleTranslation {
  title: string;
  description: string;
}

interface RoleDetailRow {
  label: string;
  value: string;
}

interface RoleDashboardContentProps {
  profile: UserProfile;
  roleDetailRows: readonly RoleDetailRow[];
  modulesTitle: string;
  modules: readonly DashboardModuleTranslation[];
  topBanner?: {
    title: string;
    body: string;
  };
}

export function RoleDashboardContent({
  profile,
  roleDetailRows,
  modulesTitle,
  modules,
  topBanner,
}: RoleDashboardContentProps) {
  const { t } = useTranslation();

  const statusLabel =
    profile.accountStatus === 'ACTIVE'
      ? t('common.statusActive')
      : profile.accountStatus === 'PENDING_VERIFICATION'
        ? t('common.statusPending')
        : t('common.statusSuspended');

  return (
    <div className="space-y-8">
      <AlertBanner
        tone="info"
        title={topBanner?.title ?? t('dashboard.phase2NoticeTitle')}
      >
        {topBanner?.body ?? t('dashboard.phase2NoticeBody')}
      </AlertBanner>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card surface="ivory" padding="lg" className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
            <h2 className="font-display text-lg font-bold text-forest">
              {t('dashboard.profileCardTitle')}
            </h2>
            <Badge variant="forest">{statusLabel}</Badge>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <dt className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
                {t('dashboard.fields.uid')}
              </dt>
              <dd className="mt-1 font-mono-data text-xs text-charcoal break-all">
                {profile.uid}
              </dd>
            </div>

            <div>
              <dt className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
                {t('dashboard.fields.role')}
              </dt>
              <dd className="mt-1 font-semibold text-forest">
                {t(`roles.${profile.role}.label`)}
              </dd>
            </div>

            <div>
              <dt className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
                {t('dashboard.fields.email')}
              </dt>
              <dd className="mt-1 text-charcoal break-all">{profile.email}</dd>
            </div>

            <div>
              <dt className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
                {t('dashboard.fields.phone')}
              </dt>
              <dd className="mt-1 font-mono-data text-charcoal">{profile.phone}</dd>
            </div>

            <div>
              <dt className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
                {t('dashboard.fields.language')}
              </dt>
              <dd className="mt-1 text-charcoal">
                {LANGUAGE_META[profile.preferredLanguage].nativeLabel} ({profile.preferredLanguage})
              </dd>
            </div>

            <div>
              <dt className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
                {t('dashboard.fields.status')}
              </dt>
              <dd className="mt-1 font-mono-data text-xs text-forest">{statusLabel}</dd>
            </div>
          </dl>
        </Card>

        <Card surface="ivory" padding="lg" className="lg:col-span-5 space-y-5">
          <h2 className="border-b border-hairline pb-4 font-display text-lg font-bold text-forest">
            {t('dashboard.roleDetailsTitle')}
          </h2>

          <dl className="space-y-4 text-sm">
            {roleDetailRows.map((row) => (
              <div key={row.label}>
                <dt className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted">
                  {row.label}
                </dt>
                <dd className="mt-1 font-medium text-charcoal">{row.value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="font-mono-data text-xs font-semibold uppercase tracking-widest text-terracotta-hover">
          {modulesTitle}
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          {modules.map((mod) => (
            <Card key={mod.title} surface="ivory" padding="md" className="space-y-2">
              <h3 className="font-display text-base font-bold text-forest">{mod.title}</h3>
              <p className="text-sm leading-relaxed text-charcoal-muted">{mod.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
