import { useEffect, useState, type FormEvent } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { normalizeSupportedLanguage } from '@/configuration/i18n';
import { useAuth } from '@/hooks';
import { AssistantService } from './AssistantService';
import type { AssistantMessage } from './AssistantTypes';
import { ChatMessage } from './ChatMessage';
import { QuickActions } from './QuickActions';

interface ChatWindowProps {
  onClose: () => void;
  initialLiveVerified?: boolean;
  onHealthChange?: (healthy: boolean) => void;
}

function getTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ChatWindow({
  onClose,
  initialLiveVerified = false,
  onHealthChange,
}: ChatWindowProps) {
  const { t, i18n } = useTranslation();
  const { firebaseUser, profile } = useAuth();
  const activeLanguage = normalizeSupportedLanguage(i18n.resolvedLanguage ?? i18n.language);
  const hasBackendUrl = AssistantService.isBackendConfigured();

  const [liveVerified, setLiveVerified] = useState(initialLiveVerified);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (!firebaseUser || !profile || !hasBackendUrl) {
      return;
    }

    let active = true;
    async function refreshHealth() {
      const health = await AssistantService.checkBackendHealth();
      if (!active) return;
      const healthy = health.ok && health.geminiReachable;
      setLiveVerified(healthy);
      onHealthChange?.(healthy);
    }

    void refreshHealth();
    return () => {
      active = false;
    };
  }, [firebaseUser, profile, hasBackendUrl, onHealthChange]);

  if (!firebaseUser || !profile) {
    return null;
  }

  const isLive = hasBackendUrl && liveVerified;

  const welcomeMessage: AssistantMessage = {
    id: 'welcome',
    sender: 'assistant',
    content: isLive ? t('assistant.connectedWelcomeMessage') : t('assistant.welcomeMessage'),
    timestamp: isLive ? t('assistant.liveTag') : t('assistant.previewTag'),
    isPreviewOnly: !isLive,
  };

  const submitPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isSending) return;

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      content: trimmed,
      timestamp: getTimeLabel(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsSending(true);

    try {
      const response = await AssistantService.sendQuery({
        query: trimmed,
        language: activeLanguage,
      });

      if (response.status === 'BACKEND_READY') {
        setLiveVerified(true);
        onHealthChange?.(true);
      } else if (response.status === 'BACKEND_ERROR' || response.status === 'PREVIEW_ONLY') {
        setLiveVerified(false);
        onHealthChange?.(false);
      }

      const assistantMsg: AssistantMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        content: response.message,
        timestamp: getTimeLabel(),
        toolsUsed: response.toolsUsed,
        isPreviewOnly: response.status === 'PREVIEW_ONLY',
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitPrompt(inputValue);
  };

  return (
    <section
      role="dialog"
      aria-label={t('assistant.windowTitle')}
      className="fixed bottom-20 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-lg border border-hairline bg-white shadow-xl sm:right-6"
    >
      <header className="flex items-start justify-between gap-3 bg-forest px-4 py-3.5 text-white">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-terracotta" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold">{t('assistant.windowTitle')}</h2>
            <span className="rounded-sm bg-terracotta px-1.5 py-0.5 font-mono-data text-[10px] font-semibold uppercase text-white">
              {isLive ? t('assistant.liveTag') : t('assistant.previewTag')}
            </span>
          </div>
          <p className="font-mono-data text-[11px] text-sand/80">
            {t('assistant.windowSubtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t('assistant.closeLabel')}
          className="rounded-sm p-1 text-sand/80 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="border-b border-hairline bg-terracotta-soft/45 px-4 py-2.5 text-[11px] leading-relaxed text-charcoal">
        {isLive ? t('assistant.connectedDisclaimer') : t('assistant.disclaimer')}
      </div>

      <div className="max-h-72 space-y-3 overflow-y-auto bg-white p-4">
        <ChatMessage message={welcomeMessage} />
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} />
        ))}
      </div>

      <QuickActions onSelect={(prompt) => void submitPrompt(prompt)} disabled={isSending} />

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-hairline bg-white p-3"
      >
        <label htmlFor="assistant-chat-input" className="sr-only">
          {t('assistant.inputPlaceholder')}
        </label>
        <input
          id="assistant-chat-input"
          type="text"
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
          placeholder={t('assistant.inputPlaceholder')}
          className="h-10 flex-1 rounded-md border border-hairline bg-sand-light/60 px-3 text-xs text-charcoal focus:border-forest focus:bg-white focus:outline-none sm:text-sm"
        />
        <button
          type="submit"
          disabled={isSending || !inputValue.trim()}
          aria-label={t('assistant.sendLabel')}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-forest text-white hover:bg-forest-deep disabled:opacity-50 cursor-pointer"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
