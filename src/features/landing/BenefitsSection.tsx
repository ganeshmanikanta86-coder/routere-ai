import { ArrowRight, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Container, Section, SectionHeader } from '@/components/ui';
import { LANDING_SECTION_IDS, ROUTES } from '@/configuration/routes';
import { cn } from '@/utils/cn';

interface BenefitColumnConfig {
  key: 'business' | 'provider';
  isCarrier: boolean;
  ctaHref: string;
}

const BENEFIT_COLUMNS: readonly BenefitColumnConfig[] = [
  {
    key: 'business',
    isCarrier: false,
    ctaHref: `${ROUTES.REGISTER}?role=BUSINESS_OWNER`,
  },
  {
    key: 'provider',
    isCarrier: true,
    ctaHref: `${ROUTES.REGISTER}?role=TRANSPORT_PROVIDER`,
  },
] as const;

export function BenefitsSection() {
  const { t } = useTranslation();

  return (
    <Section id={LANDING_SECTION_IDS.BENEFITS} tone="ivory">
      <Container>
        <SectionHeader
          eyebrow={t('benefits.eyebrow')}
          title={t('benefits.title')}
          description={t('benefits.description')}
        />

        <div className="mt-10 grid overflow-hidden rounded-md border border-hairline lg:grid-cols-2">
          {BENEFIT_COLUMNS.map((col) => {
            const points = t(`benefits.${col.key}.points`, { returnObjects: true }) as string[];

            return (
              <div
                key={col.key}
                className={cn(
                  'flex flex-col justify-between gap-8 p-8 sm:p-10',
                  col.isCarrier ? 'bg-charcoal text-sand' : 'bg-white text-charcoal',
                )}
              >
                <div className="space-y-5">
                  <span
                    className={cn(
                      'font-mono-data text-xs font-semibold uppercase tracking-widest',
                      col.isCarrier ? 'text-terracotta' : 'text-terracotta-hover',
                    )}
                  >
                    {t(`benefits.${col.key}.eyebrow`)}
                  </span>

                  <h3
                    className={cn(
                      'font-display text-2xl font-bold sm:text-3xl',
                      col.isCarrier ? 'text-white' : 'text-forest',
                    )}
                  >
                    {t(`benefits.${col.key}.title`)}
                  </h3>

                  <p
                    className={cn(
                      'text-sm leading-relaxed sm:text-base',
                      col.isCarrier ? 'text-sand/80' : 'text-charcoal-muted',
                    )}
                  >
                    {t(`benefits.${col.key}.summary`)}
                  </p>

                  <ul className="space-y-3 pt-2">
                    {Array.isArray(points) &&
                      points.map((point) => (
                        <li key={point} className="flex items-start gap-2.5 text-sm">
                          <Check
                            className={cn(
                              'mt-0.5 h-4 w-4 shrink-0',
                              col.isCarrier ? 'text-terracotta' : 'text-forest',
                            )}
                            aria-hidden="true"
                          />
                          <span className={col.isCarrier ? 'text-sand/90' : 'text-charcoal'}>
                            {point}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>

                <div
                  className={cn(
                    'border-t pt-6',
                    col.isCarrier ? 'border-white/15' : 'border-hairline',
                  )}
                >
                  <Button
                    variant={col.isCarrier ? 'accent' : 'primary'}
                    to={col.ctaHref}
                    rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  >
                    {t(`benefits.${col.key}.cta`)}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
