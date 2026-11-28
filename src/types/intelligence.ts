import type { Timestamp } from 'firebase/firestore';
import type { FuelType, VehicleType } from './marketplace';

export type LocationPrecision = 'street' | 'locality' | 'district' | 'state';

export interface StructuredLocationInput {
  address?: string;
  villageTown?: string;
  district?: string;
  state?: string;
  pinCode?: string;
}

export interface GeocodedPoint {
  lat: number;
  lon: number;
  displayName: string;
  precision: LocationPrecision;
  provider: 'nominatim_osm';
  queryUsed: string;
}

export type GeocodeOutcome =
  | {
      ok: true;
      point: GeocodedPoint;
    }
  | {
      ok: false;
      code: 'INVALID_INPUT' | 'NOT_FOUND' | 'AMBIGUOUS' | 'SERVICE_ERROR';
      message: string;
      candidates?: GeocodedPoint[];
    };

export interface RouteStepInstruction {
  instruction: string;
  roadName: string;
  distanceKm: number;
  durationMin: number;
}

export interface RouteOption {
  id: string;
  label: string;
  isPrimary: boolean;
  distanceKm: number;
  durationMinutes: number;
  geometry: [number, number][]; // [lat, lon] pairs for Leaflet
  steps: RouteStepInstruction[];
  roadSummary: string;
  ruralWarnings: RuralRouteWarningCode[];
}

export type RuralRouteWarningCode =
  | 'GEOCODING_LOCALITY_FALLBACK'
  | 'TRUCK_RESTRICTIONS_UNVERIFIED'
  | 'UNCLASSIFIED_RURAL_SEGMENTS'
  | 'NO_TOLL_DATA_FROM_OSRM'
  | 'PARTIAL_ROAD_NAMES';

export type RouteCalculationResult =
  | {
      ok: true;
      routingProvider: 'osrm_public_driving';
      origin: GeocodedPoint;
      destination: GeocodedPoint;
      routes: RouteOption[];
      warnings: RuralRouteWarningCode[];
      calculatedAtIso: string;
    }
  | {
      ok: false;
      code: 'INVALID_COORDINATES' | 'UNREACHABLE_ROUTE' | 'SERVICE_UNAVAILABLE';
      message: string;
      routingProvider: 'osrm_public_driving';
    };

export interface LogisticsCostSettings {
  id: string;
  fuelPricesPerUnit: Record<FuelType, number>;
  defaultMileageByVehicle: Record<VehicleType, number>;
  defaultDriverAllowancePerDay: number;
  defaultLoadingUnloadingExpense: number;
  fuelPriceSource: string;
  fuelPriceUpdatedAt: string;
  updatedByUid?: string;
  updatedAt?: Timestamp | null;
}

export type ExpenseProvenance =
  | 'calculated'
  | 'user_provided'
  | 'admin_configured'
  | 'estimated'
  | 'unavailable';

export interface CostBreakdownLine {
  key:
    | 'fuel'
    | 'driver_allowance'
    | 'toll'
    | 'loading_unloading'
    | 'other';
  amount: number | null;
  provenance: ExpenseProvenance;
  formulaNote?: string;
}

export interface HistoricalPriceRange {
  minTotal: number;
  maxTotal: number;
  medianTotal: number;
  sampleCount: number;
}

export interface CostEstimationInput {
  distanceKm: number;
  vehicleType: VehicleType;
  vehicleCapacityKg: number;
  cargoWeightKg: number;
  fuelType: FuelType;
  mileageKmPerUnit?: number;
  fuelPricePerUnit?: number;
  driverAllowance?: number;
  tollExpenses?: number | null;
  loadingUnloadingExpenses?: number;
  otherExpenses?: number;
}

export interface CostEstimationResult {
  inputs: {
    distanceKm: number;
    vehicleType: VehicleType;
    vehicleCapacityKg: number;
    cargoWeightKg: number;
    fuelType: FuelType;
    mileageKmPerUnit: number;
    mileageProvenance: ExpenseProvenance;
    fuelPricePerUnit: number;
    fuelPriceProvenance: ExpenseProvenance;
    fuelPriceSource: string;
    fuelPriceUpdatedAt: string;
  };
  estimatedFuelConsumption: number;
  fuelUnit: 'litres' | 'kg' | 'kWh';
  estimatedFuelExpense: number;
  driverAllowance: number;
  tollExpenses: number | null;
  loadingUnloadingExpenses: number;
  otherExpenses: number;
  totalEstimatedCost: number;
  costPerKm: number;
  costPerKg: number;
  breakdown: CostBreakdownLine[];
  missingInformation: string[];
  suggestedPriceRange: HistoricalPriceRange | null;
  assumptionsNote: string;
  isBindingQuote: false;
}

export interface ConsolidationCandidate {
  id: string;
  shipmentIds: string[];
  shipmentCodes: string[];
  pickupLocations: string[];
  destinationLocations: string[];
  totalWeightKg: number;
  vehicleCapacityKg: number;
  capacityUtilizationPct: number;
  compatibilityScore: number;
  pickupProximityKm: number;
  destinationProximityKm: number;
  individualDistanceSumKm: number;
  consolidatedDistanceKm: number;
  additionalDistanceKm: number;
  individualCostSum: number;
  consolidatedSharedCost: number;
  estimatedCostPerShipment: number[];
  potentialSavings: number | null;
  potentialSavingsPct: number | null;
  matchingReasons: string[];
  routeOrderLabels: string[];
  combinedRouteGeometry: [number, number][];
  requiresExplicitApproval: true;
}

export interface ReturnLoadOpportunity {
  shipmentId: string;
  shipmentCode: string;
  shipmentTitle: string;
  pickupSummary: string;
  destinationSummary: string;
  cargoWeightKg: number;
  pickupDate: string;
  deliveryDeadline: string;
  directReturnKm: number;
  returnWithCargoKm: number;
  pickupDetourKm: number;
  additionalDistanceKm: number;
  additionalOperatingCost: number;
  estimatedBaselineEmptyReturnCost: number;
  estimatedNetEmptyTripOffset: number | null;
  suggestedTargetRevenue: number | null;
  compatibilityNotes: string[];
}

export interface SavedRouteCalculationDoc {
  id: string;
  userId: string;
  shipmentId?: string | null;
  vehicleId?: string | null;
  routingProvider: 'osrm_public_driving';
  originLabel: string;
  destinationLabel: string;
  originCoords: { lat: number; lon: number };
  destinationCoords: { lat: number; lon: number };
  distanceKm: number;
  durationMinutes: number;
  alternativeCount: number;
  warnings: RuralRouteWarningCode[];
  createdAt: Timestamp | null;
}

export interface SavedCostEstimateDoc {
  id: string;
  userId: string;
  shipmentId?: string | null;
  vehicleId?: string | null;
  inputs: CostEstimationInput;
  totalEstimatedCost: number;
  costPerKm: number;
  costPerKg: number;
  fuelPriceSource: string;
  fuelPriceUpdatedAt: string;
  createdAt: Timestamp | null;
}

export interface ConsolidationSuggestionDoc {
  id: string;
  userId: string;
  businessOwnerUids: string[];
  providerUid?: string | null;
  shipmentIds: string[];
  shipmentCodes: string[];
  vehicleId: string;
  totalWeightKg: number;
  compatibilityScore: number;
  consolidatedDistanceKm: number;
  additionalDistanceKm: number;
  consolidatedSharedCost: number;
  potentialSavings: number | null;
  approvalStatus: 'proposed' | 'owner_approved' | 'provider_approved' | 'declined';
  createdAt: Timestamp | null;
}

export interface ReturnLoadOpportunityDoc {
  id: string;
  providerUid: string;
  vehicleId: string;
  shipmentId: string;
  shipmentCode: string;
  outboundOrigin: string;
  outboundDestination: string;
  returnDistanceKm: number;
  additionalDistanceKm: number;
  additionalOperatingCost: number;
  createdAt: Timestamp | null;
}
