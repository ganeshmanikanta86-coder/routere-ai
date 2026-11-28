import { useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: readonly SelectOption[];
  helperText?: string;
  error?: string | null;
}

export function Select({
  label,
  options,
  helperText,
  error,
  id,
  className,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;
  const helperId = `${selectId}-helper`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={selectId} className="block text-sm font-medium text-charcoal">
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={cn(
            'block w-full appearance-none rounded-md border bg-ivory px-3.5 py-2.5 pr-10 text-sm text-charcoal transition-colors',
            'focus:border-forest focus:outline-none focus:ring-2 focus:ring-terracotta/30',
            error ? 'border-terracotta-hover' : 'border-hairline',
            className,
          )}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted"
          aria-hidden="true"
        />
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
