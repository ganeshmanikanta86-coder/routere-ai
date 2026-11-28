import {
  DEFAULT_LOGISTICS_SETTINGS,
  estimateDriverDays,
  getDefaultMileage,
  getFuelUnitLabel,
} from '@/configuration/logisticsDefaults';
import type {
  CostBreakdownLine,
  CostEstimationInput,
  CostEstimationResult,
  ExpenseProvenance,
  HistoricalPriceRange,
  LogisticsCostSettings,
} from '@/types';

export function computeHistoricalPriceRange(
  comparableTotals: number[],
): HistoricalPriceRange | null {
  const valid = comparableTotals.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  if (valid.length < 3) {
    return null;
  }

  const mid = Math.floor(valid.length / 2);
  const medianTotal =
    valid.length % 2 === 0
      ? Math.round(((valid[mid - 1] ?? 0) + (valid[mid] ?? 0)) / 2)
      : Math.round(valid[mid] ?? 0);

  return {
    minTotal: Math.round(valid[0] ?? 0),
    maxTotal: Math.round(valid[valid.length - 1] ?? 0),
    medianTotal,
    sampleCount: valid.length,
  };
}

export function estimateTransportCost(
  input: CostEstimationInput,
  settings: LogisticsCostSettings = DEFAULT_LOGISTICS_SETTINGS,
  historicalComparableTotals: number[] = [],
): CostEstimationResult {
  if (!Number.isFinite(input.distanceKm) || input.distanceKm <= 0) {
    throw new Error('Route distance must be greater than 0 km to estimate transport cost.');
  }
  if (!Number.isFinite(input.cargoWeightKg) || input.cargoWeightKg <= 0) {
    throw new Error('Cargo weight must be greater than 0 kg to estimate transport cost.');
  }

  const hasCustomMileage =
    typeof input.mileageKmPerUnit === 'number' &&
    Number.isFinite(input.mileageKmPerUnit) &&
    input.mileageKmPerUnit > 0;
  const mileageKmPerUnit = hasCustomMileage
    ? (input.mileageKmPerUnit as number)
    : getDefaultMileage(input.vehicleType, settings);
  const mileageProvenance: ExpenseProvenance = hasCustomMileage
    ? 'user_provided'
    : 'admin_configured';

  const hasCustomFuelPrice =
    typeof input.fuelPricePerUnit === 'number' &&
    Number.isFinite(input.fuelPricePerUnit) &&
    input.fuelPricePerUnit > 0;
  const fuelPricePerUnit = hasCustomFuelPrice
    ? (input.fuelPricePerUnit as number)
    : settings.fuelPricesPerUnit[input.fuelType];
  const fuelPriceProvenance: ExpenseProvenance = hasCustomFuelPrice
    ? 'user_provided'
    : 'admin_configured';

  const fuelUnit = getFuelUnitLabel(input.fuelType);
  const estimatedFuelConsumption = Number((input.distanceKm / mileageKmPerUnit).toFixed(2));
  const estimatedFuelExpense = Math.round(estimatedFuelConsumption * fuelPricePerUnit);

  const hasUserDriverAllowance =
    typeof input.driverAllowance === 'number' &&
    Number.isFinite(input.driverAllowance) &&
    input.driverAllowance >= 0;
  const driverDays = estimateDriverDays(input.distanceKm);
  const driverAllowance = hasUserDriverAllowance
    ? Math.round(input.driverAllowance as number)
    : Math.round(driverDays * settings.defaultDriverAllowancePerDay);

  const hasTolls =
    typeof input.tollExpenses === 'number' &&
    Number.isFinite(input.tollExpenses) &&
    input.tollExpenses >= 0;
  const tollExpenses = hasTolls ? Math.round(input.tollExpenses as number) : null;

  const hasUserLoading =
    typeof input.loadingUnloadingExpenses === 'number' &&
    Number.isFinite(input.loadingUnloadingExpenses) &&
    input.loadingUnloadingExpenses >= 0;
  const loadingUnloadingExpenses = hasUserLoading
    ? Math.round(input.loadingUnloadingExpenses as number)
    : Math.round(settings.defaultLoadingUnloadingExpense);

  const hasUserOther =
    typeof input.otherExpenses === 'number' &&
    Number.isFinite(input.otherExpenses) &&
    input.otherExpenses >= 0;
  const otherExpenses = hasUserOther ? Math.round(input.otherExpenses as number) : 0;

  const totalEstimatedCost =
    estimatedFuelExpense +
    driverAllowance +
    (tollExpenses ?? 0) +
    loadingUnloadingExpenses +
    otherExpenses;

  const costPerKm = Number((totalEstimatedCost / input.distanceKm).toFixed(2));
  const costPerKg = Number((totalEstimatedCost / input.cargoWeightKg).toFixed(2));

  const missingInformation: string[] = [];
  if (!hasTolls) {
    missingInformation.push('toll_fees_not_available_from_osrm');
  }
  if (!hasCustomFuelPrice) {
    missingInformation.push('live_fuel_pump_price_not_connected_using_configured_rate');
  }

  const breakdown: CostBreakdownLine[] = [
    {
      key: 'fuel',
      amount: estimatedFuelExpense,
      provenance: 'calculated',
      formulaNote: `(${input.distanceKm} km / ${mileageKmPerUnit} km/${fuelUnit}) × ₹${fuelPricePerUnit}`,
    },
    {
      key: 'driver_allowance',
      amount: driverAllowance,
      provenance: hasUserDriverAllowance ? 'user_provided' : 'estimated',
      formulaNote: hasUserDriverAllowance
        ? undefined
        : `${driverDays} day(s) × ₹${settings.defaultDriverAllowancePerDay}/day`,
    },
    {
      key: 'toll',
      amount: tollExpenses,
      provenance: hasTolls ? 'user_provided' : 'unavailable',
    },
    {
      key: 'loading_unloading',
      amount: loadingUnloadingExpenses,
      provenance: hasUserLoading ? 'user_provided' : 'estimated',
    },
    {
      key: 'other',
      amount: otherExpenses,
      provenance: hasUserOther ? 'user_provided' : 'estimated',
    },
  ];

  const suggestedPriceRange = computeHistoricalPriceRange(historicalComparableTotals);

  return {
    inputs: {
      distanceKm: input.distanceKm,
      vehicleType: input.vehicleType,
      vehicleCapacityKg: input.vehicleCapacityKg,
      cargoWeightKg: input.cargoWeightKg,
      fuelType: input.fuelType,
      mileageKmPerUnit,
      mileageProvenance,
      fuelPricePerUnit,
      fuelPriceProvenance,
      fuelPriceSource: hasCustomFuelPrice
        ? 'User / Provider Provided Rate'
        : settings.fuelPriceSource,
      fuelPriceUpdatedAt: hasCustomFuelPrice
        ? new Date().toISOString().slice(0, 10)
        : settings.fuelPriceUpdatedAt,
    },
    estimatedFuelConsumption,
    fuelUnit,
    estimatedFuelExpense,
    driverAllowance,
    tollExpenses,
    loadingUnloadingExpenses,
    otherExpenses,
    totalEstimatedCost,
    costPerKm,
    costPerKg,
    breakdown,
    missingInformation,
    suggestedPriceRange,
    assumptionsNote:
      'Decision-support cost estimate only. Does not replace or override binding provider quotations.',
    isBindingQuote: false,
  };
}
