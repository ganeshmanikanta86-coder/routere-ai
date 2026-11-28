import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { getFirebaseFirestore } from '@/config/firebase';
import { DEFAULT_LOGISTICS_SETTINGS } from '@/configuration/logisticsDefaults';
import type {
  ConsolidationCandidate,
  CostEstimationInput,
  CostEstimationResult,
  LogisticsCostSettings,
  ReturnLoadOpportunity,
  RouteCalculationResult,
  SavedCostEstimateDoc,
  SavedRouteCalculationDoc,
} from '@/types';

const SETTINGS_COLLECTION = 'logisticsSettings';
const DEFAULT_SETTINGS_ID = 'default';
const ROUTE_CALCS_COLLECTION = 'routeCalculations';
const COST_ESTIMATES_COLLECTION = 'costEstimates';
const CONSOLIDATION_COLLECTION = 'consolidationSuggestions';
const RETURN_LOADS_COLLECTION = 'returnLoadOpportunities';

function getDbOrNull() {
  return getFirebaseFirestore();
}

export const intelligencePersistenceService = {
  async getLogisticsSettings(): Promise<LogisticsCostSettings> {
    const db = getDbOrNull();
    if (!db) {
      return DEFAULT_LOGISTICS_SETTINGS;
    }

    try {
      const snap = await getDoc(doc(db, SETTINGS_COLLECTION, DEFAULT_SETTINGS_ID));
      if (!snap.exists()) {
        return DEFAULT_LOGISTICS_SETTINGS;
      }
      return {
        ...DEFAULT_LOGISTICS_SETTINGS,
        ...(snap.data() as Partial<LogisticsCostSettings>),
        id: snap.id,
      };
    } catch {
      return DEFAULT_LOGISTICS_SETTINGS;
    }
  },

  async saveLogisticsSettings(
    adminUid: string,
    settings: Omit<LogisticsCostSettings, 'id' | 'updatedAt' | 'updatedByUid'>,
  ): Promise<void> {
    const db = getDbOrNull();
    if (!db) {
      throw new Error('Firestore is not configured.');
    }

    await setDoc(doc(db, SETTINGS_COLLECTION, DEFAULT_SETTINGS_ID), {
      ...settings,
      id: DEFAULT_SETTINGS_ID,
      updatedByUid: adminUid,
      updatedAt: serverTimestamp(),
    });
  },

  async fetchHistoricalComparablePrices(): Promise<number[]> {
    const db = getDbOrNull();
    if (!db) return [];
    try {
      const q = query(
        collection(db, 'quotations'),
        where('status', '==', 'accepted'),
        limit(25),
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => Number(d.data().totalPrice))
        .filter((v) => Number.isFinite(v) && v > 0);
    } catch {
      return [];
    }
  },

  async saveRouteCalculation(
    userId: string,
    result: Extract<RouteCalculationResult, { ok: true }>,
    refs: { shipmentId?: string | null; vehicleId?: string | null } = {},
  ): Promise<void> {
    const db = getDbOrNull();
    if (!db || result.routes.length === 0) return;
    const primary = result.routes[0]!;
    const ref = doc(collection(db, ROUTE_CALCS_COLLECTION));

    await setDoc(ref, {
      userId,
      shipmentId: refs.shipmentId ?? null,
      vehicleId: refs.vehicleId ?? null,
      routingProvider: result.routingProvider,
      originLabel: result.origin.displayName,
      destinationLabel: result.destination.displayName,
      originCoords: { lat: result.origin.lat, lon: result.origin.lon },
      destinationCoords: { lat: result.destination.lat, lon: result.destination.lon },
      distanceKm: primary.distanceKm,
      durationMinutes: primary.durationMinutes,
      alternativeCount: result.routes.length,
      warnings: result.warnings,
      createdAt: serverTimestamp(),
    });
  },

  async saveCostEstimate(
    userId: string,
    inputs: CostEstimationInput,
    estimate: CostEstimationResult,
    refs: { shipmentId?: string | null; vehicleId?: string | null } = {},
  ): Promise<void> {
    const db = getDbOrNull();
    if (!db) return;
    const ref = doc(collection(db, COST_ESTIMATES_COLLECTION));

    await setDoc(ref, {
      userId,
      shipmentId: refs.shipmentId ?? null,
      vehicleId: refs.vehicleId ?? null,
      inputs,
      totalEstimatedCost: estimate.totalEstimatedCost,
      costPerKm: estimate.costPerKm,
      costPerKg: estimate.costPerKg,
      fuelPriceSource: estimate.inputs.fuelPriceSource,
      fuelPriceUpdatedAt: estimate.inputs.fuelPriceUpdatedAt,
      createdAt: serverTimestamp(),
    });
  },

  async saveConsolidationSuggestion(
    userId: string,
    businessOwnerUids: string[],
    candidate: ConsolidationCandidate,
    vehicleId: string,
    providerUid?: string | null,
  ): Promise<void> {
    const db = getDbOrNull();
    if (!db) return;
    const ref = doc(collection(db, CONSOLIDATION_COLLECTION));

    await setDoc(ref, {
      userId,
      businessOwnerUids,
      providerUid: providerUid ?? null,
      shipmentIds: candidate.shipmentIds,
      shipmentCodes: candidate.shipmentCodes,
      vehicleId,
      totalWeightKg: candidate.totalWeightKg,
      compatibilityScore: candidate.compatibilityScore,
      consolidatedDistanceKm: candidate.consolidatedDistanceKm,
      additionalDistanceKm: candidate.additionalDistanceKm,
      consolidatedSharedCost: candidate.consolidatedSharedCost,
      potentialSavings: candidate.potentialSavings,
      approvalStatus: 'proposed',
      createdAt: serverTimestamp(),
    });
  },

  async saveReturnLoadOpportunity(
    providerUid: string,
    vehicleId: string,
    outboundOrigin: string,
    outboundDestination: string,
    opp: ReturnLoadOpportunity,
  ): Promise<void> {
    const db = getDbOrNull();
    if (!db) return;
    const ref = doc(collection(db, RETURN_LOADS_COLLECTION));

    await setDoc(ref, {
      providerUid,
      vehicleId,
      shipmentId: opp.shipmentId,
      shipmentCode: opp.shipmentCode,
      outboundOrigin,
      outboundDestination,
      returnDistanceKm: opp.returnWithCargoKm,
      additionalDistanceKm: opp.additionalDistanceKm,
      additionalOperatingCost: opp.additionalOperatingCost,
      createdAt: serverTimestamp(),
    });
  },

  async listRecentRouteCalculations(max = 20): Promise<SavedRouteCalculationDoc[]> {
    const db = getDbOrNull();
    if (!db) return [];
    const q = query(
      collection(db, ROUTE_CALCS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(max),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<SavedRouteCalculationDoc, 'id'>),
      id: d.id,
    }));
  },

  async listRecentCostEstimates(max = 20): Promise<SavedCostEstimateDoc[]> {
    const db = getDbOrNull();
    if (!db) return [];
    const q = query(
      collection(db, COST_ESTIMATES_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(max),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<SavedCostEstimateDoc, 'id'>),
      id: d.id,
    }));
  },

  async listConsolidationCount(): Promise<number> {
    const db = getDbOrNull();
    if (!db) return 0;
    const snap = await getDocs(query(collection(db, CONSOLIDATION_COLLECTION), limit(100)));
    return snap.size;
  },
};
