import { isEligibleForQuotations } from '@/constants/marketplace';
import type {
  GeocodedPoint,
  LogisticsCostSettings,
  ReturnLoadOpportunity,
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

export interface OutboundRouteContext {
  outboundOrigin: GeocodedPoint;
  outboundDestination: GeocodedPoint;
  vehicle: Vehicle;
  availableReturnCapacityKg: number;
  returnReadyDate: string; // YYYY-MM-DD
  confirmedAvailable: boolean;
  maxPickupDetourKm?: number;
}

export interface GeocodedMarketplaceShipment {
  shipment: Shipment;
  pickupPoint: GeocodedPoint;
  destinationPoint: GeocodedPoint;
}

export async function findReturnLoadOpportunities(
  context: OutboundRouteContext,
  shipments: readonly GeocodedMarketplaceShipment[],
  settings: LogisticsCostSettings,
  fetchImpl: typeof fetch = fetch,
): Promise<ReturnLoadOpportunity[]> {
  if (!context.confirmedAvailable || !context.vehicle.isActive) {
    return [];
  }

  const maxPickupDetourKm = context.maxPickupDetourKm ?? 60;

  // Direct empty return leg: outboundDestination -> outboundOrigin
  const directReturnRes = await calculateDrivingRoutes(
    context.outboundDestination,
    context.outboundOrigin,
    { alternatives: false },
    fetchImpl,
  );
  if (!directReturnRes.ok || directReturnRes.routes.length === 0) {
    return [];
  }

  const directReturnKm = directReturnRes.routes[0]!.distanceKm;
  const baselineEmptyCost = estimateTransportCost(
    {
      distanceKm: directReturnKm,
      vehicleType: context.vehicle.vehicleType,
      vehicleCapacityKg: context.vehicle.maxLoadCapacityKg,
      cargoWeightKg: Math.max(1, context.availableReturnCapacityKg),
      fuelType: context.vehicle.fuelType,
      loadingUnloadingExpenses: 0,
    },
    settings,
  );

  const returnBearing = bearingDegrees(context.outboundDestination, context.outboundOrigin);
  const opportunities: ReturnLoadOpportunity[] = [];

  for (const item of shipments) {
    const s = item.shipment;
    if (!isEligibleForQuotations(s.status)) continue;
    if (s.weightKg > context.availableReturnCapacityKg) continue;
    if (s.requiredVehicleType === 'refrigerated' && context.vehicle.vehicleType !== 'refrigerated') {
      continue;
    }
    if (s.deliveryDeadline < context.returnReadyDate) continue;

    const pickupDetourAirKm = haversineDistanceKm(context.outboundDestination, item.pickupPoint);
    if (pickupDetourAirKm > maxPickupDetourKm) continue;

    const cargoBearing = bearingDegrees(item.pickupPoint, item.destinationPoint);
    const directionDiff = angularDifferenceDeg(returnBearing, cargoBearing);
    if (directionDiff > 70) continue;

    const withCargoRes = await calculateDrivingRoutes(
      context.outboundDestination,
      context.outboundOrigin,
      {
        alternatives: false,
        waypoints: [
          context.outboundDestination,
          item.pickupPoint,
          item.destinationPoint,
          context.outboundOrigin,
        ],
      },
      fetchImpl,
    );

    if (!withCargoRes.ok || withCargoRes.routes.length === 0) continue;

    const returnWithCargoKm = withCargoRes.routes[0]!.distanceKm;
    const additionalDistanceKm = Number(Math.max(0, returnWithCargoKm - directReturnKm).toFixed(2));

    const withCargoCost = estimateTransportCost(
      {
        distanceKm: returnWithCargoKm,
        vehicleType: context.vehicle.vehicleType,
        vehicleCapacityKg: context.vehicle.maxLoadCapacityKg,
        cargoWeightKg: s.weightKg,
        fuelType: context.vehicle.fuelType,
      },
      settings,
    );

    const additionalOperatingCost = Math.max(
      0,
      withCargoCost.totalEstimatedCost - baselineEmptyCost.totalEstimatedCost,
    );

    opportunities.push({
      shipmentId: s.id,
      shipmentCode: s.shipmentCode,
      shipmentTitle: s.title,
      pickupSummary: `${s.pickupVillageTown}, ${s.pickupDistrict}, ${s.pickupState}`,
      destinationSummary: `${s.destinationVillageTown}, ${s.destinationDistrict}, ${s.destinationState}`,
      cargoWeightKg: s.weightKg,
      pickupDate: s.pickupDate,
      deliveryDeadline: s.deliveryDeadline,
      directReturnKm,
      returnWithCargoKm,
      pickupDetourKm: pickupDetourAirKm,
      additionalDistanceKm,
      additionalOperatingCost,
      estimatedBaselineEmptyReturnCost: baselineEmptyCost.totalEstimatedCost,
      // Do not fabricate guaranteed revenue or offset until a quote price is offered
      estimatedNetEmptyTripOffset: null,
      suggestedTargetRevenue: null,
      compatibilityNotes: [
        `Pickup is ~${pickupDetourAirKm} km from outbound destination`,
        `Corridor alignment within ${Math.round(directionDiff)}° of return leg`,
        `Additional road distance: +${additionalDistanceKm} km (estimated +₹${additionalOperatingCost} marginal operating cost)`,
      ],
    });
  }

  return opportunities.sort((a, b) => a.additionalDistanceKm - b.additionalDistanceKm);
}
