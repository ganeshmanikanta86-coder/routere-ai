import { useEffect, useState } from 'react';
import { Layers, Navigation } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Card, Input, Select } from '@/components/ui';
import { DEFAULT_LOGISTICS_SETTINGS, getDefaultMileage } from '@/configuration/logisticsDefaults';
import {
  calculateDrivingRoutes,
  estimateTransportCost,
  findConsolidationCandidates,
  geocodeLocation,
  intelligencePersistenceService,
  type GeocodedShipment,
} from '@/services/intelligence';
import type {
  ConsolidationCandidate,
  CostEstimationResult,
  LogisticsCostSettings,
  RouteCalculationResult,
  Shipment,
  Vehicle,
} from '@/types';
import { formatCurrencyINR, formatWeightKg } from '@/utils/formatters';
import { CostBreakdownPanel } from './CostBreakdownPanel';
import { RouteMap } from './RouteMap';

interface ProviderRoutePlannerPanelProps {
  providerUid: string;
  vehicles: Vehicle[];
  marketplaceShipments: Shipment[];
}

export function ProviderRoutePlannerPanel({
  providerUid,
  vehicles,
  marketplaceShipments,
}: ProviderRoutePlannerPanelProps) {
  const { t } = useTranslation();
  const activeVehicles = vehicles.filter((v) => v.isActive);
  const [selectedVehicleId, setSelectedVehicleId] = useState(activeVehicles[0]?.id ?? '');
  const [selectedShipmentId, setSelectedShipmentId] = useState(marketplaceShipments[0]?.id ?? '');
  const [settings, setSettings] = useState<LogisticsCostSettings>(DEFAULT_LOGISTICS_SETTINGS);

  const [mileageOverride, setMileageOverride] = useState('');
  const [fuelPriceOverride, setFuelPriceOverride] = useState('');
  const [tollInput, setTollInput] = useState('');
  const [driverAllowanceInput, setDriverAllowanceInput] = useState('');

  const [routeResult, setRouteResult] = useState<RouteCalculationResult | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState('route-1');
  const [costEstimate, setCostEstimate] = useState<CostEstimationResult | null>(null);
  const [consolidations, setConsolidations] = useState<ConsolidationCandidate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isConsolidating, setIsConsolidating] = useState(false);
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

  const vehicle = activeVehicles.find((v) => v.id === selectedVehicleId) ?? activeVehicles[0] ?? null;
  const shipment =
    marketplaceShipments.find((s) => s.id === selectedShipmentId) ?? marketplaceShipments[0] ?? null;

  const handlePlanRoute = async () => {
    if (!vehicle || !shipment) return;
    setError(null);
    setIsLoading(true);
    try {
      const [originGeo, destGeo] = await Promise.all([
        geocodeLocation({
          villageTown: shipment.pickupVillageTown,
          district: shipment.pickupDistrict,
          state: shipment.pickupState,
        }),
        geocodeLocation({
          villageTown: shipment.destinationVillageTown,
          district: shipment.destinationDistrict,
          state: shipment.destinationState,
        }),
      ]);

      if (!originGeo.ok || !destGeo.ok) {
        setError(t('intelligenceUI.errors.consolidationGeocodeFailed'));
        return;
      }

      const routeRes = await calculateDrivingRoutes(originGeo.point, destGeo.point, {
        alternatives: true,
      });
      setRouteResult(routeRes);

      if (!routeRes.ok) {
        setError(routeRes.message);
        return;
      }

      const first = routeRes.routes[0]!;
      setSelectedRouteId(first.id);
      const est = estimateTransportCost(
        {
          distanceKm: first.distanceKm,
          vehicleType: vehicle.vehicleType,
          vehicleCapacityKg: vehicle.maxLoadCapacityKg,
          cargoWeightKg: shipment.weightKg,
          fuelType: vehicle.fuelType,
          mileageKmPerUnit: mileageOverride.trim()
            ? Number(mileageOverride)
            : getDefaultMileage(vehicle.vehicleType, settings),
          fuelPricePerUnit: fuelPriceOverride.trim() ? Number(fuelPriceOverride) : undefined,
          driverAllowance: driverAllowanceInput.trim() ? Number(driverAllowanceInput) : undefined,
          tollExpenses: tollInput.trim() ? Number(tollInput) : null,
        },
        settings,
      );
      setCostEstimate(est);
      await intelligencePersistenceService.saveRouteCalculation(providerUid, routeRes, {
        shipmentId: shipment.id,
        vehicleId: vehicle.id,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleFindConsolidations = async () => {
    if (!vehicle || !shipment) return;
    setError(null);
    setIsConsolidating(true);
    try {
      const [pOrig, pDest] = await Promise.all([
        geocodeLocation({
          villageTown: shipment.pickupVillageTown,
          district: shipment.pickupDistrict,
          state: shipment.pickupState,
        }),
        geocodeLocation({
          villageTown: shipment.destinationVillageTown,
          district: shipment.destinationDistrict,
          state: shipment.destinationState,
        }),
      ]);
      if (!pOrig.ok || !pDest.ok) {
        setError(t('intelligenceUI.errors.consolidationGeocodeFailed'));
        return;
      }

      const pool: GeocodedShipment[] = [];
      for (const s of marketplaceShipments.filter((x) => x.id !== shipment.id).slice(0, 8)) {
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
          pool.push({ shipment: s, pickupPoint: p.point, destinationPoint: d.point });
        }
      }

      const matches = await findConsolidationCandidates(
        { shipment, pickupPoint: pOrig.point, destinationPoint: pDest.point },
        pool,
        vehicle,
        settings,
      );
      setConsolidations(matches);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsConsolidating(false);
    }
  };

  if (activeVehicles.length === 0 || marketplaceShipments.length === 0) {
    return (
      <Card surface="ivory" padding="lg" className="text-sm text-charcoal-muted">
        {t('intelligenceUI.provider.plannerEmpty')}
      </Card>
    );
  }

  const capacityUtil =
    vehicle && shipment
      ? Math.min(100, Math.round((shipment.weightKg / vehicle.maxLoadCapacityKg) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <Card surface="ivory" padding="md" className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label={t('intelligenceUI.provider.selectVehicle')}
            value={vehicle?.id ?? ''}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            options={activeVehicles.map((v) => ({
              value: v.id,
              label: `${v.registrationNumber} (${formatWeightKg(v.maxLoadCapacityKg)})`,
            }))}
          />
          <Select
            label={t('intelligenceUI.business.selectShipment')}
            value={shipment?.id ?? ''}
            onChange={(e) => setSelectedShipmentId(e.target.value)}
            options={marketplaceShipments.map((s) => ({
              value: s.id,
              label: `${s.shipmentCode} · ${s.pickupVillageTown} → ${s.destinationVillageTown}`,
            }))}
          />
          <Input
            label={t('intelligenceUI.provider.mileageInput')}
            type="number"
            min="1"
            step="any"
            value={mileageOverride}
            onChange={(e) => setMileageOverride(e.target.value)}
            placeholder={
              vehicle ? String(getDefaultMileage(vehicle.vehicleType, settings)) : ''
            }
          />
          <Input
            label={t('intelligenceUI.provider.fuelPriceInput')}
            type="number"
            min="1"
            step="any"
            value={fuelPriceOverride}
            onChange={(e) => setFuelPriceOverride(e.target.value)}
            placeholder={vehicle ? `₹${settings.fuelPricesPerUnit[vehicle.fuelType]}` : '₹'}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3 items-end">
          <Input
            label={t('intelligenceUI.cost.optionalTolls')}
            type="number"
            min="0"
            value={tollInput}
            onChange={(e) => setTollInput(e.target.value)}
            placeholder="₹"
          />
          <Input
            label={t('intelligenceUI.provider.driverAllowanceInput')}
            type="number"
            min="0"
            value={driverAllowanceInput}
            onChange={(e) => setDriverAllowanceInput(e.target.value)}
            placeholder={`₹${settings.defaultDriverAllowancePerDay}/day`}
          />
          <div className="flex flex-wrap gap-2.5 justify-end">
            <Button
              variant="secondary"
              isLoading={isConsolidating}
              onClick={() => {
                void handleFindConsolidations();
              }}
              leftIcon={<Layers className="h-4 w-4" aria-hidden="true" />}
            >
              {t('intelligenceUI.consolidation.findButton')}
            </Button>
            <Button
              variant="primary"
              isLoading={isLoading}
              onClick={() => {
                void handlePlanRoute();
              }}
              leftIcon={<Navigation className="h-4 w-4" aria-hidden="true" />}
            >
              {t('intelligenceUI.route.calculateButton')}
            </Button>
          </div>
        </div>

        {vehicle && shipment && (
          <div className="rounded border border-hairline bg-white px-4 py-2.5 text-xs flex flex-wrap justify-between gap-2">
            <span>
              {t('intelligenceUI.provider.capacityUtilization')}:{' '}
              <strong className="font-mono-data text-forest">
                {shipment.weightKg} / {vehicle.maxLoadCapacityKg} kg ({capacityUtil}%)
              </strong>
            </span>
            {shipment.weightKg > vehicle.maxLoadCapacityKg && (
              <span className="font-semibold text-terracotta-hover">
                {t('intelligenceUI.provider.exceedsCapacityWarning')}
              </span>
            )}
          </div>
        )}
      </Card>

      {error && (
        <AlertBanner tone="error" title={t('marketplace.errors.actionFailed')}>
          {error}
        </AlertBanner>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <RouteMap
            origin={routeResult?.ok ? routeResult.origin : null}
            destination={routeResult?.ok ? routeResult.destination : null}
            routes={routeResult?.ok ? routeResult.routes : []}
            selectedRouteId={selectedRouteId}
            onSelectRoute={setSelectedRouteId}
          />
        </div>
        <div className="lg:col-span-5">
          {costEstimate ? (
            <CostBreakdownPanel estimate={costEstimate} />
          ) : (
            <Card surface="ivory" padding="lg" className="text-sm text-charcoal-muted">
              {t('intelligenceUI.route.promptHint')}
            </Card>
          )}
        </div>
      </div>

      {consolidations.length > 0 && (
        <Card surface="ivory" padding="md" className="space-y-3">
          <h3 className="font-display text-base font-bold text-forest">
            {t('intelligenceUI.consolidation.resultsTitle')}
          </h3>
          {consolidations.map((c) => (
            <div
              key={c.id}
              className="rounded border border-hairline bg-white p-4 text-xs space-y-1.5"
            >
              <p className="font-mono-data font-bold text-forest">
                {c.shipmentCodes.join(' + ')} · Score {c.compatibilityScore}/100 ·{' '}
                {c.totalWeightKg}/{c.vehicleCapacityKg} kg
              </p>
              <p className="text-charcoal-muted">
                {c.consolidatedDistanceKm} km · Shared Est. {formatCurrencyINR(c.consolidatedSharedCost)}{' '}
                (Savings: {formatCurrencyINR(c.potentialSavings ?? 0)})
              </p>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
