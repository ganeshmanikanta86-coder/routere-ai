export interface LocationQuery {
  address?: string;
  villageTown?: string;
  district?: string;
  state?: string;
  pinCode?: string;
}

export interface GeoPoint {
  lat: number;
  lon: number;
  displayName: string;
  precision: 'street' | 'locality' | 'district' | 'state';
}

export interface BackendRouteSummary {
  id: string;
  label: string;
  distanceKm: number;
  durationMinutes: number;
  roadSummary: string;
  warnings: string[];
}

export interface LogisticsSettingsData {
  fuelPricesPerUnit: Record<string, number>;
  defaultMileageByVehicle: Record<string, number>;
  defaultDriverAllowancePerDay: number;
  defaultLoadingUnloadingExpense: number;
  fuelPriceSource: string;
  fuelPriceUpdatedAt: string;
}

export const DEFAULT_BACKEND_SETTINGS: LogisticsSettingsData = {
  fuelPricesPerUnit: { diesel: 92, petrol: 104, cng: 82, electric: 10 },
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

export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Number((6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))).toFixed(2));
}

export async function geocodeIndiaLocation(input: LocationQuery): Promise<
  | { ok: true; point: GeoPoint }
  | { ok: false; code: string; message: string }
> {
  const candidates: Array<{ q: string; precision: GeoPoint['precision'] }> = [];
  if (input.address && (input.villageTown || input.district || input.state)) {
    candidates.push({
      q: [input.address, input.villageTown, input.district, input.state, input.pinCode, 'India']
        .filter(Boolean)
        .join(', '),
      precision: 'street',
    });
  }
  if (input.villageTown) {
    candidates.push({
      q: [input.villageTown, input.district, input.state, input.pinCode, 'India']
        .filter(Boolean)
        .join(', '),
      precision: 'locality',
    });
  }
  if (input.district && input.state) {
    candidates.push({
      q: `${input.district}, ${input.state}, India`,
      precision: 'district',
    });
  } else if (input.state) {
    candidates.push({ q: `${input.state}, India`, precision: 'state' });
  }

  if (candidates.length === 0) {
    return { ok: false, code: 'INVALID_INPUT', message: 'Location details are required.' };
  }

  for (const cand of candidates) {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('countrycodes', 'in');
    url.searchParams.set('limit', '3');
    url.searchParams.set('q', cand.q);

    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'RuralRouteAI/1.0 (https://ruralroute.web.app)',
      },
    });
    if (!res.ok) continue;
    const rows = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
    if (!Array.isArray(rows) || rows.length === 0) continue;

    const first = rows[0];
    const lat = Number(first.lat);
    const lon = Number(first.lon);
    if (Number.isFinite(lat) && Number.isFinite(lon) && lat >= 6 && lat <= 37.6 && lon >= 68 && lon <= 97.6) {
      return {
        ok: true,
        point: { lat, lon, displayName: first.display_name, precision: cand.precision },
      };
    }
  }

  return {
    ok: false,
    code: 'NOT_FOUND',
    message: 'Could not resolve location in India. Specify district and state.',
  };
}

export async function calculateOsrmRoutes(
  waypoints: GeoPoint[],
  alternatives = true,
): Promise<
  | { ok: true; routes: BackendRouteSummary[] }
  | { ok: false; code: string; message: string }
> {
  if (waypoints.length < 2) {
    return { ok: false, code: 'INVALID_COORDINATES', message: 'At least 2 waypoints required.' };
  }

  const coordStr = waypoints.map((w) => `${w.lon},${w.lat}`).join(';');
  const url = new URL(`https://router.project-osrm.org/route/v1/driving/${coordStr}`);
  url.searchParams.set('alternatives', alternatives ? 'true' : 'false');
  url.searchParams.set('overview', 'false');
  url.searchParams.set('steps', 'false');

  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    return { ok: false, code: 'SERVICE_UNAVAILABLE', message: `OSRM HTTP ${res.status}` };
  }

  const data = (await res.json()) as {
    code: string;
    message?: string;
    routes?: Array<{ distance: number; duration: number; legs?: Array<{ summary?: string }> }>;
  };

  if (data.code !== 'Ok' || !data.routes?.length) {
    return {
      ok: false,
      code: 'UNREACHABLE_ROUTE',
      message: data.message ?? 'No drivable route found between these coordinates.',
    };
  }

  const warnings: string[] = [
    'TRUCK_RESTRICTIONS_UNVERIFIED',
    'NO_TOLL_DATA_FROM_OSRM',
  ];
  if (waypoints.some((w) => w.precision !== 'street')) {
    warnings.push('GEOCODING_LOCALITY_FALLBACK');
  }

  return {
    ok: true,
    routes: data.routes.map((r, idx) => ({
      id: `route-${idx + 1}`,
      label: idx === 0 ? 'Primary Route' : `Alternative ${idx}`,
      distanceKm: Number((r.distance / 1000).toFixed(2)),
      durationMinutes: Math.max(1, Math.round(r.duration / 60)),
      roadSummary:
        r.legs?.map((l) => l.summary).filter(Boolean).join(' -> ') || 'OpenStreetMap corridor',
      warnings,
    })),
  };
}

export function estimateCostBackend(
  params: {
    distanceKm: number;
    vehicleType: string;
    cargoWeightKg: number;
    fuelType?: string;
    mileageKmPerUnit?: number;
    fuelPricePerUnit?: number;
    driverAllowance?: number;
    tollExpenses?: number | null;
    loadingUnloadingExpenses?: number;
    otherExpenses?: number;
  },
  settings: LogisticsSettingsData,
) {
  const fuelType = params.fuelType || 'diesel';
  const mileage =
    params.mileageKmPerUnit && params.mileageKmPerUnit > 0
      ? params.mileageKmPerUnit
      : (settings.defaultMileageByVehicle[params.vehicleType] ?? 8);
  const fuelPrice =
    params.fuelPricePerUnit && params.fuelPricePerUnit > 0
      ? params.fuelPricePerUnit
      : (settings.fuelPricesPerUnit[fuelType] ?? 92);

  const fuelConsumption = Number((params.distanceKm / mileage).toFixed(2));
  const fuelExpense = Math.round(fuelConsumption * fuelPrice);
  const days = Math.max(1, Math.ceil(params.distanceKm / 280));
  const driverAllowance =
    typeof params.driverAllowance === 'number' && params.driverAllowance >= 0
      ? Math.round(params.driverAllowance)
      : Math.round(days * settings.defaultDriverAllowancePerDay);
  const tollExpenses =
    typeof params.tollExpenses === 'number' && params.tollExpenses >= 0
      ? Math.round(params.tollExpenses)
      : null;
  const loadingExpenses =
    typeof params.loadingUnloadingExpenses === 'number' && params.loadingUnloadingExpenses >= 0
      ? Math.round(params.loadingUnloadingExpenses)
      : Math.round(settings.defaultLoadingUnloadingExpense);
  const otherExpenses =
    typeof params.otherExpenses === 'number' && params.otherExpenses >= 0
      ? Math.round(params.otherExpenses)
      : 0;

  const totalEstimatedCost =
    fuelExpense + driverAllowance + (tollExpenses ?? 0) + loadingExpenses + otherExpenses;

  return {
    distanceKm: params.distanceKm,
    cargoWeightKg: params.cargoWeightKg,
    fuelType,
    mileageKmPerUnit: mileage,
    fuelPricePerUnit: fuelPrice,
    fuelPriceSource: settings.fuelPriceSource,
    fuelPriceUpdatedAt: settings.fuelPriceUpdatedAt,
    estimatedFuelConsumption: fuelConsumption,
    estimatedFuelExpense: fuelExpense,
    driverAllowance,
    tollExpenses,
    loadingUnloadingExpenses: loadingExpenses,
    otherExpenses,
    totalEstimatedCost,
    costPerKm: Number((totalEstimatedCost / params.distanceKm).toFixed(2)),
    costPerKg: Number((totalEstimatedCost / Math.max(1, params.cargoWeightKg)).toFixed(2)),
    isBindingQuote: false,
    note: 'Decision-support estimate only; toll fees are excluded unless explicitly provided.',
  };
}
