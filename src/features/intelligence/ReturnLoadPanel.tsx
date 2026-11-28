import { useEffect, useState, type FormEvent } from 'react';
import { CornerUpLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Card, Input, Select } from '@/components/ui';
import { DEFAULT_LOGISTICS_SETTINGS } from '@/configuration/logisticsDefaults';
import {
  findReturnLoadOpportunities,
  geocodeLocation,
  intelligencePersistenceService,
  type GeocodedMarketplaceShipment,
} from '@/services/intelligence';
import type {
  LogisticsCostSettings,
  ReturnLoadOpportunity,
  Shipment,
  Vehicle,
} from '@/types';
import { formatCurrencyINR, formatWeightKg } from '@/utils/formatters';

interface ReturnLoadPanelProps {
  providerUid: string;
  vehicles: Vehicle[];
  marketplaceShipments: Shipment[];
  onSubmitQuoteForReturnLoad: (shipment: Shipment) => void;
}

export function ReturnLoadPanel({
  providerUid,
  vehicles,
  marketplaceShipments,
  onSubmitQuoteForReturnLoad,
}: ReturnLoadPanelProps) {
  const { t } = useTranslation();
  const availableVehicles = vehicles.filter(
    (v) => v.isActive && v.availabilityStatus === 'available',
  );

  const [vehicleId, setVehicleId] = useState(availableVehicles[0]?.id ?? '');
  const [outboundOrigin, setOutboundOrigin] = useState('');
  const [outboundOriginState, setOutboundOriginState] = useState('');
  const [outboundDest, setOutboundDest] = useState('');
  const [outboundDestState, setOutboundDestState] = useState('');
  const [returnDate, setReturnDate] = useState(new Date().toISOString().slice(0, 10));
  const [availableCapacityKg, setAvailableCapacityKg] = useState(
    availableVehicles[0] ? String(availableVehicles[0].maxLoadCapacityKg) : '',
  );
  const [confirmedAvailable, setConfirmedAvailable] = useState(false);

  const [settings, setSettings] = useState<LogisticsCostSettings>(DEFAULT_LOGISTICS_SETTINGS);
  const [opportunities, setOpportunities] = useState<ReturnLoadOpportunity[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void intelligencePersistenceService.getLogisticsSettings().then((s) => {
      if (active) setSettings(s);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectedVehicle =
    availableVehicles.find((v) => v.id === vehicleId) ?? availableVehicles[0] ?? null;

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!selectedVehicle) {
      setError(t('intelligenceUI.returnLoad.noAvailableVehicle'));
      return;
    }
    if (!confirmedAvailable) {
      setError(t('intelligenceUI.returnLoad.confirmAvailabilityError'));
      return;
    }
    if (!outboundOrigin.trim() || !outboundDest.trim()) {
      setError(t('marketplace.validation.completeRequiredFields'));
      return;
    }

    const cap = Number(availableCapacityKg);
    if (!Number.isFinite(cap) || cap <= 0 || cap > selectedVehicle.maxLoadCapacityKg) {
      setError(t('intelligenceUI.returnLoad.invalidCapacity'));
      return;
    }

    setIsSearching(true);
    setHasSearched(true);

    try {
      const [origGeo, destGeo] = await Promise.all([
        geocodeLocation({ villageTown: outboundOrigin, state: outboundOriginState || undefined }),
        geocodeLocation({ villageTown: outboundDest, state: outboundDestState || undefined }),
      ]);

      if (!origGeo.ok) {
        setError(`${t('intelligenceUI.errors.originGeocode')}: ${origGeo.message}`);
        return;
      }
      if (!destGeo.ok) {
        setError(`${t('intelligenceUI.errors.destinationGeocode')}: ${destGeo.message}`);
        return;
      }

      const geocodedPool: GeocodedMarketplaceShipment[] = [];
      for (const s of marketplaceShipments.slice(0, 12)) {
        const [p, d] = await Promise.all([
          geocodeLocation({
            villageTown: s.pickupVillageTown,
            district: s.pickupDistrict,
            state: s.pickupState,
          }),
          geocodeLocation({
            villageTown: s.destinationVillageTown,
            district: s.destinationDistrict,
            state: s.destinationState,
          }),
        ]);
        if (p.ok && d.ok) {
          geocodedPool.push({ shipment: s, pickupPoint: p.point, destinationPoint: d.point });
        }
      }

      const matches = await findReturnLoadOpportunities(
        {
          outboundOrigin: origGeo.point,
          outboundDestination: destGeo.point,
          vehicle: selectedVehicle,
          availableReturnCapacityKg: cap,
          returnReadyDate: returnDate,
          confirmedAvailable,
        },
        geocodedPool,
        settings,
      );

      setOpportunities(matches);
      if (matches[0]) {
        await intelligencePersistenceService.saveReturnLoadOpportunity(
          providerUid,
          selectedVehicle.id,
          outboundOrigin,
          outboundDest,
          matches[0],
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card surface="ivory" padding="lg">
        <form onSubmit={handleSearch} noValidate className="space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-forest">
              {t('intelligenceUI.returnLoad.title')}
            </h2>
            <p className="text-xs text-charcoal-muted">
              {t('intelligenceUI.returnLoad.subtitle')}
            </p>
          </div>

          {error && (
            <AlertBanner tone="error" title={t('marketplace.errors.actionFailed')}>
              {error}
            </AlertBanner>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              label={t('intelligenceUI.returnLoad.outboundOrigin')}
              placeholder="e.g. Srikakulam"
              value={outboundOrigin}
              onChange={(e) => setOutboundOrigin(e.target.value)}
              required
            />
            <Input
              label={t('intelligenceUI.returnLoad.originStateOptional')}
              placeholder="e.g. Andhra Pradesh"
              value={outboundOriginState}
              onChange={(e) => setOutboundOriginState(e.target.value)}
            />
            <Input
              label={t('intelligenceUI.returnLoad.outboundDestination')}
              placeholder="e.g. Visakhapatnam"
              value={outboundDest}
              onChange={(e) => setOutboundDest(e.target.value)}
              required
            />
            <Input
              label={t('intelligenceUI.returnLoad.destStateOptional')}
              placeholder="e.g. Andhra Pradesh"
              value={outboundDestState}
              onChange={(e) => setOutboundDestState(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3 items-end">
            <Select
              label={t('intelligenceUI.provider.selectVehicle')}
              value={selectedVehicle?.id ?? ''}
              onChange={(e) => {
                setVehicleId(e.target.value);
                const found = availableVehicles.find((v) => v.id === e.target.value);
                if (found) setAvailableCapacityKg(String(found.maxLoadCapacityKg));
              }}
              options={
                availableVehicles.length > 0
                  ? availableVehicles.map((v) => ({
                      value: v.id,
                      label: `${v.registrationNumber} (${formatWeightKg(v.maxLoadCapacityKg)})`,
                    }))
                  : [{ value: '', label: t('intelligenceUI.returnLoad.noAvailableVehicle') }]
              }
            />
            <Input
              label={t('intelligenceUI.returnLoad.availableCapacityKg')}
              type="number"
              min="1"
              value={availableCapacityKg}
              onChange={(e) => setAvailableCapacityKg(e.target.value)}
              required
            />
            <Input
              label={t('intelligenceUI.returnLoad.returnReadyDate')}
              type="date"
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              required
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-charcoal cursor-pointer">
            <input
              type="checkbox"
              checked={confirmedAvailable}
              onChange={(e) => setConfirmedAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-hairline accent-forest"
            />
            <span>{t('intelligenceUI.returnLoad.confirmAvailabilityLabel')}</span>
          </label>

          <div className="flex justify-end border-t border-hairline pt-3">
            <Button
              type="submit"
              variant="primary"
              isLoading={isSearching}
              disabled={availableVehicles.length === 0}
              leftIcon={<CornerUpLeft className="h-4 w-4" aria-hidden="true" />}
            >
              {t('intelligenceUI.returnLoad.searchButton')}
            </Button>
          </div>
        </form>
      </Card>

      {hasSearched && opportunities.length === 0 && !isSearching && (
        <Card surface="ivory" padding="lg" className="text-center text-sm text-charcoal-muted">
          {t('intelligenceUI.returnLoad.noMatches')}
        </Card>
      )}

      {opportunities.length > 0 && (
        <div className="space-y-3">
          {opportunities.map((opp) => {
            const matchedShipment = marketplaceShipments.find((s) => s.id === opp.shipmentId);
            return (
              <Card key={opp.shipmentId} surface="ivory" padding="md" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono-data text-xs font-semibold text-terracotta-hover">
                      {opp.shipmentCode} · {formatWeightKg(opp.cargoWeightKg)}
                    </p>
                    <h3 className="font-display text-base font-bold text-forest">
                      {opp.shipmentTitle} ({opp.pickupSummary} → {opp.destinationSummary})
                    </h3>
                  </div>
                  {matchedShipment && (
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => onSubmitQuoteForReturnLoad(matchedShipment)}
                    >
                      {t('marketplace.provider.actions.submitQuote')}
                    </Button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-4 text-xs font-mono-data">
                  <div>Direct Return: {opp.directReturnKm} km</div>
                  <div>With Return Cargo: {opp.returnWithCargoKm} km</div>
                  <div>Additional Distance: +{opp.additionalDistanceKm} km</div>
                  <div>
                    Marginal Operating Cost: +{formatCurrencyINR(opp.additionalOperatingCost)}
                  </div>
                </div>

                <ul className="list-disc pl-4 text-xs text-charcoal-muted">
                  {opp.compatibilityNotes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
