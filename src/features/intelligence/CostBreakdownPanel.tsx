import { useTranslation } from 'react-i18next';
import { AlertBanner, Badge, Card } from '@/components/ui';
import type { CostEstimationResult } from '@/types';
import { formatCurrencyINR } from '@/utils/formatters';

interface CostBreakdownPanelProps {
  estimate: CostEstimationResult;
}

export function CostBreakdownPanel({ estimate }: CostBreakdownPanelProps) {
  const { t } = useTranslation();

  return (
    <Card surface="ivory" padding="md" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div>
          <h3 className="font-display text-base font-bold text-forest">
            {t('intelligenceUI.cost.breakdownTitle')}
          </h3>
          <p className="text-xs text-charcoal-muted">
            {t('intelligenceUI.cost.notBindingQuote')}
          </p>
        </div>
        <Badge variant="terracotta">
          {formatCurrencyINR(estimate.totalEstimatedCost)}
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-4 text-xs">
        <div className="rounded border border-hairline bg-white p-3">
          <p className="font-mono-data uppercase text-charcoal-muted">
            {t('intelligenceUI.cost.fuelConsumption')}
          </p>
          <p className="mt-1 font-mono-data text-sm font-bold text-forest">
            {estimate.estimatedFuelConsumption} {estimate.fuelUnit}
          </p>
        </div>
        <div className="rounded border border-hairline bg-white p-3">
          <p className="font-mono-data uppercase text-charcoal-muted">
            {t('intelligenceUI.cost.costPerKm')}
          </p>
          <p className="mt-1 font-mono-data text-sm font-bold text-forest">
            ₹{estimate.costPerKm}/km
          </p>
        </div>
        <div className="rounded border border-hairline bg-white p-3">
          <p className="font-mono-data uppercase text-charcoal-muted">
            {t('intelligenceUI.cost.costPerKg')}
          </p>
          <p className="mt-1 font-mono-data text-sm font-bold text-forest">
            ₹{estimate.costPerKg}/kg
          </p>
        </div>
        <div className="rounded border border-hairline bg-white p-3">
          <p className="font-mono-data uppercase text-charcoal-muted">
            {t('intelligenceUI.cost.fuelRateUsed')}
          </p>
          <p className="mt-1 font-mono-data text-sm font-bold text-forest">
            ₹{estimate.inputs.fuelPricePerUnit}/{estimate.fuelUnit}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded border border-hairline bg-white">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-hairline bg-sand-light font-mono-data text-[11px] uppercase text-charcoal-muted">
            <tr>
              <th className="px-4 py-2.5">{t('intelligenceUI.cost.expenseItem')}</th>
              <th className="px-4 py-2.5">{t('intelligenceUI.cost.sourceType')}</th>
              <th className="px-4 py-2.5 text-right">{t('intelligenceUI.cost.amount')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {estimate.breakdown.map((line) => (
              <tr key={line.key}>
                <td className="px-4 py-2.5">
                  <p className="font-medium text-charcoal">
                    {t(`intelligenceUI.cost.lines.${line.key}`)}
                  </p>
                  {line.formulaNote && (
                    <p className="font-mono-data text-[11px] text-charcoal-muted">
                      {line.formulaNote}
                    </p>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  <span className="rounded-sm border border-hairline bg-sand-light px-2 py-0.5 font-mono-data text-[10px] uppercase text-charcoal">
                    {t(`intelligenceUI.cost.provenance.${line.provenance}`)}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-right font-mono-data font-semibold text-forest">
                  {line.amount === null ? t('intelligenceUI.cost.unavailable') : formatCurrencyINR(line.amount)}
                </td>
              </tr>
            ))}
            <tr className="bg-sand-light/60 font-bold text-forest">
              <td className="px-4 py-3" colSpan={2}>
                {t('intelligenceUI.cost.totalEstimated')}
              </td>
              <td className="px-4 py-3 text-right font-mono-data text-base">
                {formatCurrencyINR(estimate.totalEstimatedCost)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="rounded border border-hairline bg-white px-4 py-3 text-xs space-y-1">
        <p>
          <strong>{t('intelligenceUI.cost.fuelSourceLabel')}:</strong>{' '}
          {estimate.inputs.fuelPriceSource} ({estimate.inputs.fuelPriceUpdatedAt})
        </p>
        {estimate.suggestedPriceRange ? (
          <p>
            <strong>{t('intelligenceUI.cost.historicalRangeLabel')}:</strong>{' '}
            <span className="font-mono-data">
              {formatCurrencyINR(estimate.suggestedPriceRange.minTotal)} –{' '}
              {formatCurrencyINR(estimate.suggestedPriceRange.maxTotal)} (median{' '}
              {formatCurrencyINR(estimate.suggestedPriceRange.medianTotal)},{' '}
              {estimate.suggestedPriceRange.sampleCount} samples)
            </span>
          </p>
        ) : (
          <p className="text-charcoal-muted">{t('intelligenceUI.cost.noHistoricalRange')}</p>
        )}
      </div>

      {estimate.missingInformation.length > 0 && (
        <AlertBanner tone="warning" title={t('intelligenceUI.cost.missingInfoTitle')}>
          <ul className="list-disc pl-4 space-y-0.5">
            {estimate.missingInformation.map((code) => (
              <li key={code}>{t(`intelligenceUI.cost.missingItems.${code}`)}</li>
            ))}
          </ul>
        </AlertBanner>
      )}
    </Card>
  );
}
