export interface RuralChallengeItem {
  id: string;
  code: string;
  title: string;
  contextTag: string;
  description: string;
}

export interface ConnectionLayerItem {
  id: string;
  step: string;
  side: 'business' | 'engine' | 'carrier';
  title: string;
  detail: string;
}

export interface MarketplaceLanePreview {
  id: string;
  corridorCode: string;
  routeLabel: string;
  cargoProfile: string;
  vehicleClass: string;
  dispatchWindow: string;
  quoteStructure: string;
}

export interface IntelligenceCapability {
  id: string;
  code: string;
  title: string;
  summary: string;
  constraintTag: string;
}

export interface TrackingStagePreview {
  id: string;
  step: string;
  title: string;
  actor: string;
  description: string;
}

export interface RoleBenefitGroup {
  id: 'business_owner' | 'transport_provider';
  eyebrow: string;
  title: string;
  summary: string;
  points: readonly string[];
  ctaLabel: string;
  ctaHref: string;
}
