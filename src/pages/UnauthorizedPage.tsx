import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Container, Section, SectionHeader } from '@/components/ui';
import { ROUTES } from '@/configuration/routes';
import { getDashboardRouteForRole } from '@/constants/roles';
import { useAuth, useDocumentTitle } from '@/hooks';
import { MainLayout } from '@/layouts';

export function UnauthorizedPage() {
  const { t } = useTranslation();
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  useDocumentTitle(t('dashboard.unauthorized.pageTitle'));

  const roleLabel = profile ? t(`roles.${profile.role}.label`) : '';
  const ownDashboard = profile ? getDashboardRouteForRole(profile.role) : ROUTES.LOGIN;

  const handleSwitchAccount = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <MainLayout>
      <Section tone="sand" bordered={false}>
        <Container width="narrow" className="py-10">
          <Card surface="ivory" padding="lg" className="space-y-6">
            <div className="flex items-center gap-3 text-terracotta-hover">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              <span className="font-mono-data text-xs font-semibold uppercase tracking-widest">
                {t('dashboard.unauthorized.eyebrow')}
              </span>
            </div>

            <SectionHeader
              eyebrow={t('dashboard.unauthorized.eyebrow')}
              title={t('dashboard.unauthorized.title')}
              description={
                profile
                  ? t('dashboard.unauthorized.description', { role: roleLabel })
                  : undefined
              }
            />

            <div className="flex flex-wrap gap-3 border-t border-hairline pt-5">
              {profile && (
                <Button variant="primary" to={ownDashboard}>
                  {t('dashboard.unauthorized.returnToOwnDashboard', { role: roleLabel })}
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={() => {
                  void handleSwitchAccount();
                }}
              >
                {t('dashboard.unauthorized.switchAccount')}
              </Button>
              <Button
                variant="ghost"
                to={ROUTES.HOME}
                leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
              >
                {t('common.backToHome')}
              </Button>
            </div>
          </Card>
        </Container>
      </Section>
    </MainLayout>
  );
}
