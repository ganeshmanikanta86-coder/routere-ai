import { useTranslation } from 'react-i18next';
import { EDITORIAL_IMAGES } from '@/assets';
import { Container, Section, SectionHeader } from '@/components/ui';
import { LANDING_SECTION_IDS } from '@/configuration/routes';

interface CapabilityTranslation {
  code: string;
  constraintTag: string;
  title: string;
  summary: string;
}

export function IntelligenceSection() {
  const { t } = useTranslation();
  const capabilities = t('intelligence.capabilities', {
    returnObjects: true,
  }) as CapabilityTranslation[];

  return (
    <Section id={LANDING_SECTION_IDS.INTELLIGENCE} tone="forest">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-8">
            <SectionHeader
              eyebrow={t('intelligence.eyebrow')}
              title={t('intelligence.title')}
              description={t('intelligence.description')}
              tone="dark"
            />

            <div className="space-y-6 border-t border-white/15 pt-6">
              {Array.isArray(capabilities) &&
                capabilities.map((cap) => (
                  <div key={cap.code} className="border-l-2 border-terracotta pl-5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-data text-[11px] uppercase tracking-widest text-terracotta">
                        {cap.code}
                      </span>
                      <span className="font-mono-data text-[11px] uppercase tracking-wider text-sand/70">
                        {cap.constraintTag}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white">{cap.title}</h3>
                    <p className="text-sm leading-relaxed text-sand/80">{cap.summary}</p>
                  </div>
                ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <figure className="overflow-hidden rounded-md border border-white/15 bg-forest-deep">
              <img
                src={EDITORIAL_IMAGES.corridorFleet.src}
                alt={EDITORIAL_IMAGES.corridorFleet.alt}
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="border-t border-white/15 px-5 py-4 text-xs leading-relaxed text-sand/80">
                <span className="font-mono-data font-semibold text-terracotta">
                  {t('intelligence.captionLabel')}
                </span>{' '}
                {t('intelligence.caption')}
              </figcaption>
            </figure>
          </div>
        </div>
      </Container>
    </Section>
  );
}
