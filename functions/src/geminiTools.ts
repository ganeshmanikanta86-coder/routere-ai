import { Type, type FunctionDeclaration } from '@google/genai';
import {
  calculateOsrmRoutes,
  DEFAULT_BACKEND_SETTINGS,
  estimateCostBackend,
  geocodeIndiaLocation,
  haversineKm,
  type LogisticsSettingsData,
} from './logisticsCore.js';

export type UserRole = 'BUSINESS_OWNER' | 'TRANSPORT_PROVIDER' | 'DRIVER' | 'ADMIN';

export interface FirestoreDocSnap {
  id: string;
  exists: boolean;
  data: () => Record<string, unknown> | undefined;
}

export interface FirestoreQuerySnap {
  docs: Array<{ id: string; data: () => Record<string, unknown> }>;
}

export interface FirestoreCollectionQuery {
  where: (field: string, op: string, value: unknown) => FirestoreCollectionQuery;
  limit: (count: number) => FirestoreCollectionQuery;
  get: () => Promise<FirestoreQuerySnap>;
}

export interface FirestoreDocRef {
  get: () => Promise<FirestoreDocSnap>;
  set: (data: Record<string, unknown>, options?: { merge?: boolean }) => Promise<void>;
  update: (data: Record<string, unknown>) => Promise<void>;
  collection?: (name: string) => FirestoreCollectionLike;
}

export interface FirestoreCollectionLike extends FirestoreCollectionQuery {
  doc: (id: string) => FirestoreDocRef;
  add?: (data: Record<string, unknown>) => Promise<{ id: string }>;
}

export interface FirestoreLike {
  collection: (name: string) => FirestoreCollectionLike;
}

export interface CallerContext {
  uid: string;
  role: UserRole;
}

export type ToolExecutionResult = {
  ok: boolean;
  statusCode?: number;
  [key: string]: unknown;
};

export const ROLE_ALLOWED_TOOLS: Record<UserRole, readonly string[]> = {
  BUSINESS_OWNER: [
    'calculateRoute',
    'compareRoutes',
    'estimateTransportCost',
    'searchVerifiedProviders',
    'compareMyQuotations',
    'findCompatibleShipments',
    'calculateLoadConsolidation',
    'getMyShipmentsAndBookings',
  ],
  TRANSPORT_PROVIDER: [
    'calculateRoute',
    'compareRoutes',
    'estimateTransportCost',
    'findCompatibleShipments',
    'getMyProviderQuotationsAndBookings',
    'findReturnLoads',
    'getVehicleCapacity',
    'calculateLoadConsolidation',
  ],
  DRIVER: [
    'calculateRoute',
    'compareRoutes',
    'getDriverAssignedTrips',
    'getDriverDispatchContacts',
    'updateDriverTripMilestone',
  ],
  ADMIN: [
    'calculateRoute',
    'compareRoutes',
    'estimateTransportCost',
    'searchVerifiedProviders',
    'findCompatibleShipments',
    'calculateLoadConsolidation',
    'findReturnLoads',
    'getVehicleCapacity',
    'getAdminLogisticsAnalytics',
    'updateLogisticsSettings',
    'updateProviderVerification',
  ],
};

export function isToolKnown(toolName: string): boolean {
  return ALL_GEMINI_TOOL_DECLARATIONS.some((decl) => decl.name === toolName);
}

export function isToolAllowedForRole(toolName: string, role: UserRole): boolean {
  return ROLE_ALLOWED_TOOLS[role]?.includes(toolName) ?? false;
}

export function getToolDeclarationsForRole(role: UserRole): FunctionDeclaration[] {
  const allowed = new Set(ROLE_ALLOWED_TOOLS[role] ?? []);
  return ALL_GEMINI_TOOL_DECLARATIONS.filter((decl) => decl.name && allowed.has(decl.name));
}

export const ALL_GEMINI_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'calculateRoute',
    description:
      'Geocode two Indian locations (village/town, district, state, PIN) and calculate real road distance, duration, and rural road warnings using OSRM.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        originVillageTown: { type: Type.STRING },
        originDistrict: { type: Type.STRING },
        originState: { type: Type.STRING },
        destinationVillageTown: { type: Type.STRING },
        destinationDistrict: { type: Type.STRING },
        destinationState: { type: Type.STRING },
      },
      required: ['originVillageTown', 'destinationVillageTown'],
    },
  },
  {
    name: 'compareRoutes',
    description:
      'Compare OSRM primary and alternative routes (if returned by OSRM) alongside estimated fuel & operating costs.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        originVillageTown: { type: Type.STRING },
        originState: { type: Type.STRING },
        destinationVillageTown: { type: Type.STRING },
        destinationState: { type: Type.STRING },
        vehicleType: { type: Type.STRING },
        cargoWeightKg: { type: Type.NUMBER },
      },
      required: ['originVillageTown', 'destinationVillageTown'],
    },
  },
  {
    name: 'estimateTransportCost',
    description:
      'Estimate transparent transport cost for a given distance, vehicle type, cargo weight, and fuel settings stored in Firestore.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        distanceKm: { type: Type.NUMBER },
        vehicleType: { type: Type.STRING },
        cargoWeightKg: { type: Type.NUMBER },
        fuelType: { type: Type.STRING },
        tollExpenses: { type: Type.NUMBER },
      },
      required: ['distanceKm', 'cargoWeightKg'],
    },
  },
  {
    name: 'searchVerifiedProviders',
    description:
      'Search verified transport providers registered on RuralRoute AI filtered by optional district or service area.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        districtOrCorridor: { type: Type.STRING },
      },
    },
  },
  {
    name: 'compareMyQuotations',
    description:
      'Retrieve and compare quotations received by the authenticated Business Owner for their own shipments.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        shipmentId: { type: Type.STRING },
      },
    },
  },
  {
    name: 'getMyShipmentsAndBookings',
    description:
      'Retrieve shipments and bookings owned strictly by the authenticated Business Owner.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        shipmentCode: { type: Type.STRING },
      },
    },
  },
  {
    name: 'findCompatibleShipments',
    description:
      'Search eligible open/quotation_received public shipments (Providers/Admins see marketplace public fields; Business Owners see only their own shipments).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        maxWeightKg: { type: Type.NUMBER },
        destinationDistrict: { type: Type.STRING },
        originDistrict: { type: Type.STRING },
      },
    },
  },
  {
    name: 'getMyProviderQuotationsAndBookings',
    description:
      'Retrieve quotations submitted and bookings held by the authenticated Transport Provider.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        status: { type: Type.STRING },
      },
    },
  },
  {
    name: 'calculateLoadConsolidation',
    description:
      'Check if two eligible shipments can share a specified vehicle capacity, time window, and compatible handling requirements.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        shipmentIdA: { type: Type.STRING },
        shipmentIdB: { type: Type.STRING },
        vehicleId: { type: Type.STRING },
      },
      required: ['shipmentIdA', 'shipmentIdB', 'vehicleId'],
    },
  },
  {
    name: 'findReturnLoads',
    description:
      'Find eligible open cargo shipments along a return corridor from outboundDestination back toward outboundOrigin for an authorized provider.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        outboundOriginTown: { type: Type.STRING },
        outboundOriginState: { type: Type.STRING },
        outboundDestinationTown: { type: Type.STRING },
        outboundDestinationState: { type: Type.STRING },
        maxWeightKg: { type: Type.NUMBER },
      },
      required: ['outboundOriginTown', 'outboundDestinationTown'],
    },
  },
  {
    name: 'getVehicleCapacity',
    description:
      'Retrieve authorized fleet vehicles and load capacities owned by the authenticated Transport Provider (or specified vehicle ID if owned by caller/admin).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        vehicleId: { type: Type.STRING },
      },
    },
  },
  {
    name: 'getDriverAssignedTrips',
    description:
      'View bookings and public shipment route summaries assigned strictly to the authenticated Driver.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'getDriverDispatchContacts',
    description:
      'Access authorized pickup/destination gate addresses and contact phone for a booking assigned to the authenticated Driver.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        bookingId: { type: Type.STRING },
      },
      required: ['bookingId'],
    },
  },
  {
    name: 'updateDriverTripMilestone',
    description:
      'Advance an assigned booking milestone (picked_up, in_transit, or delivered) ONLY after explicit user confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        bookingId: { type: Type.STRING },
        nextStatus: { type: Type.STRING },
        confirmedByUser: { type: Type.BOOLEAN },
      },
      required: ['bookingId', 'nextStatus', 'confirmedByUser'],
    },
  },
  {
    name: 'getAdminLogisticsAnalytics',
    description:
      'Admin-only tool returning genuine platform counts (shipments, bookings, providers, routeCalculations, costEstimates, consolidations, returnLoads) and baseline logistics settings.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'updateLogisticsSettings',
    description:
      'Admin-only tool to update default driver allowance or loading expense with explicit user confirmation and audit logging.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        defaultDriverAllowancePerDay: { type: Type.NUMBER },
        defaultLoadingUnloadingExpense: { type: Type.NUMBER },
        confirmedByUser: { type: Type.BOOLEAN },
      },
      required: ['confirmedByUser'],
    },
  },
  {
    name: 'updateProviderVerification',
    description:
      'Admin-only tool to approve or reject provider verification status with explicit user confirmation and audit logging.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        providerUid: { type: Type.STRING },
        verificationStatus: { type: Type.STRING },
        confirmedByUser: { type: Type.BOOLEAN },
      },
      required: ['providerUid', 'verificationStatus', 'confirmedByUser'],
    },
  },
];

function nonEmptyString(value: unknown, maxLen = 160): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  return trimmed;
}

async function loadSettings(db: FirestoreLike): Promise<LogisticsSettingsData> {
  const snap = await db.collection('logisticsSettings').doc('default').get();
  if (!snap.exists) {
    return DEFAULT_BACKEND_SETTINGS;
  }
  return {
    ...DEFAULT_BACKEND_SETTINGS,
    ...(snap.data() as Partial<LogisticsSettingsData> | undefined),
  };
}

export async function executeGeminiTool(
  name: string,
  args: Record<string, unknown>,
  caller: CallerContext,
  db: FirestoreLike,
): Promise<ToolExecutionResult> {
  if (!isToolKnown(name)) {
    return { ok: false, statusCode: 400, error: `Unknown tool: ${name}` };
  }

  if (!isToolAllowedForRole(name, caller.role)) {
    return {
      ok: false,
      statusCode: 403,
      error: `Forbidden: role ${caller.role} is not authorized to invoke ${name}.`,
    };
  }

  const settings = await loadSettings(db);

  if (name === 'calculateRoute' || name === 'compareRoutes') {
    const originTown = nonEmptyString(args.originVillageTown);
    const destTown = nonEmptyString(args.destinationVillageTown);
    if (!originTown || !destTown) {
      return {
        ok: false,
        statusCode: 400,
        error: 'originVillageTown and destinationVillageTown must be non-empty strings.',
      };
    }

    const originRes = await geocodeIndiaLocation({
      villageTown: originTown,
      district: nonEmptyString(args.originDistrict) ?? undefined,
      state: nonEmptyString(args.originState) ?? undefined,
    });
    if (!originRes.ok) {
      return { ok: false, statusCode: 400, error: originRes.message, stage: 'origin_geocoding' };
    }

    const destRes = await geocodeIndiaLocation({
      villageTown: destTown,
      district: nonEmptyString(args.destinationDistrict) ?? undefined,
      state: nonEmptyString(args.destinationState) ?? undefined,
    });
    if (!destRes.ok) {
      return {
        ok: false,
        statusCode: 400,
        error: destRes.message,
        stage: 'destination_geocoding',
      };
    }

    const routeRes = await calculateOsrmRoutes([originRes.point, destRes.point], true);
    if (!routeRes.ok) {
      return { ok: false, statusCode: 400, error: routeRes.message, code: routeRes.code };
    }

    const vehicleType = nonEmptyString(args.vehicleType, 40) ?? 'lcv';
    const rawWeight = Number(args.cargoWeightKg ?? 500);
    const weight = Number.isFinite(rawWeight) && rawWeight > 0 ? rawWeight : 500;

    const routesWithCost = routeRes.routes.map((route) => ({
      ...route,
      estimatedCost: estimateCostBackend(
        { distanceKm: route.distanceKm, vehicleType, cargoWeightKg: weight },
        settings,
      ),
    }));

    return {
      ok: true,
      origin: originRes.point,
      destination: destRes.point,
      routeCount: routesWithCost.length,
      routes: routesWithCost,
    };
  }

  if (name === 'estimateTransportCost') {
    const distanceKm = Number(args.distanceKm);
    const cargoWeightKg = Number(args.cargoWeightKg);
    if (
      !Number.isFinite(distanceKm) ||
      distanceKm <= 0 ||
      distanceKm > 10000 ||
      !Number.isFinite(cargoWeightKg) ||
      cargoWeightKg <= 0 ||
      cargoWeightKg > 100000
    ) {
      return {
        ok: false,
        statusCode: 400,
        error: 'distanceKm (0..10000) and cargoWeightKg (0..100000) must be positive finite numbers.',
      };
    }

    return {
      ok: true,
      estimate: estimateCostBackend(
        {
          distanceKm,
          vehicleType: nonEmptyString(args.vehicleType, 40) ?? 'lcv',
          cargoWeightKg,
          fuelType: nonEmptyString(args.fuelType, 20) ?? 'diesel',
          tollExpenses:
            typeof args.tollExpenses === 'number' &&
            Number.isFinite(args.tollExpenses) &&
            args.tollExpenses >= 0
              ? args.tollExpenses
              : null,
        },
        settings,
      ),
    };
  }

  if (name === 'searchVerifiedProviders') {
    const filterTerm = (nonEmptyString(args.districtOrCorridor) ?? '').toLowerCase();
    const snap = await db
      .collection('providers')
      .where('verificationStatus', '==', 'verified')
      .limit(25)
      .get();

    const providers = snap.docs
      .map((d) => ({ uid: d.id, ...d.data() }) as Record<string, unknown>)
      .filter((p) => {
        if (!filterTerm) return true;
        const areas = Array.isArray(p.serviceAreas) ? p.serviceAreas.join(' ') : '';
        return `${p.companyName ?? ''} ${p.district ?? ''} ${p.state ?? ''} ${areas}`
          .toLowerCase()
          .includes(filterTerm);
      })
      .map((p) => ({
        providerUid: p.uid,
        companyName: p.companyName,
        district: p.district,
        state: p.state,
        serviceAreas: p.serviceAreas,
        transportCategories: p.transportCategories,
        verificationStatus: p.verificationStatus,
      }));

    return { ok: true, count: providers.length, providers };
  }

  if (name === 'compareMyQuotations') {
    const filterShipmentId = nonEmptyString(args.shipmentId, 80);
    if (filterShipmentId) {
      const shipSnap = await db.collection('shipments').doc(filterShipmentId).get();
      if (!shipSnap.exists) {
        return { ok: false, statusCode: 404, error: 'Shipment not found.' };
      }
      if (shipSnap.data()?.businessOwnerUid !== caller.uid) {
        return {
          ok: false,
          statusCode: 403,
          error: 'Forbidden: you can only compare quotations for your own shipments.',
        };
      }
    }

    const snap = await db
      .collection('quotations')
      .where('businessOwnerUid', '==', caller.uid)
      .limit(30)
      .get();

    const quotations = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as Record<string, unknown>)
      .filter((q) => !filterShipmentId || q.shipmentId === filterShipmentId)
      .map((q) => ({
        quotationId: q.id,
        shipmentId: q.shipmentId,
        shipmentCode: q.shipmentCode,
        providerCompanyName: q.providerCompanyName,
        providerVerificationStatus: q.providerVerificationStatus,
        vehicleType: q.vehicleType,
        vehicleCapacityKg: q.vehicleCapacityKg,
        offeredPrice: q.offeredPrice,
        additionalCharges: q.additionalCharges,
        totalPrice: q.totalPrice,
        estimatedPickupDate: q.estimatedPickupDate,
        estimatedDeliveryDate: q.estimatedDeliveryDate,
        status: q.status,
      }));

    return { ok: true, count: quotations.length, quotations };
  }

  if (name === 'getMyShipmentsAndBookings') {
    const codeFilter = (nonEmptyString(args.shipmentCode, 60) ?? '').toUpperCase();
    const [shipSnap, bookSnap] = await Promise.all([
      db.collection('shipments').where('businessOwnerUid', '==', caller.uid).limit(25).get(),
      db.collection('bookings').where('businessOwnerUid', '==', caller.uid).limit(25).get(),
    ]);

    const shipments = shipSnap.docs
      .map((d) => ({ shipmentId: d.id, ...d.data() }) as Record<string, unknown>)
      .filter((s) => !codeFilter || String(s.shipmentCode ?? '').toUpperCase().includes(codeFilter))
      .map((s) => ({
        shipmentId: s.shipmentId,
        shipmentCode: s.shipmentCode,
        title: s.title,
        status: s.status,
        pickupLocation: `${s.pickupVillageTown}, ${s.pickupDistrict}, ${s.pickupState}`,
        destinationLocation: `${s.destinationVillageTown}, ${s.destinationDistrict}, ${s.destinationState}`,
        weightKg: s.weightKg,
        pickupDate: s.pickupDate,
        deliveryDeadline: s.deliveryDeadline,
        activeBookingId: s.activeBookingId ?? null,
      }));

    const bookings = bookSnap.docs
      .map((d) => ({ bookingId: d.id, ...d.data() }) as Record<string, unknown>)
      .map((b) => ({
        bookingId: b.bookingId,
        bookingCode: b.bookingCode,
        shipmentCode: b.shipmentCode,
        providerCompanyName: b.providerCompanyName,
        vehicleRegistration: b.vehicleRegistration,
        finalAgreedPrice: b.finalAgreedPrice,
        status: b.status,
        assignedDriverName: b.assignedDriverName ?? null,
      }));

    return { ok: true, shipments, bookings };
  }

  if (name === 'getMyProviderQuotationsAndBookings') {
    const statusFilter = nonEmptyString(args.status, 30);
    const [qSnap, bSnap] = await Promise.all([
      db.collection('quotations').where('providerUid', '==', caller.uid).limit(25).get(),
      db.collection('bookings').where('providerUid', '==', caller.uid).limit(25).get(),
    ]);

    const quotations = qSnap.docs
      .map((d) => ({ quotationId: d.id, ...d.data() }) as Record<string, unknown>)
      .filter((q) => !statusFilter || q.status === statusFilter);
    const bookings = bSnap.docs
      .map((d) => ({ bookingId: d.id, ...d.data() }) as Record<string, unknown>)
      .filter((b) => !statusFilter || b.status === statusFilter);

    return { ok: true, quotations, bookings };
  }

  if (name === 'findCompatibleShipments') {
    const baseQuery =
      caller.role === 'BUSINESS_OWNER'
        ? db.collection('shipments').where('businessOwnerUid', '==', caller.uid)
        : db.collection('shipments').where('status', 'in', ['open', 'quotation_received']);
    const snap = await baseQuery.limit(25).get();

    const maxWeight =
      typeof args.maxWeightKg === 'number' && args.maxWeightKg > 0 ? args.maxWeightKg : Infinity;
    const destFilter = (nonEmptyString(args.destinationDistrict, 80) ?? '').toLowerCase();
    const origFilter = (nonEmptyString(args.originDistrict, 80) ?? '').toLowerCase();

    const publicShipments = snap.docs
      .map((d): Record<string, unknown> & { id: string } => ({
        ...(d.data() as Record<string, unknown>),
        id: d.id,
      }))
      .filter((s) => s.status === 'open' || s.status === 'quotation_received')
      .filter((s) => Number(s.weightKg ?? 0) <= maxWeight)
      .filter(
        (s) => !destFilter || String(s.destinationDistrict ?? '').toLowerCase().includes(destFilter),
      )
      .filter((s) => !origFilter || String(s.pickupDistrict ?? '').toLowerCase().includes(origFilter))
      .map((s) => ({
        shipmentId: s.id,
        shipmentCode: s.shipmentCode,
        title: s.title,
        cargoCategory: s.cargoCategory,
        loadType: s.loadType,
        pickupLocation: `${s.pickupVillageTown}, ${s.pickupDistrict}, ${s.pickupState}`,
        destinationLocation: `${s.destinationVillageTown}, ${s.destinationDistrict}, ${s.destinationState}`,
        weightKg: s.weightKg,
        requiredVehicleType: s.requiredVehicleType,
        pickupDate: s.pickupDate,
        deliveryDeadline: s.deliveryDeadline,
        status: s.status,
      }));

    return {
      ok: true,
      count: publicShipments.length,
      shipments: publicShipments,
      privacyNote: 'Only public marketplace fields are returned; private street addresses remain protected.',
    };
  }

  if (name === 'getVehicleCapacity') {
    const reqVehicleId = nonEmptyString(args.vehicleId, 80);
    if (reqVehicleId) {
      const vSnap = await db.collection('vehicles').doc(reqVehicleId).get();
      if (!vSnap.exists) {
        return { ok: false, statusCode: 404, error: 'Vehicle not found.' };
      }
      const v = vSnap.data() as Record<string, unknown>;
      if (caller.role !== 'ADMIN' && v.providerUid !== caller.uid) {
        return {
          ok: false,
          statusCode: 403,
          error: 'Forbidden: you do not own this vehicle.',
        };
      }
      return { ok: true, vehicles: [{ id: vSnap.id, ...v }] };
    }

    const q =
      caller.role === 'ADMIN'
        ? db.collection('vehicles').limit(20)
        : db.collection('vehicles').where('providerUid', '==', caller.uid);
    const snap = await q.get();
    return {
      ok: true,
      vehicles: snap.docs.map((d) => ({
        vehicleId: d.id,
        registrationNumber: d.data().registrationNumber,
        vehicleType: d.data().vehicleType,
        maxLoadCapacityKg: d.data().maxLoadCapacityKg,
        isActive: d.data().isActive,
        availabilityStatus: d.data().availabilityStatus,
      })),
    };
  }

  if (name === 'calculateLoadConsolidation') {
    const idA = nonEmptyString(args.shipmentIdA, 80);
    const idB = nonEmptyString(args.shipmentIdB, 80);
    const vehicleId = nonEmptyString(args.vehicleId, 80);
    if (!idA || !idB || !vehicleId) {
      return {
        ok: false,
        statusCode: 400,
        error: 'shipmentIdA, shipmentIdB, and vehicleId are required.',
      };
    }

    const [sASnap, sBSnap, vSnap] = await Promise.all([
      db.collection('shipments').doc(idA).get(),
      db.collection('shipments').doc(idB).get(),
      db.collection('vehicles').doc(vehicleId).get(),
    ]);

    if (!sASnap.exists || !sBSnap.exists || !vSnap.exists) {
      return {
        ok: false,
        statusCode: 404,
        error: 'One or more shipment or vehicle IDs were not found.',
      };
    }

    const sA = sASnap.data() as Record<string, unknown>;
    const sB = sBSnap.data() as Record<string, unknown>;
    const v = vSnap.data() as Record<string, unknown>;

    if (caller.role === 'TRANSPORT_PROVIDER' && v.providerUid !== caller.uid) {
      return {
        ok: false,
        statusCode: 403,
        error: 'Forbidden: vehicle belongs to another provider.',
      };
    }
    if (
      caller.role === 'BUSINESS_OWNER' &&
      sA.businessOwnerUid !== caller.uid &&
      sB.businessOwnerUid !== caller.uid
    ) {
      return {
        ok: false,
        statusCode: 403,
        error: 'Forbidden: at least one shipment must belong to your Business Owner account.',
      };
    }

    const eligibleStatuses = new Set(['open', 'quotation_received']);
    if (!eligibleStatuses.has(String(sA.status)) || !eligibleStatuses.has(String(sB.status))) {
      return {
        ok: false,
        statusCode: 400,
        compatible: false,
        reason: 'Both shipments must be open or quotation_received.',
      };
    }

    const totalWeight = Number(sA.weightKg) + Number(sB.weightKg);
    const maxCap = Number(v.maxLoadCapacityKg);
    if (totalWeight > maxCap) {
      return {
        ok: true,
        compatible: false,
        reason: `Combined weight (${totalWeight} kg) exceeds vehicle capacity (${maxCap} kg).`,
      };
    }

    const latestPickup =
      String(sA.pickupDate) > String(sB.pickupDate) ? String(sA.pickupDate) : String(sB.pickupDate);
    const earliestDeadline =
      String(sA.deliveryDeadline) < String(sB.deliveryDeadline)
        ? String(sA.deliveryDeadline)
        : String(sB.deliveryDeadline);
    if (latestPickup > earliestDeadline) {
      return {
        ok: true,
        compatible: false,
        reason: 'Pickup and delivery deadline windows do not overlap.',
      };
    }

    const [pA, pB, dA, dB] = await Promise.all([
      geocodeIndiaLocation({
        villageTown: String(sA.pickupVillageTown),
        district: String(sA.pickupDistrict),
        state: String(sA.pickupState),
      }),
      geocodeIndiaLocation({
        villageTown: String(sB.pickupVillageTown),
        district: String(sB.pickupDistrict),
        state: String(sB.pickupState),
      }),
      geocodeIndiaLocation({
        villageTown: String(sA.destinationVillageTown),
        district: String(sA.destinationDistrict),
        state: String(sA.destinationState),
      }),
      geocodeIndiaLocation({
        villageTown: String(sB.destinationVillageTown),
        district: String(sB.destinationDistrict),
        state: String(sB.destinationState),
      }),
    ]);

    if (!pA.ok || !pB.ok || !dA.ok || !dB.ok) {
      return { ok: false, statusCode: 400, error: 'Could not geocode shipment locations.' };
    }

    const combinedRoute = await calculateOsrmRoutes([pA.point, pB.point, dA.point, dB.point], false);
    if (!combinedRoute.ok) {
      return { ok: false, statusCode: 400, error: combinedRoute.message };
    }

    return {
      ok: true,
      compatible: true,
      totalWeightKg: totalWeight,
      vehicleCapacityKg: maxCap,
      pickupProximityKm: haversineKm(pA.point, pB.point),
      destinationProximityKm: haversineKm(dA.point, dB.point),
      combinedDistanceKm: combinedRoute.routes[0]?.distanceKm,
      requiresExplicitApproval: true,
    };
  }

  if (name === 'findReturnLoads') {
    const outOrigTown = nonEmptyString(args.outboundOriginTown);
    const outDestTown = nonEmptyString(args.outboundDestinationTown);
    if (!outOrigTown || !outDestTown) {
      return {
        ok: false,
        statusCode: 400,
        error: 'outboundOriginTown and outboundDestinationTown are required.',
      };
    }

    const outOrig = await geocodeIndiaLocation({
      villageTown: outOrigTown,
      state: nonEmptyString(args.outboundOriginState) ?? undefined,
    });
    const outDest = await geocodeIndiaLocation({
      villageTown: outDestTown,
      state: nonEmptyString(args.outboundDestinationState) ?? undefined,
    });
    if (!outOrig.ok || !outDest.ok) {
      return { ok: false, statusCode: 400, error: 'Could not geocode outbound origin or destination.' };
    }

    const directReturn = await calculateOsrmRoutes([outDest.point, outOrig.point], false);
    const snap = await db
      .collection('shipments')
      .where('status', 'in', ['open', 'quotation_received'])
      .limit(20)
      .get();

    const maxWeight =
      typeof args.maxWeightKg === 'number' && args.maxWeightKg > 0 ? args.maxWeightKg : Infinity;
    const matches = [];
    for (const d of snap.docs) {
      const s = d.data() as Record<string, unknown>;
      if (Number(s.weightKg ?? 0) > maxWeight) continue;
      const pGeo = await geocodeIndiaLocation({
        villageTown: String(s.pickupVillageTown),
        district: String(s.pickupDistrict),
        state: String(s.pickupState),
      });
      if (!pGeo.ok) continue;
      const detourKm = haversineKm(outDest.point, pGeo.point);
      if (detourKm <= 65) {
        matches.push({
          shipmentId: d.id,
          shipmentCode: s.shipmentCode,
          title: s.title,
          pickupLocation: `${s.pickupVillageTown}, ${s.pickupDistrict}, ${s.pickupState}`,
          destinationLocation: `${s.destinationVillageTown}, ${s.destinationDistrict}, ${s.destinationState}`,
          weightKg: s.weightKg,
          pickupDetourAirKm: detourKm,
        });
      }
    }

    return {
      ok: true,
      directReturnKm: directReturn.ok ? directReturn.routes[0]?.distanceKm : null,
      opportunities: matches,
    };
  }

  if (name === 'getDriverAssignedTrips') {
    const snap = await db
      .collection('bookings')
      .where('assignedDriverUid', '==', caller.uid)
      .limit(25)
      .get();

    const trips = snap.docs.map((d) => {
      const b = d.data();
      return {
        bookingId: d.id,
        bookingCode: b.bookingCode,
        shipmentId: b.shipmentId,
        shipmentCode: b.shipmentCode,
        shipmentTitle: b.shipmentTitle,
        providerCompanyName: b.providerCompanyName,
        vehicleRegistration: b.vehicleRegistration,
        vehicleType: b.vehicleType,
        pickupSummary: b.pickupSummary,
        destinationSummary: b.destinationSummary,
        estimatedPickupDate: b.estimatedPickupDate,
        estimatedDeliveryDate: b.estimatedDeliveryDate,
        status: b.status,
      };
    });

    return { ok: true, count: trips.length, trips };
  }

  if (name === 'getDriverDispatchContacts') {
    const bookingId = nonEmptyString(args.bookingId, 80);
    if (!bookingId) {
      return { ok: false, statusCode: 400, error: 'bookingId is required.' };
    }
    const bookSnap = await db.collection('bookings').doc(bookingId).get();
    if (!bookSnap.exists) {
      return { ok: false, statusCode: 404, error: 'Booking not found.' };
    }
    const booking = bookSnap.data() as Record<string, unknown>;
    if (booking.assignedDriverUid !== caller.uid) {
      return {
        ok: false,
        statusCode: 403,
        error: 'Forbidden: you are not the assigned driver for this booking.',
      };
    }

    const shipmentId = String(booking.shipmentId ?? '');
    const privateRef = db
      .collection('shipments')
      .doc(shipmentId)
      .collection?.('privateDetails')
      .doc('contact');

    if (!privateRef) {
      return { ok: false, statusCode: 500, error: 'Private contact collection adapter unavailable.' };
    }
    const contactSnap = await privateRef.get();
    if (!contactSnap.exists) {
      return { ok: false, statusCode: 404, error: 'Private contact details not found.' };
    }

    const c = contactSnap.data() ?? {};
    return {
      ok: true,
      bookingCode: booking.bookingCode,
      pickupAddress: c.pickupAddress,
      destinationAddress: c.destinationAddress,
      contactPerson: c.contactPerson,
      contactPhone: c.contactPhone,
    };
  }

  if (name === 'updateDriverTripMilestone') {
    const bookingId = nonEmptyString(args.bookingId, 80);
    const nextStatus = nonEmptyString(args.nextStatus, 40);
    const confirmedByUser = args.confirmedByUser === true;

    if (!bookingId || !nextStatus) {
      return { ok: false, statusCode: 400, error: 'bookingId and nextStatus are required.' };
    }
    if (!confirmedByUser) {
      return {
        ok: false,
        statusCode: 400,
        requiresConfirmation: true,
        error: 'Explicit user confirmation (confirmedByUser: true) is required before updating milestone.',
      };
    }

    const bookRef = db.collection('bookings').doc(bookingId);
    const bookSnap = await bookRef.get();
    if (!bookSnap.exists) {
      return { ok: false, statusCode: 404, error: 'Booking not found.' };
    }
    const booking = bookSnap.data() as Record<string, unknown>;
    if (booking.assignedDriverUid !== caller.uid) {
      return {
        ok: false,
        statusCode: 403,
        error: 'Forbidden: you are not assigned to this booking.',
      };
    }

    const allowedNext: Record<string, string> = {
      provider_assigned: 'picked_up',
      picked_up: 'in_transit',
      in_transit: 'delivered',
    };
    if (allowedNext[String(booking.status)] !== nextStatus) {
      return {
        ok: false,
        statusCode: 400,
        error: `Invalid transition from ${String(booking.status)} to ${nextStatus}.`,
      };
    }

    await bookRef.update({ status: nextStatus, updatedAt: new Date().toISOString() });
    const shipmentId = String(booking.shipmentId ?? '');
    if (nextStatus === 'in_transit' || nextStatus === 'delivered') {
      await db.collection('shipments').doc(shipmentId).update({
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      });
    }

    return { ok: true, bookingId, status: nextStatus };
  }

  if (name === 'getAdminLogisticsAnalytics') {
    const [shipSnap, bookSnap, provSnap, routeSnap, costSnap, consolSnap, retSnap] =
      await Promise.all([
        db.collection('shipments').limit(100).get(),
        db.collection('bookings').limit(100).get(),
        db.collection('providers').limit(100).get(),
        db.collection('routeCalculations').limit(100).get(),
        db.collection('costEstimates').limit(100).get(),
        db.collection('consolidationSuggestions').limit(100).get(),
        db.collection('returnLoadOpportunities').limit(100).get(),
      ]);

    return {
      ok: true,
      counts: {
        shipments: shipSnap.docs.length,
        bookings: bookSnap.docs.length,
        providers: provSnap.docs.length,
        routeCalculations: routeSnap.docs.length,
        costEstimates: costSnap.docs.length,
        consolidationSuggestions: consolSnap.docs.length,
        returnLoadOpportunities: retSnap.docs.length,
      },
      logisticsSettings: settings,
    };
  }

  if (name === 'updateLogisticsSettings') {
    if (args.confirmedByUser !== true) {
      return {
        ok: false,
        statusCode: 400,
        requiresConfirmation: true,
        error: 'Explicit Admin confirmation (confirmedByUser: true) is required to update settings.',
      };
    }
    const driverAllow = args.defaultDriverAllowancePerDay;
    const loadingExp = args.defaultLoadingUnloadingExpense;
    const patch: Record<string, unknown> = { updatedByUid: caller.uid, updatedAt: new Date().toISOString() };
    if (typeof driverAllow === 'number' && Number.isFinite(driverAllow) && driverAllow >= 0) {
      patch.defaultDriverAllowancePerDay = driverAllow;
    }
    if (typeof loadingExp === 'number' && Number.isFinite(loadingExp) && loadingExp >= 0) {
      patch.defaultLoadingUnloadingExpense = loadingExp;
    }

    await db.collection('logisticsSettings').doc('default').set(patch, { merge: true });
    await db.collection('adminAuditLogs').add?.({
      adminUid: caller.uid,
      action: 'UPDATE_LOGISTICS_SETTINGS',
      targetId: 'logisticsSettings/default',
      summary: JSON.stringify(patch),
      createdAt: new Date().toISOString(),
    });

    return { ok: true, updated: patch };
  }

  if (name === 'updateProviderVerification') {
    if (args.confirmedByUser !== true) {
      return {
        ok: false,
        statusCode: 400,
        requiresConfirmation: true,
        error: 'Explicit Admin confirmation (confirmedByUser: true) is required to verify a provider.',
      };
    }
    const providerUid = nonEmptyString(args.providerUid, 80);
    const verificationStatus = nonEmptyString(args.verificationStatus, 20);
    if (
      !providerUid ||
      (verificationStatus !== 'pending' &&
        verificationStatus !== 'verified' &&
        verificationStatus !== 'rejected')
    ) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Valid providerUid and verificationStatus (pending|verified|rejected) are required.',
      };
    }

    await db.collection('providers').doc(providerUid).update({
      verificationStatus,
      updatedAt: new Date().toISOString(),
    });
    await db.collection('adminAuditLogs').add?.({
      adminUid: caller.uid,
      action: 'UPDATE_PROVIDER_VERIFICATION',
      targetId: `providers/${providerUid}`,
      summary: `Set verificationStatus=${verificationStatus}`,
      createdAt: new Date().toISOString(),
    });

    return { ok: true, providerUid, verificationStatus };
  }

  return { ok: false, statusCode: 400, error: `Unhandled tool: ${name}` };
}
