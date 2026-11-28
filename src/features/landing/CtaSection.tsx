import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Container, Section } from '@/components/ui';
import { LANDING_SECTION_IDS, ROUTES } from '@/configuration/routes';

export function CtaSection() {
  const { t } = useTranslation();

  return (
    <Section id={LANDING_SECTION_IDS.ABOUT} tone="forest" bordered={false}>
      <Container>
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="font-mono-data text-xs font-semibold uppercase tracking-widest text-terracotta">
              {t('cta.eyebrow')}
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t('cta.title')}
            </h2>
            <p className="max-w-2xl text-base leading-relaxed text-sand/85">
              {t('cta.description')}
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-wrap gap-3 lg:justify-end">
            <Button
              variant="accent"
              size="lg"
              to={ROUTES.REGISTER}
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              {t('cta.getStarted')}
            </Button>
            <Button
              variant="outline"
              size="lg"
              to={`${ROUTES.REGISTER}?role=DRIVER`}
              className="border-sand/35 text-white hover:border-white hover:bg-white/10"
            >
              {t('cta.driverOnboarding')}
            </Button>
            <Button
              variant="outline"
              size="lg"
              to={ROUTES.LOGIN}
              className="border-sand/35 text-white hover:border-white hover:bg-white/10"
            >
              {t('cta.signIn')}
            </Button>
          </div>
        </div>
      </Container>
    </Section>
  );
}
