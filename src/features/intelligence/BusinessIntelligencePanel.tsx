import { useEffect, useState } from 'react';
import { Layers, Navigation } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AlertBanner, Button, Card, Input, Select } from '@/components/ui';
import { DEFAULT_LOGISTICS_SETTINGS, getDefaultMileage } from '@/configuration/logisticsDefaults';
import { FUEL_TYPES, VEHICLE_TYPES } from '@/constants/marketplace';
import { shipmentService } from '@/services';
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
  FuelType,
  LogisticsCostSettings,
  RouteCalculationResult,
  ShipmentWithPrivateDetails,
  Vehicle,
  VehicleType,
} from '@/types';
import { formatCurrencyINR } from '@/utils/formatters';
import { cn } from '@/utils/cn';
import { CostBreakdownPanel } from './CostBreakdownPanel';
import { RouteMap } from './RouteMap';

interface BusinessIntelligencePanelProps {
  businessOwnerUid: string;
  shipments: ShipmentWithPrivateDetails[];
}

export function BusinessIntelligencePanel({
  businessOwnerUid,
  shipments,
}: BusinessIntelligencePanelProps) {
  const { t } = useTranslation();
  const [selectedShipmentId, setSelectedShipmentId] = useState<string>(shipments[0]?.id ?? '');
  const [settings, setSettings] = useState<LogisticsCostSettings>(DEFAULT_LOGISTICS_SETTINGS);
  const [historicalTotals, setHistoricalTotals] = useState<number[]>([]);

  const [fuelType, setFuelType] = useState<FuelType>('diesel');
  const [vehicleTypeOverride, setVehicleTypeOverride] = useState<VehicleType>(
    shipments[0]?.requiredVehicleType ?? 'lcv',
  );
  const [tollInput, setTollInput] = useState('');
  const [loadingInput, setLoadingInput] = useState('');

  const [routeResult, setRouteResult] = useState<RouteCalculationResult | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState('route-1');
  const [costEstimate, setCostEstimate] = useState<CostEstimationResult | null>(null);
  const [consolidations, setConsolidations] = useState<ConsolidationCandidate[]>([]);
  const [selectedConsolidationId, setSelectedConsolidationId] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isConsolidating, setIsConsolidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoToast, setInfoToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadDefaults() {
      const [loadedSettings, history] = await Promise.all([
        intelligencePersistenceService.getLogisticsSettings(),
        intelligencePersistenceService.fetchHistoricalComparablePrices(),
      ]);
      if (!active) return;
      setSettings(loadedSettings);
      setHistoricalTotals(history);
    }
    void loadDefaults();
    return () => {
      active = false;
    };
  }, []);

  const activeShipment =
    shipments.find((s) => s.id === selectedShipmentId) ?? shipments[0] ?? null;

  const activeRoute =
    routeResult?.ok
      ? (routeResult.routes.find((r) => r.id === selectedRouteId) ?? routeResult.routes[0] ?? null)
      : null;

  const activeConsolidation =
    consolidations.find((c) => c.id === selectedConsolidationId) ?? null;

  const recomputeCostForRoute = (distanceKm: number) => {
    if (!activeShipment) return;
    const est = estimateTransportCost(
      {
        distanceKm,
        vehicleType: vehicleTypeOverride,
        vehicleCapacityKg: Math.max(activeShipment.weightKg, 2500),
        cargoWeightKg: activeShipment.weightKg,
        fuelType,
        mileageKmPerUnit: getDefaultMileage(vehicleTypeOverride, settings),
        tollExpenses: tollInput.trim() ? Number(tollInput) : null,
        loadingUnloadingExpenses: loadingInput.trim() ? Number(loadingInput) : undefined,
      },
      settings,
      historicalTotals,
    );
    setCostEstimate(est);
    return est;
  };

  const handleCalculateRouteAndCost = async () => {
    if (!activeShipment) return;
    setError(null);
    setInfoToast(null);
    setIsCalculating(true);

    try {
      const [originGeo, destGeo] = await Promise.all([
        geocodeLocation({
          address: activeShipment.privateDetails?.pickupAddress,
          villageTown: activeShipment.pickupVillageTown,
          district: activeShipment.pickupDistrict,
          state: activeShipment.pickupState,
        }),
        geocodeLocation({
          address: activeShipment.privateDetails?.destinationAddress,
          villageTown: activeShipment.destinationVillageTown,
          district: activeShipment.destinationDistrict,
          state: activeShipment.destinationState,
        }),
      ]);

      if (!originGeo.ok) {
        setError(`${t('intelligenceUI.errors.originGeocode')}: ${originGeo.message}`);
        return;
      }
      if (!destGeo.ok) {
        setError(`${t('intelligenceUI.errors.destinationGeocode')}: ${destGeo.message}`);
        return;
      }

      const routeRes = await calculateDrivingRoutes(originGeo.point, destGeo.point, {
        alternatives: true,
      });
      setRouteResult(routeRes);

      if (!routeRes.ok) {
        setError(routeRes.message);
        setCostEstimate(null);
        return;
      }

      const firstRoute = routeRes.routes[0]!;
      setSelectedRouteId(firstRoute.id);
      const est = recomputeCostForRoute(firstRoute.distanceKm);

      await intelligencePersistenceService.saveRouteCalculation(businessOwnerUid, routeRes, {
        shipmentId: activeShipment.id,
      });
      if (est) {
        await intelligencePersistenceService.saveCostEstimate(
          businessOwnerUid,
          {
            distanceKm: firstRoute.distanceKm,
            vehicleType: vehicleTypeOverride,
            vehicleCapacityKg: Math.max(activeShipment.weightKg, 2500),
            cargoWeightKg: activeShipment.weightKg,
            fuelType,
          },
          est,
          { shipmentId: activeShipment.id },
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsCalculating(false);
    }
  };

  const handleFindConsolidation = async () => {
    if (!activeShipment) return;
    setError(null);
    setInfoToast(null);
    setIsConsolidating(true);
    setConsolidations([]);
    setSelectedConsolidationId(null);

    try {
      const openShipments = await shipmentService.getMarketplaceShipments();
      const poolToGeocode = openShipments
        .filter((s) => s.id !== activeShipment.id)
        .slice(0, 8);

      const primaryOrigin = await geocodeLocation({
        villageTown: activeShipment.pickupVillageTown,
        district: activeShipment.pickupDistrict,
        state: activeShipment.pickupState,
      });
      const primaryDest = await geocodeLocation({
        villageTown: activeShipment.destinationVillageTown,
        district: activeShipment.destinationDistrict,
        state: activeShipment.destinationState,
      });

      if (!primaryOrigin.ok || !primaryDest.ok) {
        setError(t('intelligenceUI.errors.consolidationGeocodeFailed'));
        return;
      }

      const primaryGeo: GeocodedShipment = {
        shipment: activeShipment,
        pickupPoint: primaryOrigin.point,
        destinationPoint: primaryDest.point,
      };

      const geocodedPool: GeocodedShipment[] = [];
      for (const s of poolToGeocode) {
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

      // Evaluate against a standard reference vehicle capacity matching the requested class
      const refVehicle: Vehicle = {
        id: 'reference-vehicle',
        providerUid: '',
        registrationNumber: 'REF-CORRIDOR',
        vehicleType: vehicleTypeOverride,
        maxLoadCapacityKg: vehicleTypeOverride === 'mini_pickup' ? 1500 : vehicleTypeOverride === 'lcv' ? 3500 : 7500,
        dimensionsCm: { length: 420, width: 200, height: 190 },
        fuelType,
        serviceArea: activeShipment.pickupDistrict,
        availabilityStatus: 'available',
        isActive: true,
        createdAt: null,
        updatedAt: null,
      };

      const matches = await findConsolidationCandidates(
        primaryGeo,
        geocodedPool,
        refVehicle,
        settings,
      );
      setConsolidations(matches);
      if (matches[0]) {
        setSelectedConsolidationId(matches[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    } finally {
      setIsConsolidating(false);
    }
  };

  const handleSaveConsolidationProposal = async (candidate: ConsolidationCandidate) => {
    try {
      await intelligencePersistenceService.saveConsolidationSuggestion(
        businessOwnerUid,
        [businessOwnerUid],
        candidate,
        'reference-vehicle',
      );
      setInfoToast(t('intelligenceUI.consolidation.proposalSaved'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('marketplace.errors.unexpected'));
    }
  };

  if (shipments.length === 0) {
    return (
      <Card surface="ivory" padding="lg" className="text-center space-y-2">
        <p className="font-display text-lg font-bold text-forest">
          {t('intelligenceUI.business.noShipmentsTitle')}
        </p>
        <p className="text-sm text-charcoal-muted">
          {t('intelligenceUI.business.noShipmentsBody')}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card surface="ivory" padding="md" className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <div className="lg:col-span-2">
            <Select
              label={t('intelligenceUI.business.selectShipment')}
              value={activeShipment?.id ?? ''}
              onChange={(e) => {
                setSelectedShipmentId(e.target.value);
                const found = shipments.find((s) => s.id === e.target.value);
                if (found) setVehicleTypeOverride(found.requiredVehicleType);
              }}
              options={shipments.map((s) => ({
                value: s.id,
                label: `${s.shipmentCode} · ${s.pickupVillageTown} → ${s.destinationVillageTown}`,
              }))}
            />
          </div>
          <Select
            label={t('marketplace.fields.vehicleType')}
            value={vehicleTypeOverride}
            onChange={(e) => setVehicleTypeOverride(e.target.value as VehicleType)}
            options={VEHICLE_TYPES.map((vt) => ({
              value: vt,
              label: t(`marketplace.vehicleTypes.${vt}`),
            }))}
          />
          <Select
            label={t('marketplace.provider.vehicles.fuelType')}
            value={fuelType}
            onChange={(e) => setFuelType(e.target.value as FuelType)}
            options={FUEL_TYPES.map((ft) => ({
              value: ft,
              label: t(`marketplace.fuelTypes.${ft}`),
            }))}
          />
          <Input
            label={t('intelligenceUI.cost.optionalTolls')}
            type="number"
            min="0"
            value={tollInput}
            onChange={(e) => setTollInput(e.target.value)}
            placeholder="₹"
          />
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-56">
            <Input
              label={t('intelligenceUI.cost.optionalLoading')}
              type="number"
              min="0"
              value={loadingInput}
              onChange={(e) => setLoadingInput(e.target.value)}
              placeholder={`₹${settings.defaultLoadingUnloadingExpense}`}
            />
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="secondary"
              isLoading={isConsolidating}
              onClick={() => {
                void handleFindConsolidation();
              }}
              leftIcon={<Layers className="h-4 w-4" aria-hidden="true" />}
            >
              {t('intelligenceUI.consolidation.findButton')}
            </Button>
            <Button
              variant="primary"
              isLoading={isCalculating}
              onClick={() => {
                void handleCalculateRouteAndCost();
              }}
              leftIcon={<Navigation className="h-4 w-4" aria-hidden="true" />}
            >
              {t('intelligenceUI.route.calculateButton')}
            </Button>
          </div>
        </div>
      </Card>

      {error && (
        <AlertBanner tone="error" title={t('marketplace.errors.actionFailed')}>
          {error}
        </AlertBanner>
      )}
      {infoToast && (
        <AlertBanner tone="info" title={t('marketplace.successTitle')}>
          {infoToast}
        </AlertBanner>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <RouteMap
            origin={routeResult?.ok ? routeResult.origin : null}
            destination={routeResult?.ok ? routeResult.destination : null}
            routes={routeResult?.ok ? routeResult.routes : []}
            selectedRouteId={selectedRouteId}
            onSelectRoute={(id) => {
              setSelectedRouteId(id);
              const found = routeResult?.ok
                ? routeResult.routes.find((r) => r.id === id)
                : undefined;
              if (found) recomputeCostForRoute(found.distanceKm);
            }}
            extraPolyline={activeConsolidation?.combinedRouteGeometry}
          />

          {routeResult?.ok && (
            <Card surface="ivory" padding="md" className="space-y-4">
              <h3 className="font-display text-base font-bold text-forest">
                {t('intelligenceUI.route.alternativesTitle')}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {routeResult.routes.map((route) => {
                  const est = activeShipment
                    ? estimateTransportCost(
                        {
                          distanceKm: route.distanceKm,
                          vehicleType: vehicleTypeOverride,
                          vehicleCapacityKg: Math.max(activeShipment.weightKg, 2500),
                          cargoWeightKg: activeShipment.weightKg,
                          fuelType,
                          mileageKmPerUnit: getDefaultMileage(vehicleTypeOverride, settings),
                          tollExpenses: tollInput.trim() ? Number(tollInput) : null,
                        },
                        settings,
                      )
                    : null;

                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => {
                        setSelectedRouteId(route.id);
                        recomputeCostForRoute(route.distanceKm);
                      }}
                      className={cn(
                        'rounded-md border p-3.5 text-left transition-colors cursor-pointer space-y-1',
                        selectedRouteId === route.id
                          ? 'border-forest bg-forest text-white'
                          : 'border-hairline bg-white text-charcoal hover:bg-sand-light',
                      )}
                    >
                      <div className="flex items-center justify-between text-xs font-mono-data">
                        <span>{route.label}</span>
                        <span>{route.distanceKm} km</span>
                      </div>
                      <p className="font-mono-data text-xs opacity-85">
                        {route.durationMinutes} min · {route.roadSummary}
                      </p>
                      {est && (
                        <p className="font-mono-data text-xs font-bold">
                          Est. {formatCurrencyINR(est.totalEstimatedCost)}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              {activeRoute && activeRoute.ruralWarnings.length > 0 && (
                <AlertBanner tone="warning" title={t('intelligenceUI.route.ruralWarningsTitle')}>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {activeRoute.ruralWarnings.map((code) => (
                      <li key={code}>{t(`intelligenceUI.route.warnings.${code}`)}</li>
                    ))}
                  </ul>
                </AlertBanner>
              )}
            </Card>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4">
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
        <Card surface="ivory" padding="lg" className="space-y-4">
          <div className="border-b border-hairline pb-3">
            <h3 className="font-display text-lg font-bold text-forest">
              {t('intelligenceUI.consolidation.resultsTitle')}
            </h3>
            <p className="text-xs text-charcoal-muted">
              {t('intelligenceUI.consolidation.approvalNote')}
            </p>
          </div>
          <div className="space-y-3">
            {consolidations.map((cand) => (
              <div
                key={cand.id}
                className="rounded-md border border-hairline bg-white p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono-data text-xs font-semibold text-terracotta-hover">
                      {cand.shipmentCodes.join(' + ')} · Score {cand.compatibilityScore}/100
                    </p>
                    <p className="text-sm font-bold text-forest">
                      {cand.pickupLocations.join(' & ')} → {cand.destinationLocations.join(' & ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setSelectedConsolidationId(cand.id)}
                    >
                      {t('intelligenceUI.consolidation.previewMap')}
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        void handleSaveConsolidationProposal(cand);
                      }}
                    >
                      {t('intelligenceUI.consolidation.proposeButton')}
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4 text-xs font-mono-data">
                  <div>
                    Total Weight: {cand.totalWeightKg}/{cand.vehicleCapacityKg} kg (
                    {cand.capacityUtilizationPct}%)
                  </div>
                  <div>
                    Combined Route: {cand.consolidatedDistanceKm} km (+{cand.additionalDistanceKm} km)
                  </div>
                  <div>
                    Shared Cost: {formatCurrencyINR(cand.consolidatedSharedCost)} (
                    {cand.estimatedCostPerShipment.map(formatCurrencyINR).join(' / ')})
                  </div>
                  <div>
                    Potential Savings:{' '}
                    {cand.potentialSavings !== null
                      ? `${formatCurrencyINR(cand.potentialSavings)} (${cand.potentialSavingsPct}%)`
                      : '—'}
                  </div>
                </div>

                <ul className="list-disc pl-4 text-xs text-charcoal-muted">
                  {cand.matchingReasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
