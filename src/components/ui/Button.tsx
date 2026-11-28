import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ButtonSize, ButtonVariant } from '@/types';
import { cn } from '@/utils/cn';

interface BaseButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
}

type ButtonAsButton = BaseButtonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseButtonProps> & {
    to?: never;
  };

type ButtonAsLink = BaseButtonProps & {
  to: string;
  'aria-label'?: string;
};

export type ButtonProps = ButtonAsButton | ButtonAsLink;

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-forest text-ivory hover:bg-forest-deep border border-forest shadow-xs',
  secondary:
    'bg-sand-light text-forest border border-hairline hover:border-forest/40 hover:bg-ivory',
  accent:
    'bg-terracotta text-ivory border border-terracotta hover:bg-terracotta-hover shadow-xs',
  outline:
    'bg-transparent text-current border border-current/25 hover:border-current/60 hover:bg-current/5',
  ghost:
    'bg-transparent text-charcoal border border-transparent hover:bg-charcoal/5',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-md',
  md: 'h-11 px-5 text-sm gap-2 rounded-md',
  lg: 'h-12 px-6 text-base gap-2.5 rounded-md',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  className,
  children,
  ...rest
}: ButtonProps) {
  const classes = cn(
    'inline-flex items-center justify-center font-medium tracking-tight transition-colors duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed select-none whitespace-nowrap',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth && 'w-full',
    className,
  );

  const content = (
    <>
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : leftIcon}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </>
  );

  if ('to' in rest && typeof rest.to === 'string') {
    const { to, ...linkProps } = rest;
    return (
      <Link to={to} className={classes} {...linkProps}>
        {content}
      </Link>
    );
  }

  const { type = 'button', disabled, ...buttonProps } = rest as ButtonAsButton;
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={classes}
      {...buttonProps}
    >
      {content}
    </button>
  );
}
