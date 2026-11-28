import type {
  BookingStatus,
  CargoCategory,
  FuelType,
  LoadType,
  QuotationStatus,
  ShipmentStatus,
  VehicleAvailabilityStatus,
  VehicleType,
} from '@/types';

export const CARGO_CATEGORIES: readonly CargoCategory[] = [
  'agricultural_produce',
  'grains_pulses',
  'dairy_perishables',
  'packaged_food',
  'agri_inputs',
  'textiles_handicrafts',
  'construction_hardware',
  'general_merchandise',
] as const;

export const VEHICLE_TYPES: readonly VehicleType[] = [
  'mini_pickup',
  'lcv',
  'icv',
  'closed_body',
  'open_truck',
  'refrigerated',
] as const;

export const LOAD_TYPES: readonly LoadType[] = ['full_load', 'partial_load'] as const;

export const FUEL_TYPES: readonly FuelType[] = ['diesel', 'cng', 'petrol', 'electric'] as const;

export const VEHICLE_AVAILABILITY_OPTIONS: readonly VehicleAvailabilityStatus[] = [
  'available',
  'assigned',
  'maintenance',
  'inactive',
] as const;

export const SHIPMENT_STATUSES: readonly ShipmentStatus[] = [
  'draft',
  'open',
  'quotation_received',
  'booked',
  'in_transit',
  'delivered',
  'cancelled',
] as const;

export const QUOTATION_STATUSES: readonly QuotationStatus[] = [
  'pending',
  'accepted',
  'rejected',
  'withdrawn',
] as const;

export const ELIGIBLE_QUOTATION_SHIPMENT_STATUSES: readonly ShipmentStatus[] = [
  'open',
  'quotation_received',
] as const;

export const EDITABLE_SHIPMENT_STATUSES: readonly ShipmentStatus[] = [
  'draft',
  'open',
  'quotation_received',
] as const;

export const CANCELLABLE_SHIPMENT_STATUSES: readonly ShipmentStatus[] = [
  'draft',
  'open',
  'quotation_received',
] as const;

export const BOOKING_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  confirmed: ['provider_assigned', 'cancelled'],
  provider_assigned: ['picked_up', 'cancelled'],
  picked_up: ['in_transit'],
  in_transit: ['delivered'],
  delivered: [],
  cancelled: [],
};

export function isEligibleForQuotations(status: ShipmentStatus): boolean {
  return status === 'open' || status === 'quotation_received';
}

export function isEditableShipment(status: ShipmentStatus): boolean {
  return status === 'draft' || status === 'open' || status === 'quotation_received';
}

export function isCancellableShipment(status: ShipmentStatus): boolean {
  return status === 'draft' || status === 'open' || status === 'quotation_received';
}
