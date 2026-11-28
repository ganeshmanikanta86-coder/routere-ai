import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

type StatusDomain = 'shipment' | 'quotation' | 'booking' | 'verification' | 'vehicle';

interface StatusBadgeProps {
  domain: StatusDomain;
  status: string;
  className?: string;
}

const TONE_MAP: Record<string, string> = {
  draft: 'bg-sand text-charcoal-muted border-hairline',
  open: 'bg-forest/10 text-forest border-forest/25',
  quotation_received: 'bg-terracotta/15 text-terracotta-hover border-terracotta/35',
  booked: 'bg-forest text-white border-forest',
  confirmed: 'bg-forest text-white border-forest',
  provider_assigned: 'bg-forest-muted text-white border-forest-muted',
  picked_up: 'bg-terracotta text-white border-terracotta',
  in_transit: 'bg-terracotta text-white border-terracotta',
  delivered: 'bg-forest-deep text-sand border-forest-deep',
  cancelled: 'bg-charcoal/10 text-charcoal-muted border-hairline',
  pending: 'bg-terracotta/15 text-terracotta-hover border-terracotta/35',
  accepted: 'bg-forest text-white border-forest',
  verified: 'bg-forest text-white border-forest',
  rejected: 'bg-terracotta-soft text-terracotta-hover border-terracotta/40',
  withdrawn: 'bg-charcoal/10 text-charcoal-muted border-hairline',
  available: 'bg-forest/10 text-forest border-forest/25',
  assigned: 'bg-terracotta/15 text-terracotta-hover border-terracotta/35',
  maintenance: 'bg-sand text-charcoal border-hairline',
  inactive: 'bg-charcoal/10 text-charcoal-muted border-hairline',
};

export function StatusBadge({ domain, status, className }: StatusBadgeProps) {
  const { t } = useTranslation();
  const toneClass = TONE_MAP[status] ?? 'bg-sand text-charcoal border-hairline';

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border px-2 py-0.5 font-mono-data text-[11px] font-medium uppercase tracking-wider whitespace-nowrap',
        toneClass,
        className,
      )}
    >
      {t(`marketplace.statuses.${domain}.${status}`, { defaultValue: status })}
    </span>
  );
}
