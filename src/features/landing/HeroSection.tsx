import { useState, type FormEvent } from 'react';
import { ArrowRight, PackageSearch } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { EDITORIAL_IMAGES } from '@/assets';
import { Button, Container } from '@/components/ui';
import { LANDING_SECTION_IDS, ROUTES } from '@/configuration/routes';

export function HeroSection() {
  const { t } = useTranslation();
  const [trackingId, setTrackingId] = useState('');
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleTrackSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = trackingId.trim();
    if (!cleaned) {
      setTrackingError(t('hero.trackingEmptyError'));
      return;
    }
    setTrackingError(null);
    navigate(`${ROUTES.TRACK}?id=${encodeURIComponent(cleaned)}`);
  };

  const handleExploreClick = () => {
    const target = document.getElementById(LANDING_SECTION_IDS.MARKETPLACE);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `/#${LANDING_SECTION_IDS.MARKETPLACE}`);
    } else {
      navigate(`/#${LANDING_SECTION_IDS.MARKETPLACE}`);
    }
  };

  return (
    <section className="relative flex min-h-[620px] lg:min-h-[calc(100vh-4.5rem)] flex-col justify-between overflow-hidden bg-forest-deep">
      <img
        src={EDITORIAL_IMAGES.heroHighway.src}
        alt={EDITORIAL_IMAGES.heroHighway.alt}
        className="absolute inset-0 h-full w-full object-cover object-[72%_center] md:object-center"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(95deg, rgba(16, 42, 36, 0.92) 0%, rgba(16, 42, 36, 0.76) 44%, rgba(16, 42, 36, 0.34) 76%, rgba(16, 42, 36, 0.22) 100%)',
        }}
      />

      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-40"
        style={{
          background:
            'linear-gradient(180deg, rgba(16, 42, 36, 0) 0%, rgba(16, 42, 36, 0.68) 100%)',
        }}
      />

      <Container className="relative z-10 flex flex-1 flex-col justify-between py-12 sm:py-16 lg:py-20">
        <div className="my-auto max-w-2xl space-y-6 py-4">
          <div className="inline-flex items-center gap-2.5 rounded-sm border border-white/25 bg-forest-deep/75 px-3 py-1.5">
            <span className="h-2 w-2 rounded-full bg-terracotta" aria-hidden="true" />
            <span className="font-mono-data text-[11px] font-medium uppercase tracking-widest text-sand">
              {t('hero.eyebrow')}
            </span>
          </div>

          <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
            {t('hero.headline')}
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-sand/95 sm:text-lg">
            {t('hero.subtitle')}
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Button
              variant="accent"
              size="lg"
              onClick={handleExploreClick}
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              {t('hero.primaryCta')}
            </Button>

            <Button
              variant="outline"
              size="lg"
              to={`${ROUTES.REGISTER}?role=TRANSPORT_PROVIDER`}
              className="border-white/60 bg-forest-deep/45 text-white hover:border-white hover:bg-white/15"
            >
              {t('hero.secondaryCta')}
            </Button>
          </div>
        </div>

        <div className="mt-10 w-full max-w-2xl">
          <form
            onSubmit={handleTrackSubmit}
            noValidate
            aria-label={t('hero.trackingInputLabel')}
            className="rounded-md border border-hairline bg-white p-3 sm:p-3.5 shadow-lg"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex-1">
                <label htmlFor="hero-tracking-input" className="sr-only">
                  {t('hero.trackingInputLabel')}
                </label>
                <div className="relative flex items-center">
                  <PackageSearch
                    className="pointer-events-none absolute left-3 h-4 w-4 text-forest"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-tracking-input"
                    type="text"
                    value={trackingId}
                    onChange={(event) => {
                      setTrackingId(event.target.value);
                      if (trackingError) setTrackingError(null);
                    }}
                    placeholder={t('hero.trackingPlaceholder')}
                    aria-invalid={Boolean(trackingError)}
                    aria-describedby={trackingError ? 'hero-tracking-error' : undefined}
                    className="h-11 w-full rounded-sm border border-hairline bg-sand-light/60 pl-10 pr-3 text-sm text-charcoal placeholder:text-charcoal-muted/75 focus:border-forest focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                className="h-11 shrink-0 px-5"
                rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                {t('hero.trackingSubmit')}
              </Button>
            </div>

            {trackingError ? (
              <p
                id="hero-tracking-error"
                role="alert"
                className="mt-2 px-1 text-xs font-medium text-terracotta-hover"
              >
                {trackingError}
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-charcoal-muted">
                <span className="font-mono-data uppercase tracking-wider">
                  {t('hero.trackingCaption')}
                </span>
                <span>{t('hero.trackingHint')}</span>
              </div>
            )}
          </form>
        </div>
      </Container>
    </section>
  );
}
