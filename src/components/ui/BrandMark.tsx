import type { SVGProps } from 'react';
import { cn } from '@/utils/cn';

interface BrandMarkProps extends SVGProps<SVGSVGElement> {
  tone?: 'dark' | 'light';
}

export function BrandMark({ tone = 'dark', className, ...props }: BrandMarkProps) {
  const frameStroke = tone === 'light' ? '#E8E4D8' : '#183D35';
  const routeStroke = tone === 'light' ? '#E8E4D8' : '#183D35';

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn('h-9 w-9 shrink-0', className)}
      {...props}
    >
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="7"
        stroke={frameStroke}
        strokeWidth="1.75"
      />
      <path
        d="M9 24.5C9 18.5 14 17.5 18 17.5C22 17.5 27 16.5 27 10.5"
        stroke={routeStroke}
        strokeWidth="2.25"
        strokeLinecap="round"
      />
      <circle cx="9" cy="24.5" r="2.75" fill="#D97745" />
      <circle cx="18" cy="17.5" r="2.25" fill={routeStroke} />
      <circle cx="27" cy="10.5" r="2.75" fill="#D97745" />
    </svg>
  );
}
