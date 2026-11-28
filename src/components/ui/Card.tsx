import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

type CardSurface = 'ivory' | 'sand' | 'forest' | 'charcoal';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  surface?: CardSurface;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const SURFACE_CLASSES: Record<CardSurface, string> = {
  ivory: 'bg-ivory text-charcoal border-hairline',
  sand: 'bg-sand-light text-charcoal border-hairline',
  forest: 'bg-forest-deep text-sand border-white/15',
  charcoal: 'bg-charcoal text-sand border-white/15',
};

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

export function Card({
  surface = 'ivory',
  padding = 'md',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border',
        SURFACE_CLASSES[surface],
        PADDING_CLASSES[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
