import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Card, Input } from '@/components/ui';
import { env } from '@/configuration/env';
import { DEFAULT_LOGISTICS_SETTINGS } from '@/configuration/logisticsDefaults';
import { intelligencePersistenceService } from '@/services/intelligence';
import type {
  LogisticsCostSettings,
  SavedCostEstimateDoc,
  SavedRouteCalculationDoc,
} from '@/types';
import { formatCurrencyINR } from '@/utils/formatters';

interface AdminIntelligencePanelProps {
  adminUid: string;
}

export function AdminIntelligencePanel({ adminUid }: AdminIntelligencePanelProps) {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<LogisticsCostSettings>(DEFAULT_LOGISTICS_SETTINGS);
  const [routeCalcs, setRouteCalcs] = useState<SavedRouteCalculationDoc[]>([]);
  const [costEstimates, setCostEstimates] = useState<SavedCostEstimateDoc[]>([]);
  const [consolidationCount, setConsolidationCount] = useState(0);

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [loadedSettings, routes, costs, consolCount] = await Promise.all([
          intelligencePersistenceService.getLogisticsSettings(),
          intelligencePersistenceService.listRecentRouteCalculations(10),
          intelligencePersistenceService.listRecentCostEstimates(10),
          intelligencePersistenceService.listConsolidationCount(),
        ]);
        if (!active) return;
        setSettings(loadedSettings);
        setRouteCalcs(routes);
        setCostEstimates(costs);
        setConsolidationCount(consolCount);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : t('marketplace.errors.loadFailed'));
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [t]);

  const handleSaveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    setError(null);
    setIsSaving(true);
    try {
      await intelligencePersistenceService.saveLogisticsSettings(adminUid, {
        fuelPricesPerUnit: settings.fuelPricesPerUnit,
        defaultMileageByVehicle: settings.defaultMileageByVehicle,
        defaultDriverAllowancePerDay: Number(settings.defaultDriverAllowancePerDay),
        defaultLoadingUnloadingExpense: Number(settings.defaultLoadingUnloadingExpense),
        fuelPriceSource: settings.fuelPriceSource,
        fuelPriceUpdatedAt: new Date().toISOString().slice(0, 10),
      });
      setFeedback(t('intelligenceUI.admin.settingsSaved'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
            {t('intelligenceUI.admin.routeCalculations')}
          </p>
          <p className="mt-1 font-mono-data text-2xl font-bold text-forest">
            {routeCalcs.length}
          </p>
        </Card>
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
            {t('intelligenceUI.admin.costEstimates')}
          </p>
          <p className="mt-1 font-mono-data text-2xl font-bold text-forest">
            {costEstimates.length}
          </p>
        </Card>
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
            {t('intelligenceUI.admin.consolidations')}
          </p>
          <p className="mt-1 font-mono-data text-2xl font-bold text-forest">
            {consolidationCount}
          </p>
        </Card>
        <Card surface="ivory" padding="md">
          <p className="font-mono-data text-[11px] uppercase text-charcoal-muted">
            {t('intelligenceUI.admin.geminiBackend')}
          </p>
          <p className="mt-1 font-mono-data text-xs font-bold text-forest">
            {env.apiBaseUrl ? 'CONNECTED' : 'URL NOT CONFIGURED'}
          </p>
        </Card>
      </div>

      {feedback && (
        <AlertBanner tone="info" title={t('marketplace.successTitle')}>
          {feedback}
        </AlertBanner>
      )}
      {error && (
        <AlertBanner tone="error" title={t('marketplace.errors.actionFailed')}>
          {error}
        </AlertBanner>
      )}

      <Card surface="ivory" padding="lg">
        <form onSubmit={handleSaveSettings} className="space-y-5">
          <div className="border-b border-hairline pb-3">
            <h2 className="font-display text-lg font-bold text-forest">
              {t('intelligenceUI.admin.settingsTitle')}
            </h2>
            <p className="text-xs text-charcoal-muted">
              {t('intelligenceUI.admin.settingsSubtitle')}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <Input
              label="Diesel (₹/L)"
              type="number"
              min="1"
              step="any"
              value={settings.fuelPricesPerUnit.diesel}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  fuelPricesPerUnit: {
                    ...prev.fuelPricesPerUnit,
                    diesel: Number(e.target.value),
                  },
                }))
              }
            />
            <Input
              label="Petrol (₹/L)"
              type="number"
              min="1"
              step="any"
              value={settings.fuelPricesPerUnit.petrol}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  fuelPricesPerUnit: {
                    ...prev.fuelPricesPerUnit,
                    petrol: Number(e.target.value),
                  },
                }))
              }
            />
            <Input
              label="CNG (₹/kg)"
              type="number"
              min="1"
              step="any"
              value={settings.fuelPricesPerUnit.cng}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  fuelPricesPerUnit: {
                    ...prev.fuelPricesPerUnit,
                    cng: Number(e.target.value),
                  },
                }))
              }
            />
            <Input
              label="Electric (₹/kWh)"
              type="number"
              min="1"
              step="any"
              value={settings.fuelPricesPerUnit.electric}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  fuelPricesPerUnit: {
                    ...prev.fuelPricesPerUnit,
                    electric: Number(e.target.value),
                  },
                }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label={t('intelligenceUI.admin.driverAllowancePerDay')}
              type="number"
              min="0"
              value={settings.defaultDriverAllowancePerDay}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  defaultDriverAllowancePerDay: Number(e.target.value),
                }))
              }
            />
            <Input
              label={t('intelligenceUI.admin.loadingExpenseDefault')}
              type="number"
              min="0"
              value={settings.defaultLoadingUnloadingExpense}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  defaultLoadingUnloadingExpense: Number(e.target.value),
                }))
              }
            />
            <Input
              label={t('intelligenceUI.cost.fuelSourceLabel')}
              value={settings.fuelPriceSource}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  fuelPriceSource: e.target.value,
                }))
              }
            />
          </div>

          <div className="flex justify-end border-t border-hairline pt-4">
            <Button type="submit" variant="primary" isLoading={isSaving}>
              {t('intelligenceUI.admin.saveSettingsButton')}
            </Button>
          </div>
        </form>
      </Card>

      {routeCalcs.length > 0 && (
        <Card surface="ivory" padding="md" className="space-y-3">
          <h3 className="font-display text-base font-bold text-forest">
            {t('intelligenceUI.admin.recentActivityTitle')}
          </h3>
          <div className="divide-y divide-hairline rounded border border-hairline bg-white text-xs">
            {routeCalcs.slice(0, 5).map((rc) => (
              <div key={rc.id} className="flex flex-wrap justify-between gap-2 px-4 py-2.5">
                <span className="truncate max-w-lg text-charcoal">
                  {rc.originLabel.split(',')[0]} → {rc.destinationLabel.split(',')[0]}
                </span>
                <span className="font-mono-data font-semibold text-forest">
                  {rc.distanceKm} km · {rc.durationMinutes} min ({rc.routingProvider})
                </span>
              </div>
            ))}
            {costEstimates.slice(0, 3).map((ce) => (
              <div key={ce.id} className="flex flex-wrap justify-between gap-2 px-4 py-2.5 bg-sand-light/40">
                <span className="text-charcoal-muted">
                  Cost Estimate ({ce.inputs.cargoWeightKg} kg · {ce.inputs.distanceKm} km)
                </span>
                <span className="font-mono-data font-semibold text-terracotta-hover">
                  {formatCurrencyINR(ce.totalEstimatedCost)} (₹{ce.costPerKm}/km)
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
