import { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Container, Section, SectionHeader } from '@/components/ui';
import { LANDING_SECTION_IDS, ROUTES } from '@/configuration/routes';
import { cn } from '@/utils/cn';

interface TrackingStageTranslation {
  step: string;
  title: string;
  actor: string;
  description: string;
}

export function TrackingDemoSection() {
  const { t } = useTranslation();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const stages = t('trackingDemo.stages', { returnObjects: true }) as TrackingStageTranslation[];
  const safeStages = Array.isArray(stages) ? stages : [];
  const activeStage = safeStages[selectedIndex] ?? safeStages[0];

  return (
    <Section id={LANDING_SECTION_IDS.TRACKING} tone="sand">
      <Container>
        <SectionHeader
          eyebrow={t('trackingDemo.eyebrow')}
          title={t('trackingDemo.title')}
          description={t('trackingDemo.description')}
          aside={
            <Button
              variant="primary"
              to={ROUTES.TRACK}
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              {t('trackingDemo.cta')}
            </Button>
          }
        />

        <div className="mt-10 rounded-md border border-hairline bg-white overflow-hidden">
          <div
            role="tablist"
            aria-label={t('trackingDemo.eyebrow')}
            className="grid border-b border-hairline sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-hairline"
          >
            {safeStages.map((stage, index) => {
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={stage.step}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedIndex(index)}
                  className={cn(
                    'flex flex-col items-start gap-1.5 px-4 py-4 text-left transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-forest text-white'
                      : 'bg-white text-charcoal hover:bg-sand-light',
                  )}
                >
                  <span
                    className={cn(
                      'font-mono-data text-[11px] font-semibold uppercase tracking-widest',
                      isSelected ? 'text-terracotta' : 'text-terracotta-hover',
                    )}
                  >
                    {t('trackingDemo.stageLabel', { step: stage.step })}
                  </span>
                  <span className="font-display text-sm font-bold leading-snug">
                    {stage.title}
                  </span>
                </button>
              );
            })}
          </div>

          {activeStage && (
            <div
              role="tabpanel"
              className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
            >
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-mono-data uppercase tracking-wider text-charcoal-muted">
                  <CheckCircle2 className="h-4 w-4 text-forest" aria-hidden="true" />
                  <span>{t('trackingDemo.responsibleParty', { actor: activeStage.actor })}</span>
                </div>
                <h3 className="font-display text-2xl font-bold text-forest">
                  {activeStage.step}. {activeStage.title}
                </h3>
                <p className="text-sm leading-relaxed text-charcoal-muted sm:text-base">
                  {activeStage.description}
                </p>
              </div>

              <div className="shrink-0 rounded-sm border border-hairline bg-sand-light px-4 py-3 text-xs text-charcoal-muted max-w-xs">
                <p className="font-mono-data font-semibold uppercase text-forest">
                  {t('trackingDemo.previewTitle')}
                </p>
                <p className="mt-0.5">{t('trackingDemo.previewNote')}</p>
              </div>
            </div>
          )}
        </div>
      </Container>
    </Section>
  );
}
