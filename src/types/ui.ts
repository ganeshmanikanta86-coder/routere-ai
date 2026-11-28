export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export type BadgeVariant = 'forest' | 'sand' | 'terracotta' | 'charcoal' | 'outline';

export type ContainerWidth = 'default' | 'narrow' | 'wide';

export type SectionTone = 'sand' | 'ivory' | 'forest' | 'charcoal';

export interface NavLinkItem {
  label: string;
  href: string;
  isSectionAnchor?: boolean;
}

export interface FooterColumn {
  title: string;
  links: readonly NavLinkItem[];
}
