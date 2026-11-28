import { ArrowRight, Building2, GitMerge, Truck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Container, Section, SectionHeader } from '@/components/ui';
import { LANDING_SECTION_IDS } from '@/configuration/routes';
import { cn } from '@/utils/cn';

interface ConnectionStepTranslation {
  step: string;
  tag: string;
  title: string;
  detail: string;
}

const STEP_ICONS = [Building2, GitMerge, Truck] as const;

export function MarketplaceConnectionSection() {
  const { t } = useTranslation();
  const steps = t('connection.steps', { returnObjects: true }) as ConnectionStepTranslation[];

  return (
    <Section id={LANDING_SECTION_IDS.HOW_IT_WORKS} tone="sand">
      <Container>
        <SectionHeader
          eyebrow={t('connection.eyebrow')}
          title={t('connection.title')}
          description={t('connection.description')}
        />

        <div className="mt-12 grid gap-0 overflow-hidden rounded-md border border-hairline bg-white lg:grid-cols-3 lg:divide-x lg:divide-hairline divide-y lg:divide-y-0 divide-hairline">
          {Array.isArray(steps) &&
            steps.map((item, index) => {
              const Icon = STEP_ICONS[index] ?? Building2;
              const isEngine = index === 1;

              return (
                <div
                  key={item.step}
                  className={cn(
                    'flex flex-col justify-between gap-8 p-7 sm:p-8',
                    isEngine ? 'bg-forest text-sand' : 'bg-white text-charcoal',
                  )}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          'inline-flex h-10 w-10 items-center justify-center rounded-sm',
                          isEngine ? 'bg-terracotta text-white' : 'bg-sand text-forest',
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span
                        className={cn(
                          'font-mono-data text-xs font-semibold uppercase tracking-widest',
                          isEngine ? 'text-terracotta' : 'text-terracotta-hover',
                        )}
                      >
                        {item.step}
                      </span>
                    </div>

                    <h3
                      className={cn(
                        'font-display text-xl font-bold',
                        isEngine ? 'text-white' : 'text-forest',
                      )}
                    >
                      {item.title}
                    </h3>

                    <p
                      className={cn(
                        'text-sm leading-relaxed',
                        isEngine ? 'text-sand/85' : 'text-charcoal-muted',
                      )}
                    >
                      {item.detail}
                    </p>
                  </div>

                  <div
                    className={cn(
                      'flex items-center gap-2 border-t pt-4 font-mono-data text-[11px] uppercase tracking-wider',
                      isEngine
                        ? 'border-white/15 text-sand/75'
                        : 'border-hairline text-charcoal-muted',
                    )}
                  >
                    <span>{item.tag}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                  </div>
                </div>
              );
            })}
        </div>
      </Container>
    </Section>
  );
}
