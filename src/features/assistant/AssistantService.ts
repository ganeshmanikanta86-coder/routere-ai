import { getFirebaseAuth } from '@/config/firebase';
import { env } from '@/configuration/env';
import i18n, { LANGUAGE_META } from '@/configuration/i18n';
import type { AssistantQueryRequest, AssistantQueryResponse } from './AssistantTypes';

export interface BackendHealthStatus {
  ok: boolean;
  geminiReachable: boolean;
  model?: string;
  error?: string;
}

/**
 * Gemini AI Logistics Assistant client service.
 *
 * Security principle:
 * - No Gemini API keys exist in frontend source code or VITE_* variables.
 * - Requires an active Firebase Authentication session before any request.
 * - Never claims GEMINI LIVE unless the backend health probe AND Gemini check succeed.
 */
export const AssistantService = {
  isBackendConfigured(): boolean {
    return Boolean(env.apiBaseUrl);
  },

  async checkBackendHealth(forceRefresh = false): Promise<BackendHealthStatus> {
    if (!env.apiBaseUrl) {
      return {
        ok: false,
        geminiReachable: false,
        error: 'VITE_API_BASE_URL is not configured.',
      };
    }

    try {
      const baseUrl = env.apiBaseUrl.replace(/\/+$/, '').replace(/\/logisticsAssistant$/, '');
      const healthUrl = `${baseUrl}/health${forceRefresh ? '?refresh=1' : ''}`;
      const response = await fetch(healthUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(10000),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        geminiReachable?: boolean;
        model?: string;
        error?: string;
      };

      const isHealthy = response.ok && payload.ok === true && payload.geminiReachable === true;
      return {
        ok: isHealthy,
        geminiReachable: Boolean(payload.geminiReachable && isHealthy),
        model: payload.model,
        error: isHealthy ? undefined : payload.error || `Backend health HTTP ${response.status}`,
      };
    } catch (err) {
      return {
        ok: false,
        geminiReachable: false,
        error: err instanceof Error ? err.message : 'Unable to reach backend health endpoint.',
      };
    }
  },

  async sendQuery(request: AssistantQueryRequest): Promise<AssistantQueryResponse> {
    const auth = getFirebaseAuth();
    const currentUser = auth?.currentUser;
    if (!currentUser) {
      return {
        status: 'AUTH_REQUIRED',
        message: i18n.t('assistant.authRequiredMessage', { lng: request.language }),
        language: request.language,
      };
    }

    if (!env.apiBaseUrl) {
      const languageName = LANGUAGE_META[request.language].nativeLabel;
      return {
        status: 'PREVIEW_ONLY',
        message: i18n.t('assistant.previewResponse', {
          lng: request.language,
          query: request.query,
          language: languageName,
        }),
        language: request.language,
      };
    }

    try {
      const idToken = await currentUser.getIdToken();
      const baseUrl = env.apiBaseUrl.replace(/\/+$/, '');
      const endpoint = baseUrl.endsWith('/logisticsAssistant')
        ? baseUrl
        : `${baseUrl}/logisticsAssistant`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          query: request.query,
          language: request.language,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        toolsUsed?: string[];
      };

      if (response.status === 401) {
        return {
          status: 'AUTH_REQUIRED',
          message:
            payload.error ||
            i18n.t('assistant.authRequiredMessage', { lng: request.language }),
          language: request.language,
        };
      }

      if (response.status === 403) {
        return {
          status: 'FORBIDDEN',
          message:
            payload.error ||
            i18n.t('assistant.forbiddenMessage', { lng: request.language }),
          language: request.language,
        };
      }

      if (!response.ok || !payload.ok) {
        return {
          status: 'BACKEND_ERROR',
          message:
            payload.error ||
            i18n.t('assistant.backendErrorMessage', { lng: request.language }),
          language: request.language,
        };
      }

      return {
        status: 'BACKEND_READY',
        message: payload.message ?? '',
        language: request.language,
        toolsUsed: payload.toolsUsed,
      };
    } catch {
      return {
        status: 'BACKEND_ERROR',
        message: i18n.t('assistant.backendErrorMessage', { lng: request.language }),
        language: request.language,
      };
    }
  },
};
