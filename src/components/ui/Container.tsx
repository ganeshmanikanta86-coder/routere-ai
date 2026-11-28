import type { HTMLAttributes, ReactNode } from 'react';
import type { ContainerWidth } from '@/types';
import { cn } from '@/utils/cn';

interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  width?: ContainerWidth;
  children: ReactNode;
}

const WIDTH_CLASSES: Record<ContainerWidth, string> = {
  narrow: 'max-w-4xl',
  default: 'max-w-7xl',
  wide: 'max-w-[88rem]',
};

export function Container({
  width = 'default',
  className,
  children,
  ...props
}: ContainerProps) {
  return (
    <div
      className={cn('mx-auto w-full px-5 sm:px-8 lg:px-10', WIDTH_CLASSES[width], className)}
      {...props}
    >
      {children}
    </div>
  );
}
