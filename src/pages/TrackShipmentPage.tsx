import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, PackageSearch } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { AlertBanner, Badge, Button, Card, Container, Section } from '@/components/ui';
import { ROUTES } from '@/configuration/routes';
import { useDocumentTitle } from '@/hooks';
import { MainLayout } from '@/layouts';

interface TrackingStageTranslation {
  step: string;
  title: string;
  actor: string;
  description: string;
}

export function TrackShipmentPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('id')?.trim() ?? '';
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [validationError, setValidationError] = useState<string | null>(null);

  useDocumentTitle(`${t('trackPage.title')} · ${t('common.brandName')}`);

  const stages = t('trackingDemo.stages', { returnObjects: true }) as TrackingStageTranslation[];

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = queryInput.trim();
    if (!trimmed) {
      setValidationError(t('trackPage.emptyError'));
      return;
    }
    setValidationError(null);
    setSearchParams({ id: trimmed });
  };

  return (
    <MainLayout>
      <Section tone="sand" bordered={false} className="py-12 sm:py-16">
        <Container width="narrow">
          <div className="mb-8 space-y-3">
            <Badge variant="forest">{t('trackPage.badge')}</Badge>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-forest sm:text-4xl">
              {t('trackPage.title')}
            </h1>
            <p className="text-base text-charcoal-muted">{t('trackPage.subtitle')}</p>
          </div>

          <Card surface="ivory" padding="lg" className="space-y-6">
            <form onSubmit={handleSearch} noValidate className="space-y-3">
              <label htmlFor="track-page-input" className="block text-sm font-medium text-charcoal">
                {t('trackPage.inputLabel')}
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <PackageSearch
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="track-page-input"
                    type="text"
                    value={queryInput}
                    onChange={(event) => {
                      setQueryInput(event.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder={t('trackPage.inputPlaceholder')}
                    className="h-11 w-full rounded-md border border-hairline bg-white pl-10 pr-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  {t('trackPage.submitButton')}
                </Button>
              </div>
              {validationError && (
                <p role="alert" className="text-xs font-medium text-terracotta-hover">
                  {validationError}
                </p>
              )}
            </form>

            <AlertBanner
              tone="warning"
              title={
                initialQuery
                  ? t('trackPage.alertTitleWithId', { id: initialQuery })
                  : t('trackPage.alertTitleNoId')
              }
            >
              {t('trackPage.alertBody')}
            </AlertBanner>

            <div className="space-y-3 border-t border-hairline pt-6">
              <p className="font-mono-data text-xs font-semibold uppercase tracking-widest text-terracotta-hover">
                {t('trackPage.lifecycleHeading')}
              </p>
              <ol className="divide-y divide-hairline rounded-md border border-hairline bg-white">
                {Array.isArray(stages) &&
                  stages.map((stage) => (
                    <li
                      key={stage.step}
                      className="flex flex-col gap-1.5 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3">
                        <span className="font-mono-data text-xs font-semibold text-forest pt-0.5">
                          {stage.step}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-forest">{stage.title}</p>
                          <p className="text-xs text-charcoal-muted">{stage.description}</p>
                        </div>
                      </div>
                      <span className="font-mono-data text-[11px] uppercase tracking-wider text-charcoal-muted shrink-0">
                        {stage.actor}
                      </span>
                    </li>
                  ))}
              </ol>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
              <Button
                variant="secondary"
                size="sm"
                to={ROUTES.HOME}
                leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
              >
                {t('trackPage.backButton')}
              </Button>
              <Button variant="accent" size="sm" to={ROUTES.REGISTER}>
                {t('trackPage.registerButton')}
              </Button>
            </div>
          </Card>
        </Container>
      </Section>
    </MainLayout>
  );
}
