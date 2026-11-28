import type { ReactNode } from 'react';
import { Home, LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { LanguageSwitcher } from '@/components/navigation';
import { Badge, BrandMark, Button, Container } from '@/components/ui';
import { ROUTES } from '@/configuration/routes';
import { AssistantButton } from '@/features/assistant';
import { useAuth } from '@/hooks';

interface DashboardLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function DashboardLayout({ title, subtitle, children }: DashboardLayoutProps) {
  const { t } = useTranslation();
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="min-h-screen bg-sand text-charcoal flex flex-col">
      <header className="border-b border-hairline bg-white">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
            <div className="flex items-center gap-4">
              <Link to={ROUTES.HOME} className="inline-flex items-center gap-3">
                <BrandMark />
                <div className="flex flex-col leading-none">
                  <span className="font-display text-base font-extrabold tracking-tight text-forest sm:text-lg">
                    {t('common.brandName')}
                  </span>
                  <span className="font-mono-data text-[10px] uppercase tracking-widest text-charcoal-muted">
                    {t('dashboard.workspaceLabel')}
                  </span>
                </div>
              </Link>
              {profile && (
                <Badge variant="forest" className="hidden sm:inline-flex">
                  {t(`roles.${profile.role}.label`)}
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <LanguageSwitcher compact />
              <Button
                variant="secondary"
                size="sm"
                to={ROUTES.HOME}
                leftIcon={<Home className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t('nav.home')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  void handleSignOut();
                }}
                leftIcon={<LogOut className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t('common.signOut')}
              </Button>
            </div>
          </div>
        </Container>
      </header>

      <main className="flex-1 py-8 sm:py-12">
        <Container>
          <div className="mb-8 flex flex-col gap-3 border-b border-hairline pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-forest sm:text-3xl">
                {title}
              </h1>
              <p className="max-w-2xl text-sm text-charcoal-muted sm:text-base">{subtitle}</p>
            </div>
            {profile && (
              <div className="rounded-md border border-hairline bg-white px-3.5 py-2 text-xs">
                <span className="text-charcoal-muted">{t('dashboard.signedInAs')}: </span>
                <span className="font-semibold text-forest">{profile.fullName}</span>
              </div>
            )}
          </div>

          {children}
        </Container>
      </main>

      <AssistantButton />
    </div>
  );
}
