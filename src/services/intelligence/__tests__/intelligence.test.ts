import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_LOGISTICS_SETTINGS } from '@/configuration/logisticsDefaults';
import type { GeocodedPoint, Shipment, Vehicle } from '@/types';
import {
  areHandlingRequirementsCompatible,
  calculateDrivingRoutes,
  clearGeocodeCache,
  computeHistoricalPriceRange,
  doTimeWindowsOverlap,
  estimateTransportCost,
  findConsolidationCandidates,
  findReturnLoadOpportunities,
  geocodeLocation,
  isValidLatLon,
  isWithinIndiaBounds,
} from '../index';

function makePoint(lat: number, lon: number, label: string): GeocodedPoint {
  return {
    lat,
    lon,
    displayName: label,
    precision: 'locality',
    provider: 'nominatim_osm',
    queryUsed: label,
  };
}

function makeShipment(overrides: Partial<Shipment> = {}): Shipment {
  return {
    id: 'ship-1',
    shipmentCode: 'RR-AP01-101',
    businessOwnerUid: 'biz-1',
    title: '500 kg Sonamasuri Rice',
    cargoDescription: 'Dry gunny bags of milled rice',
    cargoCategory: 'grains_pulses',
    loadType: 'partial_load',
    pickupVillageTown: 'Srikakulam',
    pickupDistrict: 'Srikakulam',
    pickupState: 'Andhra Pradesh',
    destinationVillageTown: 'Visakhapatnam',
    destinationDistrict: 'Visakhapatnam',
    destinationState: 'Andhra Pradesh',
    weightKg: 500,
    dimensionsCm: { length: 80, width: 60, height: 60 },
    packageCount: 10,
    requiredVehicleType: 'lcv',
    pickupDate: '2026-12-01',
    deliveryDeadline: '2026-12-03',
    specialHandling: 'Keep dry under tarpaulin',
    status: 'open',
    acceptedQuotationId: null,
    activeBookingId: null,
    createdAt: null,
    updatedAt: null,
    ...overrides,
  };
}

function makeVehicle(overrides: Partial<Vehicle> = {}): Vehicle {
  return {
    id: 'veh-1',
    providerUid: 'prov-1',
    registrationNumber: 'AP30AB1234',
    vehicleType: 'lcv',
    maxLoadCapacityKg: 2500,
    dimensionsCm: { length: 300, width: 170, height: 170 },
    fuelType: 'diesel',
    serviceArea: 'Srikakulam, Vizianagaram, Visakhapatnam',
    availabilityStatus: 'available',
    isActive: true,
    createdAt: null,
    updatedAt: null,
    ...overrides,
  };
}

const SRIKAKULAM = makePoint(18.2949, 83.8938, 'Srikakulam, Andhra Pradesh, India');
const PALAKONDA = makePoint(18.5994, 83.7517, 'Palakonda, Srikakulam, Andhra Pradesh, India');
const VIZAG = makePoint(17.6868, 83.2185, 'Visakhapatnam, Andhra Pradesh, India');
const ANAKAPALLE = makePoint(17.6913, 83.0039, 'Anakapalle, Visakhapatnam, Andhra Pradesh, India');

describe('Geo validation & Nominatim geocoding', () => {
  afterEach(() => {
    clearGeocodeCache();
  });

  it('validates India latitude/longitude boundaries accurately', () => {
    expect(isValidLatLon(18.2949, 83.8938)).toBe(true);
    expect(isWithinIndiaBounds(18.2949, 83.8938)).toBe(true);
    expect(isWithinIndiaBounds(51.5074, -0.1278)).toBe(false); // London
    expect(isValidLatLon(95, 83)).toBe(false);
    expect(isValidLatLon(Number.NaN, 83)).toBe(false);
  });

  it('handles ambiguous or unrecognized locations cleanly without silent substitution', async () => {
    const ambiguousMockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify([
          {
            lat: '18.3000',
            lon: '83.9000',
            display_name: 'Rampur A, Srikakulam, Andhra Pradesh, India',
            address: { village: 'Rampur', state_district: 'Srikakulam', state: 'Andhra Pradesh' },
          },
          {
            lat: '17.1000',
            lon: '82.1000',
            display_name: 'Rampur B, Kakinada, Andhra Pradesh, India',
            address: { village: 'Rampur', state_district: 'Kakinada', state: 'Andhra Pradesh' },
          },
        ]),
        { status: 200 },
      );

    const ambRes = await geocodeLocation(
      { villageTown: 'Rampur', state: 'Andhra Pradesh' },
      ambiguousMockFetch,
    );
    expect(ambRes.ok).toBe(false);
    if (!ambRes.ok) {
      expect(ambRes.code).toBe('AMBIGUOUS');
      expect(ambRes.candidates?.length).toBe(2);
    }

    const notFoundFetch: typeof fetch = async () =>
      new Response(JSON.stringify([]), { status: 200 });
    const missingRes = await geocodeLocation(
      { villageTown: 'NonexistentMandiXYZ', district: 'Nowhere', state: 'Andhra Pradesh' },
      notFoundFetch,
    );
    expect(missingRes.ok).toBe(false);
    if (!missingRes.ok) {
      expect(missingRes.code).toBe('NOT_FOUND');
    }
  });
});

describe('OSRM smart route calculation & rural warnings', () => {
  it('calculates real route options, geometry, steps, and rural warnings for Srikakulam -> Visakhapatnam', async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          code: 'Ok',
          routes: [
            {
              distance: 108500,
              duration: 7500,
              geometry: {
                type: 'LineString',
                coordinates: [
                  [83.8938, 18.2949],
                  [83.41, 18.11],
                  [83.2185, 17.6868],
                ],
              },
              legs: [
                {
                  summary: 'NH16',
                  steps: [
                    { distance: 2500, duration: 300, name: '', maneuver: { type: 'depart' } },
                    { distance: 106000, duration: 7200, name: 'NH 16', maneuver: { type: 'turn', modifier: 'left' } },
                  ],
                },
              ],
            },
            {
              distance: 121000,
              duration: 8400,
              geometry: {
                type: 'LineString',
                coordinates: [
                  [83.8938, 18.2949],
                  [83.4057, 18.1067],
                  [83.2185, 17.6868],
                ],
              },
              legs: [{ summary: 'SH 38 via Vizianagaram', steps: [] }],
            },
          ],
        }),
        { status: 200 },
      );

    const res = await calculateDrivingRoutes(SRIKAKULAM, VIZAG, { alternatives: true }, mockFetch);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.routes).toHaveLength(2);
      expect(res.routes[0]!.distanceKm).toBe(108.5);
      expect(res.routes[0]!.durationMinutes).toBe(125);
      expect(res.routes[0]!.geometry[0]).toEqual([18.2949, 83.8938]); // converted to [lat, lon]
      expect(res.routes[0]!.steps).toHaveLength(2);
      expect(res.routes[0]!.ruralWarnings).toContain('UNCLASSIFIED_RURAL_SEGMENTS');
      expect(res.routes[1]!.label).toBe('Alternative 1');
    }
  });

  it('refuses unavailable routes cleanly and never fabricates alternative routes', async () => {
    const singleRouteFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          code: 'Ok',
          routes: [
            {
              distance: 108500,
              duration: 7500,
              geometry: { type: 'LineString', coordinates: [[83.8938, 18.2949], [83.2185, 17.6868]] },
              legs: [{ summary: 'NH16', steps: [] }],
            },
          ],
        }),
        { status: 200 },
      );

    const singleRes = await calculateDrivingRoutes(SRIKAKULAM, VIZAG, { alternatives: true }, singleRouteFetch);
    expect(singleRes.ok).toBe(true);
    if (singleRes.ok) {
      expect(singleRes.routes).toHaveLength(1);
    }

    const noRouteFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ code: 'NoRoute', message: 'Impossible route' }), { status: 200 });
    const failRes = await calculateDrivingRoutes(SRIKAKULAM, VIZAG, {}, noRouteFetch);
    expect(failRes.ok).toBe(false);
    if (!failRes.ok) {
      expect(failRes.code).toBe('UNREACHABLE_ROUTE');
    }

    const badCoordRes = await calculateDrivingRoutes(
      makePoint(200, 300, 'Bad'),
      VIZAG,
      {},
      singleRouteFetch,
    );
    expect(badCoordRes.ok).toBe(false);
  });
});

describe('Transparent cost estimation', () => {
  it('computes exact transparent formula for 500 kg rice shipment with provenance and missing toll notice', () => {
    const estimate = estimateTransportCost(
      {
        distanceKm: 110,
        vehicleType: 'lcv',
        vehicleCapacityKg: 2500,
        cargoWeightKg: 500,
        fuelType: 'diesel',
      },
      DEFAULT_LOGISTICS_SETTINGS,
      [3500, 4100], // fewer than 3 samples -> must not fabricate range
    );

    // LCV default mileage = 11 km/L -> 110 / 11 = 10L * ₹92 = ₹920
    expect(estimate.estimatedFuelConsumption).toBe(10);
    expect(estimate.estimatedFuelExpense).toBe(920);
    // 110 km <= 280 -> 1 driver day * 850 = 850
    expect(estimate.driverAllowance).toBe(850);
    expect(estimate.tollExpenses).toBeNull();
    expect(estimate.loadingUnloadingExpenses).toBe(DEFAULT_LOGISTICS_SETTINGS.defaultLoadingUnloadingExpense);
    expect(estimate.totalEstimatedCost).toBe(920 + 850 + 600);
    expect(estimate.costPerKm).toBe(Number(((920 + 850 + 600) / 110).toFixed(2)));
    expect(estimate.costPerKg).toBe(Number(((920 + 850 + 600) / 500).toFixed(2)));
    expect(estimate.suggestedPriceRange).toBeNull();
    expect(estimate.missingInformation).toContain('toll_fees_not_available_from_osrm');
    expect(estimate.breakdown.find((b) => b.key === 'toll')?.provenance).toBe('unavailable');
  });

  it('computes historical price range only when 3+ genuine samples exist and reflects user overrides', () => {
    expect(computeHistoricalPriceRange([3000, 3500])).toBeNull();
    const range = computeHistoricalPriceRange([3200, 3500, 4100, 3800]);
    expect(range).toEqual({
      minTotal: 3200,
      maxTotal: 4100,
      medianTotal: 3650,
      sampleCount: 4,
    });

    const overrideEst = estimateTransportCost(
      {
        distanceKm: 110,
        vehicleType: 'lcv',
        vehicleCapacityKg: 2500,
        cargoWeightKg: 500,
        fuelType: 'diesel',
        mileageKmPerUnit: 10,
        fuelPricePerUnit: 95,
        tollExpenses: 180,
      },
      DEFAULT_LOGISTICS_SETTINGS,
    );
    expect(overrideEst.estimatedFuelExpense).toBe(Math.round((110 / 10) * 95));
    expect(overrideEst.tollExpenses).toBe(180);
    expect(overrideEst.breakdown.find((b) => b.key === 'toll')?.provenance).toBe('user_provided');
    expect(overrideEst.missingInformation).not.toContain('toll_fees_not_available_from_osrm');
  });
});

describe('Smart load consolidation engine', () => {
  it('matches compatible shipments and rejects excess capacity, non-overlapping windows, and incompatible handling', async () => {
    const primaryShipment = makeShipment({ id: 'ship-primary', weightKg: 900 });
    const compatibleShipment = makeShipment({
      id: 'ship-compatible',
      shipmentCode: 'RR-AP01-102',
      title: '600 kg Cashew Bags',
      weightKg: 600,
      dimensionsCm: { length: 70, width: 50, height: 50 },
      packageCount: 8,
    });
    const overweightShipment = makeShipment({
      id: 'ship-overweight',
      weightKg: 1900, // 900 + 1900 = 2800 > 2500 vehicle capacity
    });
    const nonOverlappingShipment = makeShipment({
      id: 'ship-late',
      pickupDate: '2026-12-10',
      deliveryDeadline: '2026-12-12',
    });
    const chemicalShipment = makeShipment({
      id: 'ship-chemical',
      cargoCategory: 'agri_inputs',
      specialHandling: 'Liquid pesticide drums',
      weightKg: 400,
    });
    const dairyColdShipment = makeShipment({
      id: 'ship-dairy',
      cargoCategory: 'dairy_perishables',
      requiredVehicleType: 'refrigerated',
      weightKg: 300,
    });

    expect(areHandlingRequirementsCompatible(primaryShipment, chemicalShipment)).toBe(false);
    expect(areHandlingRequirementsCompatible(primaryShipment, dairyColdShipment)).toBe(false);
    expect(doTimeWindowsOverlap(primaryShipment, nonOverlappingShipment)).toBe(false);

    const routeFetch: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      // Multi-stop waypoint URL has 4 pairs (3 semicolons)
      const isCombined = (url.match(/;/g) ?? []).length >= 3;
      const distanceMeters = isCombined ? 155000 : 108000;
      const durationSec = isCombined ? 10200 : 7200;
      return new Response(
        JSON.stringify({
          code: 'Ok',
          routes: [
            {
              distance: distanceMeters,
              duration: durationSec,
              geometry: {
                type: 'LineString',
                coordinates: [
                  [83.8938, 18.2949],
                  [83.2185, 17.6868],
                ],
              },
              legs: [{ summary: 'NH16 Corridor', steps: [] }],
            },
          ],
        }),
        { status: 200 },
      );
    };

    const results = await findConsolidationCandidates(
      { shipment: primaryShipment, pickupPoint: SRIKAKULAM, destinationPoint: VIZAG },
      [
        { shipment: compatibleShipment, pickupPoint: PALAKONDA, destinationPoint: ANAKAPALLE },
        { shipment: overweightShipment, pickupPoint: PALAKONDA, destinationPoint: ANAKAPALLE },
        { shipment: nonOverlappingShipment, pickupPoint: PALAKONDA, destinationPoint: ANAKAPALLE },
        { shipment: chemicalShipment, pickupPoint: PALAKONDA, destinationPoint: ANAKAPALLE },
      ],
      makeVehicle({ maxLoadCapacityKg: 2500 }),
      DEFAULT_LOGISTICS_SETTINGS,
      {},
      routeFetch,
    );

    expect(results).toHaveLength(1);
    expect(results[0]!.shipmentIds).toEqual(['ship-primary', 'ship-compatible']);
    expect(results[0]!.totalWeightKg).toBe(1500);
    expect(results[0]!.capacityUtilizationPct).toBe(60);
    expect(results[0]!.individualDistanceSumKm - results[0]!.consolidatedDistanceKm).toBe(61);
    expect(results[0]!.potentialSavings).toBeGreaterThan(0);
    expect(results[0]!.requiresExplicitApproval).toBe(true);
  });
});

describe('Empty return trip optimization', () => {
  it('discovers compatible Visakhapatnam -> Srikakulam return cargo and computes detour + marginal cost', async () => {
    const returnCargo = makeShipment({
      id: 'ship-ret-1',
      shipmentCode: 'RR-AP02-205',
      title: '1000 kg Packaged Pulses',
      pickupVillageTown: 'Anakapalle',
      pickupDistrict: 'Visakhapatnam',
      destinationVillageTown: 'Srikakulam',
      destinationDistrict: 'Srikakulam',
      weightKg: 1000,
      deliveryDeadline: '2026-12-05',
    });

    const routeFetch: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      const isWithCargo = (url.match(/;/g) ?? []).length >= 3;
      return new Response(
        JSON.stringify({
          code: 'Ok',
          routes: [
            {
              distance: isWithCargo ? 132000 : 108000,
              duration: isWithCargo ? 9000 : 7200,
              geometry: {
                type: 'LineString',
                coordinates: [
                  [83.2185, 17.6868],
                  [83.8938, 18.2949],
                ],
              },
              legs: [{ summary: 'NH16 Return', steps: [] }],
            },
          ],
        }),
        { status: 200 },
      );
    };

    const matches = await findReturnLoadOpportunities(
      {
        outboundOrigin: SRIKAKULAM,
        outboundDestination: VIZAG,
        vehicle: makeVehicle({ maxLoadCapacityKg: 2500 }),
        availableReturnCapacityKg: 1500,
        returnReadyDate: '2026-12-02',
        confirmedAvailable: true,
      },
      [
        {
          shipment: returnCargo,
          pickupPoint: ANAKAPALLE,
          destinationPoint: SRIKAKULAM,
        },
      ],
      DEFAULT_LOGISTICS_SETTINGS,
      routeFetch,
    );

    expect(matches).toHaveLength(1);
    expect(matches[0]!.shipmentId).toBe('ship-ret-1');
    expect(matches[0]!.directReturnKm).toBe(108);
    expect(matches[0]!.returnWithCargoKm).toBe(132);
    expect(matches[0]!.additionalDistanceKm).toBe(24);
    expect(matches[0]!.additionalOperatingCost).toBeGreaterThan(0);
    expect(matches[0]!.estimatedNetEmptyTripOffset).toBeNull();

    // Unconfirmed vehicle availability must return empty list
    const unconfirmed = await findReturnLoadOpportunities(
      {
        outboundOrigin: SRIKAKULAM,
        outboundDestination: VIZAG,
        vehicle: makeVehicle(),
        availableReturnCapacityKg: 1500,
        returnReadyDate: '2026-12-02',
        confirmedAvailable: false,
      },
      [{ shipment: returnCargo, pickupPoint: ANAKAPALLE, destinationPoint: SRIKAKULAM }],
      DEFAULT_LOGISTICS_SETTINGS,
      routeFetch,
    );
    expect(unconfirmed).toEqual([]);
  });
});
