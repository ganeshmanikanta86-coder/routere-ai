import { useTranslation } from 'react-i18next';
import { EDITORIAL_IMAGES } from '@/assets';
import { Container, Section, SectionHeader } from '@/components/ui';
import { LANDING_SECTION_IDS } from '@/configuration/routes';

interface ChallengeTranslationItem {
  code: string;
  contextTag: string;
  title: string;
  description: string;
}

export function ChallengesSection() {
  const { t } = useTranslation();
  const items = t('challenges.items', { returnObjects: true }) as ChallengeTranslationItem[];

  return (
    <Section id={LANDING_SECTION_IDS.CHALLENGES} tone="ivory">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-6">
            <SectionHeader
              eyebrow={t('challenges.eyebrow')}
              title={t('challenges.title')}
              description={t('challenges.description')}
            />

            <figure className="overflow-hidden rounded-md border border-hairline bg-white">
              <img
                src={EDITORIAL_IMAGES.ruralDepot.src}
                alt={EDITORIAL_IMAGES.ruralDepot.alt}
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="border-t border-hairline px-4 py-3 text-xs text-charcoal-muted">
                <span className="font-mono-data font-semibold text-forest">
                  {t('challenges.photoCaptionLabel')}
                </span>{' '}
                {t('challenges.photoCaption')}
              </figcaption>
            </figure>
          </div>

          <div className="lg:col-span-7 divide-y divide-hairline border-y border-hairline">
            {Array.isArray(items) &&
              items.map((item) => (
                <article key={item.code} className="py-7 first:pt-2 last:pb-2 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-data text-xs font-semibold uppercase tracking-widest text-terracotta-hover">
                      {item.code}
                    </span>
                    <span className="font-mono-data text-xs text-charcoal-muted">
                      {item.contextTag}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-forest sm:text-2xl">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-charcoal-muted sm:text-base">
                    {item.description}
                  </p>
                </article>
              ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}
