import type { HTMLAttributes, ReactNode } from 'react';
import type { SectionTone } from '@/types';
import { cn } from '@/utils/cn';

interface SectionProps extends HTMLAttributes<HTMLElement> {
  tone?: SectionTone;
  bordered?: boolean;
  children: ReactNode;
}

const TONE_CLASSES: Record<SectionTone, string> = {
  sand: 'bg-sand text-charcoal',
  ivory: 'bg-ivory text-charcoal',
  forest: 'bg-forest text-sand',
  charcoal: 'bg-charcoal text-sand',
};

export function Section({
  tone = 'sand',
  bordered = true,
  className,
  children,
  ...props
}: SectionProps) {
  return (
    <section
      className={cn(
        'py-16 sm:py-20 lg:py-24',
        TONE_CLASSES[tone],
        bordered &&
          (tone === 'forest' || tone === 'charcoal'
            ? 'border-b border-white/10'
            : 'border-b border-hairline'),
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}
