import type { ReactNode } from 'react';
import { AlertCircle, Info, ShieldAlert } from 'lucide-react';
import { cn } from '@/utils/cn';

type AlertTone = 'info' | 'warning' | 'error';

interface AlertBannerProps {
  tone?: AlertTone;
  title: string;
  children: ReactNode;
  className?: string;
}

const TONE_STYLES: Record<AlertTone, string> = {
  info: 'border-forest/25 bg-forest/5 text-forest',
  warning: 'border-terracotta/40 bg-terracotta-soft/50 text-charcoal',
  error: 'border-terracotta-hover/50 bg-terracotta-soft/70 text-charcoal',
};

export function AlertBanner({
  tone = 'info',
  title,
  children,
  className,
}: AlertBannerProps) {
  const Icon = tone === 'error' ? AlertCircle : tone === 'warning' ? ShieldAlert : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('rounded-md border p-4 text-sm', TONE_STYLES[tone], className)}
    >
      <div className="flex items-start gap-3">
        <Icon
          className={cn(
            'mt-0.5 h-4 w-4 shrink-0',
            tone === 'info' ? 'text-forest' : 'text-terracotta-hover',
          )}
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-semibold leading-snug text-charcoal">{title}</p>
          <div className="text-xs leading-relaxed text-charcoal-muted">{children}</div>
        </div>
      </div>
    </div>
  );
}
