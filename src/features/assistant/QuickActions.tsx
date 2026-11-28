import { useTranslation } from 'react-i18next';
import type { AssistantQuickAction } from './AssistantTypes';

interface QuickActionsProps {
  onSelect: (prompt: string) => void;
  disabled?: boolean;
}

export function QuickActions({ onSelect, disabled = false }: QuickActionsProps) {
  const { t } = useTranslation();
  const actions = t('assistant.quickActions', { returnObjects: true }) as AssistantQuickAction[];

  if (!Array.isArray(actions) || actions.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2 border-t border-hairline bg-ivory px-4 py-3">
      <p className="font-mono-data text-[10px] font-semibold uppercase tracking-widest text-charcoal-muted">
        {t('assistant.quickActionsTitle')}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(action.prompt)}
            className="rounded-sm border border-hairline bg-white px-2.5 py-1 text-xs font-medium text-forest hover:border-forest hover:bg-sand-light transition-colors cursor-pointer disabled:opacity-60"
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}
