import { isEligibleForQuotations } from '@/constants/marketplace';
import type {
  ConsolidationCandidate,
  GeocodedPoint,
  LogisticsCostSettings,
  Shipment,
  Vehicle,
} from '@/types';
import { estimateTransportCost } from './costEstimationEngine';
import {
  angularDifferenceDeg,
  bearingDegrees,
  haversineDistanceKm,
} from './geoUtils';
import { calculateDrivingRoutes } from './routingService';

export interface GeocodedShipment {
  shipment: Shipment;
  pickupPoint: GeocodedPoint;
  destinationPoint: GeocodedPoint;
}

const INCOMPATIBLE_HANDLING_TOKENS = ['chemical', 'fertiliser', 'fertilizer', 'pesticide', 'hazardous'];
const FOOD_CATEGORIES = new Set([
  'agricultural_produce',
  'grains_pulses',
  'dairy_perishables',
  'packaged_food',
]);

export function areHandlingRequirementsCompatible(a: Shipment, b: Shipment): boolean {
  const aIsFood = FOOD_CATEGORIES.has(a.cargoCategory);
  const bIsFood = FOOD_CATEGORIES.has(b.cargoCategory);

  const aHandling = `${a.specialHandling} ${a.cargoDescription}`.toLowerCase();
  const bHandling = `${b.specialHandling} ${b.cargoDescription}`.toLowerCase();

  const aHasHazard =
    a.cargoCategory === 'agri_inputs' ||
    INCOMPATIBLE_HANDLING_TOKENS.some((t) => aHandling.includes(t));
  const bHasHazard =
    b.cargoCategory === 'agri_inputs' ||
    INCOMPATIBLE_HANDLING_TOKENS.some((t) => bHandling.includes(t));

  if ((aIsFood && bHasHazard) || (bIsFood && aHasHazard)) {
    return false;
  }

  // Refrigerated/cold-chain requirement must match across consolidated loads
  const aCold =
    a.cargoCategory === 'dairy_perishables' ||
    a.requiredVehicleType === 'refrigerated' ||
    aHandling.includes('cold') ||
    aHandling.includes('refrigerat');
  const bCold =
    b.cargoCategory === 'dairy_perishables' ||
    b.requiredVehicleType === 'refrigerated' ||
    bHandling.includes('cold') ||
    bHandling.includes('refrigerat');

  if (aCold !== bCold) {
    return false;
  }

  return true;
}

export function doTimeWindowsOverlap(a: Shipment, b: Shipment): boolean {
  if (!a.pickupDate || !a.deliveryDeadline || !b.pickupDate || !b.deliveryDeadline) {
    return false;
  }
  const latestPickup = a.pickupDate > b.pickupDate ? a.pickupDate : b.pickupDate;
  const earliestDeadline =
    a.deliveryDeadline < b.deliveryDeadline ? a.deliveryDeadline : b.deliveryDeadline;
  return latestPickup <= earliestDeadline;
}

export function checkVolumeCompatibility(
  shipments: readonly Shipment[],
  vehicle: Vehicle,
): boolean {
  const vehicleVolumeCm3 =
    vehicle.dimensionsCm.length * vehicle.dimensionsCm.width * vehicle.dimensionsCm.height;
  if (vehicleVolumeCm3 <= 0) return true;

  let combinedCargoVolumeCm3 = 0;
  for (const s of shipments) {
    const pkgVol = s.dimensionsCm.length * s.dimensionsCm.width * s.dimensionsCm.height;
    if (pkgVol > 0 && s.packageCount > 0) {
      combinedCargoVolumeCm3 += pkgVol * s.packageCount;
    }
  }

  if (combinedCargoVolumeCm3 === 0) return true;
  // Require combined package volume <= 90% usable deck volume to account for pallet stacking clearances
  return combinedCargoVolumeCm3 <= vehicleVolumeCm3 * 0.9;
}

export function checkVehicleCompatibilityForPair(
  a: Shipment,
  b: Shipment,
  vehicle: Vehicle,
): boolean {
  if (!vehicle.isActive) return false;
  if (a.weightKg + b.weightKg > vehicle.maxLoadCapacityKg) return false;

  if (
    (a.requiredVehicleType === 'refrigerated' || b.requiredVehicleType === 'refrigerated') &&
    vehicle.vehicleType !== 'refrigerated'
  ) {
    return false;
  }

  return checkVolumeCompatibility([a, b], vehicle);
}

export async function findConsolidationCandidates(
  primary: GeocodedShipment,
  pool: readonly GeocodedShipment[],
  vehicle: Vehicle,
  settings: LogisticsCostSettings,
  options: { maxPickupProximityKm?: number; maxDestinationProximityKm?: number } = {},
  fetchImpl: typeof fetch = fetch,
): Promise<ConsolidationCandidate[]> {
  if (!isEligibleForQuotations(primary.shipment.status) || !vehicle.isActive) {
    return [];
  }

  const maxPickupKm = options.maxPickupProximityKm ?? 65;
  const maxDestKm = options.maxDestinationProximityKm ?? 75;

  const baseRouteRes = await calculateDrivingRoutes(
    primary.pickupPoint,
    primary.destinationPoint,
    { alternatives: false },
    fetchImpl,
  );
  if (!baseRouteRes.ok || baseRouteRes.routes.length === 0) {
    return [];
  }
  const baseRouteKm = baseRouteRes.routes[0]!.distanceKm;

  const candidates: ConsolidationCandidate[] = [];

  for (const other of pool) {
    if (other.shipment.id === primary.shipment.id) continue;
    if (!isEligibleForQuotations(other.shipment.status)) continue;
    if (!areHandlingRequirementsCompatible(primary.shipment, other.shipment)) continue;
    if (!doTimeWindowsOverlap(primary.shipment, other.shipment)) continue;
    if (!checkVehicleCompatibilityForPair(primary.shipment, other.shipment, vehicle)) continue;

    const pickupProximityKm = haversineDistanceKm(primary.pickupPoint, other.pickupPoint);
    const destinationProximityKm = haversineDistanceKm(
      primary.destinationPoint,
      other.destinationPoint,
    );

    const bearingA = bearingDegrees(primary.pickupPoint, primary.destinationPoint);
    const bearingB = bearingDegrees(other.pickupPoint, other.destinationPoint);
    const corridorAngleDiff = angularDifferenceDeg(bearingA, bearingB);

    // Must share proximity + directional corridor alignment (never blindly match by district name)
    if (pickupProximityKm > maxPickupKm || destinationProximityKm > maxDestKm) continue;
    if (corridorAngleDiff > 55) continue;

    const otherRouteRes = await calculateDrivingRoutes(
      other.pickupPoint,
      other.destinationPoint,
      { alternatives: false },
      fetchImpl,
    );
    if (!otherRouteRes.ok || otherRouteRes.routes.length === 0) continue;
    const otherRouteKm = otherRouteRes.routes[0]!.distanceKm;

    // Evaluate combined multi-stop route (P1 -> P2 -> D1 -> D2 vs P1 -> P2 -> D2 -> D1)
    const option1 = await calculateDrivingRoutes(
      primary.pickupPoint,
      other.destinationPoint,
      {
        alternatives: false,
        waypoints: [
          primary.pickupPoint,
          other.pickupPoint,
          primary.destinationPoint,
          other.destinationPoint,
        ],
      },
      fetchImpl,
    );
    const option2 = await calculateDrivingRoutes(
      primary.pickupPoint,
      primary.destinationPoint,
      {
        alternatives: false,
        waypoints: [
          primary.pickupPoint,
          other.pickupPoint,
          other.destinationPoint,
          primary.destinationPoint,
        ],
      },
      fetchImpl,
    );

    const route1 = option1.ok ? option1.routes[0] : undefined;
    const route2 = option2.ok ? option2.routes[0] : undefined;
    const bestCombined =
      route1 && route2
        ? route1.distanceKm <= route2.distanceKm
          ? { route: route1, dFirst: true }
          : { route: route2, dFirst: false }
        : route1
          ? { route: route1, dFirst: true }
          : route2
            ? { route: route2, dFirst: false }
            : null;

    if (!bestCombined) continue;

    const consolidatedDistanceKm = bestCombined.route.distanceKm;
    const individualDistanceSumKm = Number((baseRouteKm + otherRouteKm).toFixed(2));
    const additionalDistanceKm = Number(
      Math.max(0, consolidatedDistanceKm - baseRouteKm).toFixed(2),
    );

    const totalWeightKg = primary.shipment.weightKg + other.shipment.weightKg;
    const capacityUtilizationPct = Number(
      ((totalWeightKg / vehicle.maxLoadCapacityKg) * 100).toFixed(1),
    );

    // Comparable cost calculations using identical vehicle & cost settings
    const costA = estimateTransportCost(
      {
        distanceKm: baseRouteKm,
        vehicleType: vehicle.vehicleType,
        vehicleCapacityKg: vehicle.maxLoadCapacityKg,
        cargoWeightKg: primary.shipment.weightKg,
        fuelType: vehicle.fuelType,
      },
      settings,
    );
    const costB = estimateTransportCost(
      {
        distanceKm: otherRouteKm,
        vehicleType: vehicle.vehicleType,
        vehicleCapacityKg: vehicle.maxLoadCapacityKg,
        cargoWeightKg: other.shipment.weightKg,
        fuelType: vehicle.fuelType,
      },
      settings,
    );
    const combinedCost = estimateTransportCost(
      {
        distanceKm: consolidatedDistanceKm,
        vehicleType: vehicle.vehicleType,
        vehicleCapacityKg: vehicle.maxLoadCapacityKg,
        cargoWeightKg: totalWeightKg,
        fuelType: vehicle.fuelType,
      },
      settings,
    );

    const individualCostSum = costA.totalEstimatedCost + costB.totalEstimatedCost;
    const consolidatedSharedCost = combinedCost.totalEstimatedCost;
    const savings = individualCostSum - consolidatedSharedCost;
    const potentialSavings = savings > 0 ? savings : 0;
    const potentialSavingsPct =
      potentialSavings > 0 && individualCostSum > 0
        ? Number(((potentialSavings / individualCostSum) * 100).toFixed(1))
        : 0;

    // Pro-rata cost split by cargo weight
    const weightShareA = primary.shipment.weightKg / totalWeightKg;
    const shareCostA = Math.round(consolidatedSharedCost * weightShareA);
    const shareCostB = consolidatedSharedCost - shareCostA;

    const pickupScore = Math.max(0, 30 * (1 - pickupProximityKm / maxPickupKm));
    const destScore = Math.max(0, 25 * (1 - destinationProximityKm / maxDestKm));
    const timeScore = 15; // Verified overlap
    const capScore = Math.min(15, (capacityUtilizationPct / 100) * 15);
    const detourScore =
      individualDistanceSumKm > 0
        ? Math.max(0, 15 * (1 - consolidatedDistanceKm / individualDistanceSumKm))
        : 0;
    const compatibilityScore = Math.min(
      100,
      Math.round(pickupScore + destScore + timeScore + capScore + detourScore),
    );

    const routeOrderLabels = bestCombined.dFirst
      ? [
          `${primary.shipment.pickupVillageTown} (Pickup ${primary.shipment.shipmentCode})`,
          `${other.shipment.pickupVillageTown} (Pickup ${other.shipment.shipmentCode})`,
          `${primary.shipment.destinationVillageTown} (Drop ${primary.shipment.shipmentCode})`,
          `${other.shipment.destinationVillageTown} (Drop ${other.shipment.shipmentCode})`,
        ]
      : [
          `${primary.shipment.pickupVillageTown} (Pickup ${primary.shipment.shipmentCode})`,
          `${other.shipment.pickupVillageTown} (Pickup ${other.shipment.shipmentCode})`,
          `${other.shipment.destinationVillageTown} (Drop ${other.shipment.shipmentCode})`,
          `${primary.shipment.destinationVillageTown} (Drop ${primary.shipment.shipmentCode})`,
        ];

    candidates.push({
      id: `consol-${primary.shipment.id}-${other.shipment.id}`,
      shipmentIds: [primary.shipment.id, other.shipment.id],
      shipmentCodes: [primary.shipment.shipmentCode, other.shipment.shipmentCode],
      pickupLocations: [
        `${primary.shipment.pickupVillageTown}, ${primary.shipment.pickupDistrict}`,
        `${other.shipment.pickupVillageTown}, ${other.shipment.pickupDistrict}`,
      ],
      destinationLocations: [
        `${primary.shipment.destinationVillageTown}, ${primary.shipment.destinationDistrict}`,
        `${other.shipment.destinationVillageTown}, ${other.shipment.destinationDistrict}`,
      ],
      totalWeightKg,
      vehicleCapacityKg: vehicle.maxLoadCapacityKg,
      capacityUtilizationPct,
      compatibilityScore,
      pickupProximityKm,
      destinationProximityKm,
      individualDistanceSumKm,
      consolidatedDistanceKm,
      additionalDistanceKm,
      individualCostSum,
      consolidatedSharedCost,
      estimatedCostPerShipment: [shareCostA, shareCostB],
      potentialSavings,
      potentialSavingsPct,
      matchingReasons: [
        `Pickup points are ${pickupProximityKm} km apart along an aligned ${Math.round(corridorAngleDiff)}° corridor`,
        `Destinations are ${destinationProximityKm} km apart`,
        `Pickup & delivery dates overlap; combined weight ${totalWeightKg} kg fits ${vehicle.maxLoadCapacityKg} kg capacity (${capacityUtilizationPct}%)`,
      ],
      routeOrderLabels,
      combinedRouteGeometry: bestCombined.route.geometry,
      requiresExplicitApproval: true,
    });
  }

  return candidates.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
}
