import type { Timestamp } from 'firebase/firestore';

export type ShipmentStatus =
  | 'draft'
  | 'open'
  | 'quotation_received'
  | 'booked'
  | 'in_transit'
  | 'delivered'
  | 'cancelled';

export type QuotationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

export type BookingStatus =
  | 'confirmed'
  | 'provider_assigned'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'cancelled';

export type LoadType = 'full_load' | 'partial_load';

export type CargoCategory =
  | 'agricultural_produce'
  | 'grains_pulses'
  | 'dairy_perishables'
  | 'packaged_food'
  | 'agri_inputs'
  | 'textiles_handicrafts'
  | 'construction_hardware'
  | 'general_merchandise';

export type VehicleType =
  | 'mini_pickup'
  | 'lcv'
  | 'icv'
  | 'closed_body'
  | 'open_truck'
  | 'refrigerated';

export type FuelType = 'diesel' | 'cng' | 'petrol' | 'electric';

export type VehicleAvailabilityStatus = 'available' | 'assigned' | 'maintenance' | 'inactive';

export type ProviderVerificationStatus = 'pending' | 'verified' | 'rejected';

export interface DimensionsCm {
  length: number;
  width: number;
  height: number;
}

export interface Shipment {
  id: string;
  shipmentCode: string;
  businessOwnerUid: string;
  title: string;
  cargoDescription: string;
  cargoCategory: CargoCategory;
  loadType: LoadType;
  pickupVillageTown: string;
  pickupDistrict: string;
  pickupState: string;
  destinationVillageTown: string;
  destinationDistrict: string;
  destinationState: string;
  weightKg: number;
  dimensionsCm: DimensionsCm;
  packageCount: number;
  requiredVehicleType: VehicleType;
  pickupDate: string;
  deliveryDeadline: string;
  specialHandling: string;
  status: ShipmentStatus;
  acceptedQuotationId: string | null;
  activeBookingId: string | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ShipmentPrivateDetails {
  shipmentId: string;
  businessOwnerUid: string;
  pickupAddress: string;
  destinationAddress: string;
  contactPerson: string;
  contactPhone: string;
  updatedAt: Timestamp | null;
}

export interface ShipmentWithPrivateDetails extends Shipment {
  privateDetails: ShipmentPrivateDetails | null;
}

export interface ShipmentFormPayload {
  title: string;
  cargoDescription: string;
  cargoCategory: CargoCategory;
  loadType: LoadType;
  pickupAddress: string;
  pickupVillageTown: string;
  pickupDistrict: string;
  pickupState: string;
  destinationAddress: string;
  destinationVillageTown: string;
  destinationDistrict: string;
  destinationState: string;
  weightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  packageCount: number;
  requiredVehicleType: VehicleType;
  pickupDate: string;
  deliveryDeadline: string;
  specialHandling: string;
  contactPerson: string;
  contactPhone: string;
  targetStatus: 'draft' | 'open';
}

export interface ProviderProfile {
  uid: string;
  companyName: string;
  ownerName: string;
  phone: string;
  email: string;
  businessAddress: string;
  district: string;
  state: string;
  serviceAreas: string[];
  transportCategories: CargoCategory[];
  companyDescription: string;
  verificationStatus: ProviderVerificationStatus;
  ratingAverage?: number;
  ratingCount?: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ProviderProfilePayload {
  companyName: string;
  ownerName: string;
  phone: string;
  email: string;
  businessAddress: string;
  district: string;
  state: string;
  serviceAreas: string[];
  transportCategories: CargoCategory[];
  companyDescription: string;
}

export interface Vehicle {
  id: string;
  providerUid: string;
  registrationNumber: string;
  vehicleType: VehicleType;
  maxLoadCapacityKg: number;
  dimensionsCm: DimensionsCm;
  fuelType: FuelType;
  serviceArea: string;
  availabilityStatus: VehicleAvailabilityStatus;
  isActive: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface VehiclePayload {
  registrationNumber: string;
  vehicleType: VehicleType;
  maxLoadCapacityKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  fuelType: FuelType;
  serviceArea: string;
  availabilityStatus: VehicleAvailabilityStatus;
  isActive: boolean;
}

export interface Quotation {
  id: string;
  shipmentId: string;
  shipmentCode: string;
  shipmentTitle: string;
  businessOwnerUid: string;
  providerUid: string;
  providerCompanyName: string;
  providerVerificationStatus: ProviderVerificationStatus;
  providerRating?: number;
  vehicleId: string;
  vehicleRegistration: string;
  vehicleType: VehicleType;
  vehicleCapacityKg: number;
  offeredPrice: number;
  additionalCharges: number;
  totalPrice: number;
  estimatedPickupDate: string;
  estimatedDeliveryDate: string;
  message: string;
  status: QuotationStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface QuotationPayload {
  shipmentId: string;
  vehicleId: string;
  offeredPrice: number;
  additionalCharges: number;
  estimatedPickupDate: string;
  estimatedDeliveryDate: string;
  message: string;
}

export interface DriverDirectoryProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  licenseNumber: string;
  providerAssociation?: string;
  isAvailable: boolean;
  updatedAt: Timestamp | null;
}

export interface Booking {
  id: string;
  bookingCode: string;
  shipmentId: string;
  shipmentCode: string;
  shipmentTitle: string;
  selectedQuotationId: string;
  businessOwnerUid: string;
  providerUid: string;
  providerCompanyName: string;
  selectedVehicleId: string;
  vehicleRegistration: string;
  vehicleType: VehicleType;
  pickupSummary: string;
  destinationSummary: string;
  basePrice: number;
  additionalCharges: number;
  finalAgreedPrice: number;
  estimatedPickupDate: string;
  estimatedDeliveryDate: string;
  assignedDriverUid?: string | null;
  assignedDriverName?: string | null;
  assignedDriverPhone?: string | null;
  status: BookingStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}
