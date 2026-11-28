import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/utils/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string | null;
  leftIcon?: ReactNode;
}

export function Input({
  label,
  helperText,
  error,
  leftIcon,
  type = 'text',
  id,
  className,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const [showPassword, setShowPassword] = useState(false);

  const isPasswordField = type === 'password';
  const effectiveType = isPasswordField && showPassword ? 'text' : type;

  const describedBy = [
    error ? errorId : null,
    helperText ? helperId : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-charcoal"
      >
        {label}
        {props.required && (
          <span className="ml-1 text-terracotta" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <div className="relative">
        {leftIcon && (
          <span
            className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-charcoal-muted"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}

        <input
          id={inputId}
          type={effectiveType}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          className={cn(
            'block w-full rounded-md border bg-ivory px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 transition-colors duration-150',
            'focus:border-forest focus:outline-none focus:ring-2 focus:ring-terracotta/30',
            Boolean(leftIcon) && 'pl-10',
            isPasswordField && 'pr-10',
            error ? 'border-terracotta-hover bg-terracotta-soft/20' : 'border-hairline',
            className,
          )}
          {...props}
        />

        {isPasswordField && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-2.5 flex items-center px-1 text-charcoal-muted hover:text-forest cursor-pointer"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-terracotta-hover">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={helperId} className="text-xs text-charcoal-muted">
          {helperText}
        </p>
      )}
    </div>
  );
}
