import { Building2, CheckCircle2, SteeringWheel, Truck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PUBLIC_USER_ROLES } from '@/constants/roles';
import type { PublicUserRole } from '@/types';
import { cn } from '@/utils/cn';

interface RoleSelectorProps {
  value: PublicUserRole;
  onChange: (role: PublicUserRole) => void;
  compact?: boolean;
}

const ROLE_ICONS: Record<PublicUserRole, typeof Building2> = {
  BUSINESS_OWNER: Building2,
  TRANSPORT_PROVIDER: Truck,
  DRIVER: SteeringWheel,
};

export function RoleSelector({ value, onChange, compact = false }: RoleSelectorProps) {
  const { t } = useTranslation();

  return (
    <fieldset className="space-y-2.5">
      <legend className="text-sm font-semibold text-forest">
        {t('roles.selectorLegend')}
      </legend>

      <div
        role="radiogroup"
        aria-label={t('roles.selectorLegend')}
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
      >
        {PUBLIC_USER_ROLES.map((role) => {
          const isSelected = value === role.id;
          const Icon = ROLE_ICONS[role.id];

          return (
            <button
              key={role.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(role.id)}
              className={cn(
                'group relative flex flex-col items-start rounded-lg border p-3.5 text-left transition-all duration-150 cursor-pointer',
                isSelected
                  ? 'border-forest bg-forest text-ivory shadow-xs'
                  : 'border-hairline bg-ivory text-charcoal hover:border-forest/50 hover:bg-sand-light',
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-md',
                    isSelected ? 'bg-white/15 text-terracotta' : 'bg-sand text-forest',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                {isSelected && (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-terracotta"
                    aria-hidden="true"
                  />
                )}
              </div>

              <span
                className={cn(
                  'mt-3 font-display text-sm font-bold leading-snug',
                  isSelected ? 'text-ivory' : 'text-forest',
                )}
              >
                {t(role.labelKey)}
              </span>

              {!compact && (
                <span
                  className={cn(
                    'mt-1 text-xs leading-relaxed',
                    isSelected ? 'text-sand/80' : 'text-charcoal-muted',
                  )}
                >
                  {t(role.taglineKey)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
