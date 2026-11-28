import type {
  GeocodedPoint,
  RouteCalculationResult,
  RouteOption,
  RouteStepInstruction,
  RuralRouteWarningCode,
} from '@/types';
import { isValidLatLon } from './geoUtils';

interface OsrmStep {
  distance: number;
  duration: number;
  name?: string;
  maneuver?: {
    type?: string;
    modifier?: string;
  };
}

interface OsrmLeg {
  summary?: string;
  steps?: OsrmStep[];
}

interface OsrmRoute {
  distance: number;
  duration: number;
  geometry?: {
    type: string;
    coordinates: [number, number][]; // [lon, lat]
  };
  legs?: OsrmLeg[];
}

interface OsrmResponse {
  code: string;
  message?: string;
  routes?: OsrmRoute[];
}

const OSRM_BASE_URL = 'https://router.project-osrm.org/route/v1/driving';

function formatManeuver(step: OsrmStep): string {
  const type = step.maneuver?.type ?? 'continue';
  const mod = step.maneuver?.modifier ? ` ${step.maneuver.modifier}` : '';
  const road = step.name?.trim() ? ` onto ${step.name.trim()}` : '';
  return `${type}${mod}${road}`.trim();
}

function mapOsrmRoute(
  osrmRoute: OsrmRoute,
  index: number,
  origin: GeocodedPoint,
  destination: GeocodedPoint,
): RouteOption {
  const coordinates = osrmRoute.geometry?.coordinates ?? [];
  const geometry: [number, number][] = coordinates.map(([lon, lat]) => [lat, lon]);

  const allSteps: RouteStepInstruction[] = [];
  let unnamedSteps = 0;

  for (const leg of osrmRoute.legs ?? []) {
    for (const step of leg.steps ?? []) {
      const roadName = step.name?.trim() ?? '';
      if (!roadName) {
        unnamedSteps += 1;
      }
      allSteps.push({
        instruction: formatManeuver(step),
        roadName: roadName || 'Unnamed local / rural road',
        distanceKm: Number((step.distance / 1000).toFixed(2)),
        durationMin: Math.max(1, Math.round(step.duration / 60)),
      });
    }
  }

  const ruralWarnings: RuralRouteWarningCode[] = [
    'TRUCK_RESTRICTIONS_UNVERIFIED',
    'NO_TOLL_DATA_FROM_OSRM',
  ];

  if (origin.precision !== 'street' || destination.precision !== 'street') {
    ruralWarnings.push('GEOCODING_LOCALITY_FALLBACK');
  }
  if (unnamedSteps > 0) {
    ruralWarnings.push('PARTIAL_ROAD_NAMES');
    if (allSteps.length > 0 && unnamedSteps / allSteps.length >= 0.3) {
      ruralWarnings.push('UNCLASSIFIED_RURAL_SEGMENTS');
    }
  }

  const roadSummary =
    osrmRoute.legs
      ?.map((l) => l.summary?.trim())
      .filter(Boolean)
      .join(' → ') || `${origin.displayName.split(',')[0]} → ${destination.displayName.split(',')[0]}`;

  return {
    id: `route-${index + 1}`,
    label: index === 0 ? 'Primary Route' : `Alternative ${index}`,
    isPrimary: index === 0,
    distanceKm: Number((osrmRoute.distance / 1000).toFixed(2)),
    durationMinutes: Math.max(1, Math.round(osrmRoute.duration / 60)),
    geometry,
    steps: allSteps,
    roadSummary,
    ruralWarnings,
  };
}

export async function calculateDrivingRoutes(
  origin: GeocodedPoint,
  destination: GeocodedPoint,
  options: { alternatives?: boolean; waypoints?: GeocodedPoint[] } = {},
  fetchImpl: typeof fetch = fetch,
): Promise<RouteCalculationResult> {
  const points = options.waypoints && options.waypoints.length >= 2
    ? options.waypoints
    : [origin, destination];

  for (const pt of points) {
    if (!isValidLatLon(pt.lat, pt.lon)) {
      return {
        ok: false,
        code: 'INVALID_COORDINATES',
        message: 'One or more coordinates are invalid before requesting route.',
        routingProvider: 'osrm_public_driving',
      };
    }
  }

  const coordPath = points.map((p) => `${p.lon},${p.lat}`).join(';');
  const url = new URL(`${OSRM_BASE_URL}/${coordPath}`);
  url.searchParams.set('alternatives', options.alternatives === false ? 'false' : 'true');
  url.searchParams.set('overview', 'full');
  url.searchParams.set('geometries', 'geojson');
  url.searchParams.set('steps', 'true');

  try {
    const response = await fetchImpl(url.toString(), {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      return {
        ok: false,
        code: response.status === 400 ? 'UNREACHABLE_ROUTE' : 'SERVICE_UNAVAILABLE',
        message: `OSRM routing service returned HTTP ${response.status}.`,
        routingProvider: 'osrm_public_driving',
      };
    }

    const data = (await response.json()) as OsrmResponse;
    if (data.code !== 'Ok' || !Array.isArray(data.routes) || data.routes.length === 0) {
      return {
        ok: false,
        code: 'UNREACHABLE_ROUTE',
        message:
          data.message ||
          'No drivable road route was found between these coordinates in OpenStreetMap data.',
        routingProvider: 'osrm_public_driving',
      };
    }

    const routes = data.routes.map((r, idx) => mapOsrmRoute(r, idx, origin, destination));
    const mergedWarnings = Array.from(new Set(routes.flatMap((r) => r.ruralWarnings)));

    return {
      ok: true,
      routingProvider: 'osrm_public_driving',
      origin,
      destination,
      routes,
      warnings: mergedWarnings,
      calculatedAtIso: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      code: 'SERVICE_UNAVAILABLE',
      message:
        err instanceof Error ? err.message : 'Unable to reach OSRM routing service.',
      routingProvider: 'osrm_public_driving',
    };
  }
}
