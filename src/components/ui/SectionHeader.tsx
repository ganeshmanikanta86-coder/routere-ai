import type { ReactNode } from 'react';
import { Badge } from './Badge';
import type { BadgeVariant } from '@/types';
import { cn } from '@/utils/cn';

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  tone?: 'light' | 'dark';
  badgeVariant?: BadgeVariant;
  aside?: ReactNode;
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = 'left',
  tone = 'light',
  badgeVariant,
  aside,
  className,
}: SectionHeaderProps) {
  const isCentered = align === 'center';
  const resolvedBadgeVariant = badgeVariant ?? (tone === 'dark' ? 'outline' : 'forest');

  return (
    <div
      className={cn(
        'flex flex-col gap-5',
        !isCentered && aside ? 'lg:flex-row lg:items-end lg:justify-between' : '',
        isCentered ? 'mx-auto max-w-2xl text-center items-center' : 'max-w-3xl',
        className,
      )}
    >
      <div className={cn('space-y-3.5', isCentered && 'flex flex-col items-center')}>
        <Badge
          variant={resolvedBadgeVariant}
          className={tone === 'dark' ? 'text-terracotta border-terracotta/50' : undefined}
        >
          {eyebrow}
        </Badge>
        <h2
          className={cn(
            'text-3xl font-bold tracking-tight sm:text-4xl lg:leading-[1.12]',
            tone === 'dark' ? 'text-ivory' : 'text-forest',
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              'text-base leading-relaxed sm:text-lg',
              tone === 'dark' ? 'text-sand/80' : 'text-charcoal-muted',
            )}
          >
            {description}
          </p>
        )}
      </div>
      {aside && <div className="shrink-0">{aside}</div>}
    </div>
  );
}
