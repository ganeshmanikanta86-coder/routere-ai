import { ROUTES } from '@/configuration/routes';
import type {
  ConnectionLayerItem,
  IntelligenceCapability,
  MarketplaceLanePreview,
  RoleBenefitGroup,
  RuralChallengeItem,
  TrackingStagePreview,
} from '@/types';

export const RURAL_CHALLENGES: readonly RuralChallengeItem[] = [
  {
    id: 'scattered-part-loads',
    code: 'CHALLENGE 01 · FRAGMENTATION',
    title: 'Small and mid-sized rural loads struggle to access scheduled trucks',
    contextTag: 'Mandis · FPOs · Rural MSMEs',
    description:
      'Farmer producer organisations, agro-processors, and town merchants often dispatch partial loads that cannot justify a full-truck charter, leaving goods delayed at village collection centres.',
  },
  {
    id: 'unmatched-return-legs',
    code: 'CHALLENGE 02 · EMPTY BACKHAULS',
    title: 'Inbound delivery vehicles return empty along district highways',
    contextTag: 'District Hubs · State Highways',
    description:
      'Trucks bringing consumer goods or agricultural inputs into semi-urban towns frequently travel back without return cargo because local shippers lack visibility into departing fleet capacity.',
  },
  {
    id: 'manual-rate-discovery',
    code: 'CHALLENGE 03 · OPAQUE QUOTES',
    title: 'Informal phone brokering creates inconsistent rates and zero tracking',
    contextTag: 'Multi-Tier Intermediaries',
    description:
      'Relying on fragmented phone calls makes comparing freight quotations difficult and leaves both senders and buyers without structured pickup confirmation or delivery milestones.',
  },
] as const;

export const MARKETPLACE_CONNECTION_FLOW: readonly ConnectionLayerItem[] = [
  {
    id: 'business-request',
    step: '01',
    side: 'business',
    title: 'Businesses submit shipment requirements',
    detail:
      'Enter pickup village or mandi, drop-off hub, commodity type, weight or pallet count, and required dispatch window.',
  },
  {
    id: 'corridor-matching',
    step: '02',
    side: 'engine',
    title: 'RuralRoute AI pairs corridors and quotations',
    detail:
      'Compatible partial loads along shared rural highways are matched with verified regional carriers so shippers can compare clear quotations.',
  },
  {
    id: 'carrier-execution',
    step: '03',
    side: 'carrier',
    title: 'Transport providers dispatch assigned drivers',
    detail:
      'Carriers confirm capacity, assign a commercial driver, and coordinate structured loading and hub handoffs.',
  },
] as const;

export const MARKETPLACE_PREVIEW_LANES: readonly MarketplaceLanePreview[] = [
  {
    id: 'lane-nashik-pune',
    corridorCode: 'SAMPLE-MH-04',
    routeLabel: 'Nashik Cluster -> Pune APMC',
    cargoProfile: 'Crated Produce · Ambient / Ventilated',
    vehicleClass: 'Light Commercial Vehicle (LCV)',
    dispatchWindow: 'Morning Window',
    quoteStructure: 'Shared Deck / Per-Kg Quote',
  },
  {
    id: 'lane-indore-bhopal',
    corridorCode: 'SAMPLE-MP-09',
    routeLabel: 'Dewas Mandi -> Bhopal Logistics Hub',
    cargoProfile: 'Bagged Grain & Pulses · Dry',
    vehicleClass: 'Medium Duty Truck (ICV)',
    dispatchWindow: 'Same-Day Departure',
    quoteStructure: 'Multi-Stop Corridor Rate',
  },
  {
    id: 'lane-guntur-vijayawada',
    corridorCode: 'SAMPLE-AP-12',
    routeLabel: 'Guntur Rural Yard -> Vijayawada Railhead',
    cargoProfile: 'Packaged Spices · Palletised',
    vehicleClass: 'Closed Body Cargo Truck',
    dispatchWindow: 'Scheduled Evening Leg',
    quoteStructure: 'Return-Leg Backhaul Rate',
  },
] as const;

export const INTELLIGENCE_CAPABILITIES: readonly IntelligenceCapability[] = [
  {
    id: 'load-consolidation',
    code: 'ROUTE INTEL · 01',
    title: 'Corridor-Based Load Consolidation',
    summary:
      'Clusters compatible shipments along shared state and district highways so multiple rural shippers share vehicle capacity without incompatible cargo mixing.',
    constraintTag: 'Weight & Volume Fit',
  },
  {
    id: 'stop-sequencing',
    code: 'ROUTE INTEL · 02',
    title: 'Practical Multi-Stop Pickup Sequencing',
    summary:
      'Orders farm-gate, mandi, and town-depot stops to minimise detours onto narrow feeder roads and simplify unloading order at destination hubs.',
    constraintTag: 'Feeder Road Geometry',
  },
  {
    id: 'return-leg-visibility',
    code: 'ROUTE INTEL · 03',
    title: 'Return-Leg Capacity Alignment',
    summary:
      'Surfaces scheduled inbound trucks nearing empty unloading so regional transport providers can quote outbound rural freight before leaving the district.',
    constraintTag: 'Backhaul Continuity',
  },
] as const;

export const TRACKING_STAGES_PREVIEW: readonly TrackingStagePreview[] = [
  {
    id: 'stage-manifest',
    step: '01',
    title: 'Manifest Registered',
    actor: 'Business Owner',
    description: 'Cargo details, pickup point, and consignee contact recorded under a tracking ID.',
  },
  {
    id: 'stage-carrier',
    step: '02',
    title: 'Quotation Confirmed',
    actor: 'Transport Provider',
    description: 'Carrier accepts booking, allocates vehicle capacity, and assigns an operator.',
  },
  {
    id: 'stage-pickup',
    step: '03',
    title: 'Origin Pickup Logged',
    actor: 'Driver',
    description: 'Loading verified at rural warehouse, mandi gate, or collection centre.',
  },
  {
    id: 'stage-transit',
    step: '04',
    title: 'Corridor Transit Milestones',
    actor: 'Route Dispatch',
    description: 'Checkpoint progress updated along highway corridors toward destination hub.',
  },
  {
    id: 'stage-pod',
    step: '05',
    title: 'Delivery Confirmed',
    actor: 'Consignee & Driver',
    description: 'Final handoff verified with digital proof of delivery and settlement readiness.',
  },
] as const;

export const ROLE_BENEFIT_GROUPS: readonly RoleBenefitGroup[] = [
  {
    id: 'business_owner',
    eyebrow: 'FOR RURAL & SEMI-URBAN BUSINESSES',
    title: 'Compare transparent quotes and ship without full-truck waste.',
    summary:
      'Built for agricultural cooperatives, food processors, input distributors, and regional wholesalers moving freight between rural clusters and urban markets.',
    points: [
      'Request and compare structured freight quotations in one place',
      'Consolidate partial shipments onto scheduled corridor departures',
      'Maintain clear dispatch records and shipment tracking IDs for buyers',
    ],
    ctaLabel: 'Register as Business Owner',
    ctaHref: `${ROUTES.REGISTER}?role=business_owner`,
  },
  {
    id: 'transport_provider',
    eyebrow: 'FOR TRANSPORT PROVIDERS & FLEETS',
    title: 'Fill empty return legs and coordinate drivers cleanly.',
    summary:
      'Designed for regional truck owners, fleet managers, and commercial transport operators serving district routes and state highway corridors.',
    points: [
      'Publish corridor availability and quote on compatible nearby cargo',
      'Reduce unbooked return trips after completing inbound town deliveries',
      'Assign drivers to structured multi-stop pickup sequences without phone chaos',
    ],
    ctaLabel: 'List Your Fleet',
    ctaHref: `${ROUTES.REGISTER}?role=transport_provider`,
  },
] as const;
