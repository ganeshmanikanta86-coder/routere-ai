import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  LANGUAGE_META,
  normalizeSupportedLanguage,
  SUPPORTED_LANGUAGES,
} from '@/configuration/i18n';
import { useAuth } from '@/hooks';
import type { SupportedLanguage } from '@/types';
import { cn } from '@/utils/cn';

interface LanguageSwitcherProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

export function LanguageSwitcher({
  variant = 'light',
  compact = false,
  className,
}: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation();
  const { syncPreferredLanguage } = useAuth();
  const activeLanguage = normalizeSupportedLanguage(i18n.resolvedLanguage ?? i18n.language);

  const handleLanguageChange = (language: SupportedLanguage) => {
    void syncPreferredLanguage(language);
  };

  return (
    <div
      role="group"
      aria-label={t('common.selectLanguage')}
      className={cn(
        'inline-flex items-center gap-1 rounded-md border p-0.5',
        variant === 'dark'
          ? 'border-white/20 bg-forest-deep/70 text-sand'
          : 'border-hairline bg-sand-light text-charcoal',
        className,
      )}
    >
      <Globe
        className={cn(
          'ml-1.5 h-3.5 w-3.5 shrink-0',
          variant === 'dark' ? 'text-terracotta' : 'text-forest',
        )}
        aria-hidden="true"
      />
      {SUPPORTED_LANGUAGES.map((code) => {
        const meta = LANGUAGE_META[code];
        const isActive = activeLanguage === code;

        return (
          <button
            key={code}
            type="button"
            onClick={() => handleLanguageChange(code)}
            aria-pressed={isActive}
            title={meta.nativeLabel}
            className={cn(
              'rounded-sm px-2 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
              isActive
                ? 'bg-forest text-white'
                : variant === 'dark'
                  ? 'text-sand/80 hover:bg-white/10 hover:text-white'
                  : 'text-charcoal-muted hover:bg-white hover:text-forest',
            )}
          >
            {compact ? meta.shortLabel : meta.nativeLabel}
          </button>
        );
      })}
    </div>
  );
}
