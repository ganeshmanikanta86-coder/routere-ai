import type { HTMLAttributes, ReactNode } from 'react';
import type { BadgeVariant } from '@/types';
import { cn } from '@/utils/cn';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  mono?: boolean;
  children: ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  forest: 'bg-forest/10 text-forest border-forest/20',
  sand: 'bg-sand text-charcoal border-hairline',
  terracotta: 'bg-terracotta/15 text-terracotta-hover border-terracotta/30',
  charcoal: 'bg-charcoal text-sand border-charcoal',
  outline: 'bg-transparent text-current border-current/30',
};

export function Badge({
  variant = 'forest',
  mono = true,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium uppercase tracking-wider',
        mono && 'font-mono-data',
        BADGE_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
