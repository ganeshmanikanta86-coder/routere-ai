import { useEffect, useState } from 'react';
import { Lock, MessageSquareText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/configuration/routes';
import { useAuth } from '@/hooks';
import { AssistantService } from './AssistantService';
import { ChatWindow } from './ChatWindow';

export function AssistantButton() {
  const { t } = useTranslation();
  const { firebaseUser, profile, isInitializing } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isAuthenticatedUser = Boolean(firebaseUser && profile);
  const hasBackendUrl = AssistantService.isBackendConfigured();
  const [liveHealthy, setLiveHealthy] = useState(false);

  const autoOpenRequested = Boolean(
    isAuthenticatedUser &&
      (location.state as { openAssistant?: boolean } | null)?.openAssistant,
  );
  const [manualOpenAtRoute, setManualOpenAtRoute] = useState<string | null>(null);
  const [manualClosedAtRoute, setManualClosedAtRoute] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticatedUser || !hasBackendUrl) {
      return;
    }

    let active = true;
    async function verifyHealth() {
      const status = await AssistantService.checkBackendHealth();
      if (active) {
        setLiveHealthy(status.ok && status.geminiReachable);
      }
    }

    void verifyHealth();
    return () => {
      active = false;
    };
  }, [isAuthenticatedUser, hasBackendUrl]);

  const isLiveVerified = isAuthenticatedUser && hasBackendUrl && liveHealthy;

  const routeKey = `${location.pathname}${location.search}${location.hash}`;
  const isOpen =
    isAuthenticatedUser &&
    (manualOpenAtRoute === routeKey ||
      (autoOpenRequested && manualClosedAtRoute !== routeKey));

  const statusBadgeLabel = !isAuthenticatedUser
    ? t('assistant.signInRequiredTag')
    : isLiveVerified
      ? t('assistant.liveTag')
      : t('assistant.previewTag');

  const handleToggle = () => {
    if (isInitializing) return;

    if (!isAuthenticatedUser) {
      navigate(ROUTES.LOGIN, {
        state: {
          from: {
            pathname: location.pathname,
            search: location.search,
            hash: location.hash,
          },
          openAssistant: true,
        },
      });
      return;
    }

    if (isOpen) {
      setManualOpenAtRoute(null);
      setManualClosedAtRoute(routeKey);
    } else {
      setManualClosedAtRoute(null);
      setManualOpenAtRoute(routeKey);
    }
  };

  return (
    <>
      {isOpen && isAuthenticatedUser && (
        <ChatWindow
          initialLiveVerified={isLiveVerified}
          onHealthChange={setLiveHealthy}
          onClose={() => {
            setManualOpenAtRoute(null);
            setManualClosedAtRoute(routeKey);
          }}
        />
      )}

      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-label={t('assistant.buttonLabel')}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-md border border-white/20 bg-forest px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-forest-deep transition-colors cursor-pointer sm:right-6"
      >
        {isAuthenticatedUser ? (
          <MessageSquareText className="h-4 w-4 text-terracotta" aria-hidden="true" />
        ) : (
          <Lock className="h-4 w-4 text-terracotta" aria-hidden="true" />
        )}
        <span>{t('assistant.buttonLabel')}</span>
        <span className="rounded-sm bg-terracotta px-1.5 py-0.5 font-mono-data text-[10px] uppercase tracking-wider text-white">
          {statusBadgeLabel}
        </span>
      </button>
    </>
  );
}
