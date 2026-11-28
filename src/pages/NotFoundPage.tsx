import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Container, Section, SectionHeader } from '@/components/ui';
import { ROUTES } from '@/configuration/routes';
import { useDocumentTitle } from '@/hooks';
import { MainLayout } from '@/layouts';

export function NotFoundPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('dashboard.notFound.pageTitle'));

  return (
    <MainLayout>
      <Section tone="sand" bordered={false}>
        <Container width="narrow" className="py-12">
          <SectionHeader
            eyebrow={t('dashboard.notFound.eyebrow')}
            title={t('dashboard.notFound.title')}
            description={t('dashboard.notFound.description')}
          />
          <div className="mt-8">
            <Button
              variant="primary"
              to={ROUTES.HOME}
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              {t('common.backToHome')}
            </Button>
          </div>
        </Container>
      </Section>
    </MainLayout>
  );
}
