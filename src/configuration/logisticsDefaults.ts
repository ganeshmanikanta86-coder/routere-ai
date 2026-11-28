import type { FuelType, LogisticsCostSettings, VehicleType } from '@/types';

/**
 * Default baseline operational assumptions used ONLY when an Admin has not
 * yet saved custom rates in Firestore `logisticsSettings/default` or when
 * a provider does not override with their own actual figures.
 *
 * These values are explicitly marked as configurable baselines, NOT live pump prices.
 */
export const DEFAULT_LOGISTICS_SETTINGS: LogisticsCostSettings = {
  id: 'default',
  fuelPricesPerUnit: {
    diesel: 92,
    petrol: 104,
    cng: 82,
    electric: 10,
  },
  defaultMileageByVehicle: {
    mini_pickup: 14,
    lcv: 11,
    icv: 7.5,
    closed_body: 5.5,
    open_truck: 4.5,
    refrigerated: 6.5,
  },
  defaultDriverAllowancePerDay: 850,
  defaultLoadingUnloadingExpense: 600,
  fuelPriceSource: 'Configurable Baseline (Admin Configurable in Firestore)',
  fuelPriceUpdatedAt: '2026-11-27',
};

export function getFuelUnitLabel(fuelType: FuelType): 'litres' | 'kg' | 'kWh' {
  if (fuelType === 'cng') return 'kg';
  if (fuelType === 'electric') return 'kWh';
  return 'litres';
}

export function estimateDriverDays(distanceKm: number): number {
  if (distanceKm <= 0) return 1;
  // Rural & state highway commercial average ~280 km/day including loading/unloading windows
  return Math.max(1, Math.ceil(distanceKm / 280));
}

export function getDefaultMileage(
  vehicleType: VehicleType,
  settings: LogisticsCostSettings = DEFAULT_LOGISTICS_SETTINGS,
): number {
  return settings.defaultMileageByVehicle[vehicleType] ?? 8;
}
