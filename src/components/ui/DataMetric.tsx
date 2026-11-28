import { cn } from '@/utils/cn';

interface DataMetricProps {
  code?: string;
  value: string;
  label: string;
  context?: string;
  tone?: 'light' | 'dark';
  className?: string;
}

export function DataMetric({
  code,
  value,
  label,
  context,
  tone = 'light',
  className,
}: DataMetricProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1.5 border-l-2 pl-4',
        tone === 'dark' ? 'border-terracotta' : 'border-forest',
        className,
      )}
    >
      {code && (
        <span
          className={cn(
            'font-mono-data text-[11px] uppercase tracking-widest',
            tone === 'dark' ? 'text-terracotta' : 'text-terracotta-hover',
          )}
        >
          {code}
        </span>
      )}
      <span
        className={cn(
          'font-mono-data text-2xl font-semibold tracking-tight sm:text-3xl',
          tone === 'dark' ? 'text-ivory' : 'text-forest',
        )}
      >
        {value}
      </span>
      <span
        className={cn(
          'text-sm font-semibold',
          tone === 'dark' ? 'text-sand' : 'text-charcoal',
        )}
      >
        {label}
      </span>
      {context && (
        <span
          className={cn(
            'text-xs leading-relaxed',
            tone === 'dark' ? 'text-sand/70' : 'text-charcoal-muted',
          )}
        >
          {context}
        </span>
      )}
    </div>
  );
}
