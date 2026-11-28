import { useId, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  helperText?: string;
  error?: string | null;
}

export function Textarea({
  label,
  helperText,
  error,
  id,
  rows = 3,
  className,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const helperId = `${textareaId}-helper`;
  const errorId = `${textareaId}-error`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={textareaId} className="block text-sm font-medium text-charcoal">
        {label}
        {props.required && (
          <span className="ml-1 text-terracotta" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <textarea
        id={textareaId}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : helperText ? helperId : undefined}
        className={cn(
          'block w-full rounded-md border bg-ivory px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/60 transition-colors duration-150',
          'focus:border-forest focus:outline-none focus:ring-2 focus:ring-terracotta/30',
          error ? 'border-terracotta-hover bg-terracotta-soft/20' : 'border-hairline',
          className,
        )}
        {...props}
      />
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
