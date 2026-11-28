import { LANDING_SECTION_IDS, ROUTES } from '@/configuration/routes';
import type { FooterColumn, NavLinkItem } from '@/types';

export const PRIMARY_NAV_LINKS: readonly NavLinkItem[] = [
  { label: 'Home', href: ROUTES.HOME, isSectionAnchor: false },
  { label: 'Marketplace', href: `/#${LANDING_SECTION_IDS.MARKETPLACE}`, isSectionAnchor: true },
  { label: 'How It Works', href: `/#${LANDING_SECTION_IDS.HOW_IT_WORKS}`, isSectionAnchor: true },
  { label: 'Intelligence', href: `/#${LANDING_SECTION_IDS.INTELLIGENCE}`, isSectionAnchor: true },
  { label: 'About', href: `/#${LANDING_SECTION_IDS.ABOUT}`, isSectionAnchor: true },
] as const;

export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    title: 'Marketplace',
    links: [
      { label: 'Rural Logistics Challenges', href: `/#${LANDING_SECTION_IDS.CHALLENGES}`, isSectionAnchor: true },
      { label: 'How It Works', href: `/#${LANDING_SECTION_IDS.HOW_IT_WORKS}`, isSectionAnchor: true },
      { label: 'Corridor Preview', href: `/#${LANDING_SECTION_IDS.MARKETPLACE}`, isSectionAnchor: true },
      { label: 'Route Intelligence', href: `/#${LANDING_SECTION_IDS.INTELLIGENCE}`, isSectionAnchor: true },
    ],
  },
  {
    title: 'Participants',
    links: [
      { label: 'Business Owners', href: `${ROUTES.REGISTER}?role=business_owner` },
      { label: 'Transport Providers', href: `${ROUTES.REGISTER}?role=transport_provider` },
      { label: 'Drivers', href: `${ROUTES.REGISTER}?role=driver` },
      { label: 'Track Shipment', href: ROUTES.TRACK },
    ],
  },
  {
    title: 'Access',
    links: [
      { label: 'Platform Benefits', href: `/#${LANDING_SECTION_IDS.BENEFITS}`, isSectionAnchor: true },
      { label: 'About RuralRoute AI', href: `/#${LANDING_SECTION_IDS.ABOUT}`, isSectionAnchor: true },
      { label: 'Sign In', href: ROUTES.LOGIN },
      { label: 'Get Started', href: ROUTES.REGISTER },
    ],
  },
] as const;
