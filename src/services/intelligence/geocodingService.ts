import type {
  GeocodeOutcome,
  GeocodedPoint,
  LocationPrecision,
  StructuredLocationInput,
} from '@/types';
import { isValidLatLon, isWithinIndiaBounds } from './geoUtils';

interface NominatimItem {
  lat: string;
  lon: string;
  display_name: string;
  address?: {
    village?: string;
    town?: string;
    city?: string;
    county?: string;
    state_district?: string;
    state?: string;
    postcode?: string;
  };
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const geocodeCache = new Map<string, GeocodeOutcome>();

function normalizeToken(value?: string): string {
  return (value ?? '').trim().toLowerCase();
}

function buildCandidatesQueries(
  input: StructuredLocationInput,
): Array<{ query: string; precision: LocationPrecision }> {
  const queries: Array<{ query: string; precision: LocationPrecision }> = [];
  const address = input.address?.trim();
  const villageTown = input.villageTown?.trim();
  const district = input.district?.trim();
  const state = input.state?.trim();
  const pinCode = input.pinCode?.trim();

  if (address && (villageTown || district || state)) {
    const parts = [address, villageTown, district, state, pinCode, 'India'].filter(Boolean);
    queries.push({ query: parts.join(', '), precision: 'street' });
  }

  if (villageTown) {
    const parts = [villageTown, district, state, pinCode, 'India'].filter(Boolean);
    queries.push({ query: parts.join(', '), precision: 'locality' });
  }

  if (pinCode && !villageTown && !address) {
    const parts = [pinCode, district, state, 'India'].filter(Boolean);
    queries.push({ query: parts.join(', '), precision: 'locality' });
  }

  if (district && state) {
    queries.push({ query: `${district}, ${state}, India`, precision: 'district' });
  } else if (state) {
    queries.push({ query: `${state}, India`, precision: 'state' });
  }

  return queries;
}

function matchesExpectedRegion(item: NominatimItem, input: StructuredLocationInput): boolean {
  const expectedState = normalizeToken(input.state);
  const expectedDistrict = normalizeToken(input.district);
  const display = item.display_name.toLowerCase();
  const addrState = normalizeToken(item.address?.state);
  const addrDistrict = normalizeToken(item.address?.state_district || item.address?.county);

  if (expectedState && addrState && !addrState.includes(expectedState) && !display.includes(expectedState)) {
    return false;
  }
  if (
    expectedDistrict &&
    addrDistrict &&
    !addrDistrict.includes(expectedDistrict) &&
    !display.includes(expectedDistrict)
  ) {
    return false;
  }
  return true;
}

function toGeocodedPoint(
  item: NominatimItem,
  precision: LocationPrecision,
  queryUsed: string,
): GeocodedPoint | null {
  const lat = Number(item.lat);
  const lon = Number(item.lon);
  if (!isValidLatLon(lat, lon) || !isWithinIndiaBounds(lat, lon)) {
    return null;
  }
  return {
    lat,
    lon,
    displayName: item.display_name,
    precision,
    provider: 'nominatim_osm',
    queryUsed,
  };
}

export async function geocodeLocation(
  input: StructuredLocationInput,
  fetchImpl: typeof fetch = fetch,
): Promise<GeocodeOutcome> {
  const queries = buildCandidatesQueries(input);
  if (queries.length === 0) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: 'Provide at least a village/town, PIN code, or district and state.',
    };
  }

  const cacheKey = JSON.stringify(queries);
  const cached = geocodeCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  try {
    for (const candidateQuery of queries) {
      const url = new URL(NOMINATIM_URL);
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('addressdetails', '1');
      url.searchParams.set('countrycodes', 'in');
      url.searchParams.set('limit', '5');
      url.searchParams.set('q', candidateQuery.query);

      const response = await fetchImpl(url.toString(), {
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        const failOutcome: GeocodeOutcome = {
          ok: false,
          code: 'SERVICE_ERROR',
          message: `Geocoding service returned HTTP ${response.status}.`,
        };
        return failOutcome;
      }

      const items = (await response.json()) as NominatimItem[];
      if (!Array.isArray(items) || items.length === 0) {
        continue;
      }

      const regionMatched = items.filter((item) => matchesExpectedRegion(item, input));
      const pool = regionMatched.length > 0 ? regionMatched : items;

      // Detect genuine ambiguity when district was not specified and top candidates span distinct states or districts.
      if (!input.district && pool.length > 1) {
        const distinctRegions = new Set(
          pool
            .map((i) => {
              const st = normalizeToken(i.address?.state);
              const dist = normalizeToken(i.address?.state_district || i.address?.county);
              return st || dist ? `${st}:${dist}` : '';
            })
            .filter(Boolean),
        );
        if (distinctRegions.size > 1) {
          const candidates = pool
            .map((i) => toGeocodedPoint(i, candidateQuery.precision, candidateQuery.query))
            .filter((p): p is GeocodedPoint => p !== null);
          const ambiguousOutcome: GeocodeOutcome = {
            ok: false,
            code: 'AMBIGUOUS',
            message:
              'Multiple locations match that name across different districts or states. Specify district and state.',
            candidates,
          };
          geocodeCache.set(cacheKey, ambiguousOutcome);
          return ambiguousOutcome;
        }
      }

      const firstValid = pool
        .map((i) => toGeocodedPoint(i, candidateQuery.precision, candidateQuery.query))
        .find((p): p is GeocodedPoint => p !== null);

      if (firstValid) {
        const okOutcome: GeocodeOutcome = { ok: true, point: firstValid };
        geocodeCache.set(cacheKey, okOutcome);
        return okOutcome;
      }
    }

    const notFound: GeocodeOutcome = {
      ok: false,
      code: 'NOT_FOUND',
      message:
        'Could not resolve this location to coordinates in India. Verify spelling, district, state, or PIN code.',
    };
    geocodeCache.set(cacheKey, notFound);
    return notFound;
  } catch (err) {
    return {
      ok: false,
      code: 'SERVICE_ERROR',
      message:
        err instanceof Error ? err.message : 'Network error while contacting geocoding service.',
    };
  }
}

export function clearGeocodeCache(): void {
  geocodeCache.clear();
}
