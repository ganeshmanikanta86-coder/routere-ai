import { GoogleGenAI, type Content } from '@google/genai';
import {
  executeGeminiTool,
  getToolDeclarationsForRole,
  isToolAllowedForRole,
  isToolKnown,
  type CallerContext,
  type FirestoreLike,
} from './geminiTools.js';

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;
const rateBuckets = new Map<string, number[]>();

export function isRateLimited(uid: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(uid) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(uid, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(uid, timestamps);
  return false;
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिन्दी)',
};

export interface AssistantRunResult {
  status: number;
  body: Record<string, unknown>;
}

interface HealthCacheEntry {
  ok: boolean;
  geminiConfigured: boolean;
  geminiReachable: boolean;
  model?: string;
  error?: string;
  checkedAt: string;
  expiresAtMs: number;
}

let cachedHealth: HealthCacheEntry | null = null;
const HEALTH_CACHE_TTL_MS = 45_000;

export async function probeGeminiHealth(params: {
  apiKey: string;
  preferredModel?: string;
  forceRefresh?: boolean;
}): Promise<AssistantRunResult> {
  const { apiKey, preferredModel, forceRefresh = false } = params;
  const now = Date.now();

  if (!forceRefresh && cachedHealth && cachedHealth.expiresAtMs > now) {
    return {
      status: cachedHealth.ok ? 200 : 503,
      body: {
        ok: cachedHealth.ok,
        status: cachedHealth.ok ? 'GEMINI_READY' : 'UNAVAILABLE',
        geminiConfigured: cachedHealth.geminiConfigured,
        geminiReachable: cachedHealth.geminiReachable,
        model: cachedHealth.model,
        error: cachedHealth.error,
        checkedAt: cachedHealth.checkedAt,
      },
    };
  }

  const checkedAt = new Date(now).toISOString();
  if (!apiKey) {
    cachedHealth = {
      ok: false,
      geminiConfigured: false,
      geminiReachable: false,
      error: 'GEMINI_API_KEY is not configured on the backend.',
      checkedAt,
      expiresAtMs: now + 10_000,
    };
    return { status: 503, body: { ...cachedHealth, status: 'UNAVAILABLE' } };
  }

  const ai = new GoogleGenAI({ apiKey });
  const candidateModels = Array.from(
    new Set([
      preferredModel || 'gemini-3-flash-preview',
      'gemini-3-flash-preview',
      'gemini-3.7-flash',
      'gemini-3.1-flash-lite-preview',
      'gemini-3.8-flash',
    ]),
  );

  let lastError = 'Gemini probe did not succeed.';
  for (const modelName of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: 'Reply with OK',
        config: {
          maxOutputTokens: 8,
          temperature: 0,
          abortSignal: AbortSignal.timeout(8000),
        },
      });
      if (response.text !== undefined) {
        cachedHealth = {
          ok: true,
          geminiConfigured: true,
          geminiReachable: true,
          model: modelName,
          checkedAt,
          expiresAtMs: now + HEALTH_CACHE_TTL_MS,
        };
        return {
          status: 200,
          body: {
            ok: true,
            status: 'GEMINI_READY',
            geminiConfigured: true,
            geminiReachable: true,
            model: modelName,
            checkedAt,
          },
        };
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  cachedHealth = {
    ok: false,
    geminiConfigured: true,
    geminiReachable: false,
    error: lastError,
    checkedAt,
    expiresAtMs: now + 15_000,
  };
  return {
    status: 503,
    body: {
      ok: false,
      status: 'UNAVAILABLE',
      geminiConfigured: true,
      geminiReachable: false,
      error: lastError,
      checkedAt,
    },
  };
}

export async function executeDirectToolCall(params: {
  toolName: string;
  args: Record<string, unknown>;
  caller: CallerContext;
  db: FirestoreLike;
}): Promise<AssistantRunResult> {
  const { toolName, args, caller, db } = params;
  if (!isToolKnown(toolName)) {
    return {
      status: 400,
      body: { ok: false, code: 'UNKNOWN_TOOL', error: `Unknown AI tool: ${toolName}` },
    };
  }
  if (!isToolAllowedForRole(toolName, caller.role)) {
    return {
      status: 403,
      body: {
        ok: false,
        code: 'FORBIDDEN_ROLE_TOOL',
        error: `Forbidden: role ${caller.role} is not permitted to invoke ${toolName}.`,
      },
    };
  }

  const outcome = await executeGeminiTool(toolName, args, caller, db);
  const status =
    typeof outcome.statusCode === 'number'
      ? outcome.statusCode
      : outcome.ok
        ? 200
        : 400;
  return { status, body: outcome };
}

export async function runLogisticsAssistant(params: {
  apiKey: string;
  preferredModel?: string;
  queryText: string;
  languageCode: 'en' | 'te' | 'hi';
  caller: CallerContext;
  db: FirestoreLike;
}): Promise<AssistantRunResult> {
  const { apiKey, preferredModel, queryText, languageCode, caller, db } = params;
  const ai = new GoogleGenAI({ apiKey });
  const candidateModels = Array.from(
    new Set([
      preferredModel || 'gemini-3-flash-preview',
      'gemini-3-flash-preview',
      'gemini-3.7-flash',
      'gemini-3.1-flash-lite-preview',
      'gemini-3.8-flash',
    ]),
  );
  const targetLanguageName = LANGUAGE_NAMES[languageCode] ?? 'English';
  const roleDeclarations = getToolDeclarationsForRole(caller.role);

  const systemInstruction = [
    'You are the RuralRoute AI Logistics Assistant for rural and semi-urban India.',
    `Always reply strictly in ${targetLanguageName}.`,
    `The authenticated user role is ${caller.role} (UID: ${caller.uid}).`,
    'Always use only the authorized tools provided for this role.',
    'If the user asks for information belonging to another role or another user, refuse clearly and cite role/privacy boundaries.',
    'NEVER invent route distances, durations, fuel prices, provider availability, vehicle capacities, shipment statuses, quotations, savings, or booking confirmations.',
    'Explain clearly that cost estimates are decision-support figures, not binding quotations.',
    'If a tool returns an error or missing data, state clearly what is unavailable.',
    'Require explicit user confirmation before initiating any milestone update or administrative setting change.',
  ].join(' ');

  const contents: Content[] = [{ role: 'user', parts: [{ text: queryText }] }];
  const executedTools: string[] = [];

  const generateWithFallback = async () => {
    let lastError: unknown;
    for (const modelName of candidateModels) {
      try {
        return await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: roleDeclarations }],
            temperature: 0.2,
            abortSignal: AbortSignal.timeout(15000),
          },
        });
      } catch (err) {
        lastError = err;
        const status = (err as { status?: number; name?: string } | null)?.status;
        const errName = (err as { name?: string } | null)?.name ?? '';
        const msg = err instanceof Error ? err.message : String(err);
        const retryable =
          status === 404 ||
          status === 503 ||
          status === 429 ||
          errName === 'AbortError' ||
          errName === 'TimeoutError' ||
          msg.includes('"code":503') ||
          msg.includes('"code":404') ||
          msg.includes('"code":429');
        if (!retryable) {
          throw err;
        }
      }
    }
    throw lastError;
  };

  try {
    for (let round = 0; round < 5; round += 1) {
      const response = await generateWithFallback();
      const calls = response.functionCalls;

      if (!calls || calls.length === 0) {
        return {
          status: 200,
          body: {
            ok: true,
            status: 'BACKEND_READY',
            language: languageCode,
            message: response.text || 'Unable to generate response.',
            toolsUsed: executedTools,
          },
        };
      }

      const modelContent = response.candidates?.[0]?.content;
      contents.push(
        modelContent ?? { role: 'model', parts: calls.map((c) => ({ functionCall: c })) },
      );

      const responseParts = [];
      for (const call of calls) {
        const toolName = call.name ?? '';
        executedTools.push(toolName);
        const result = await executeGeminiTool(
          toolName,
          (call.args ?? {}) as Record<string, unknown>,
          caller,
          db,
        );
        responseParts.push({
          functionResponse: {
            name: toolName,
            response: result,
          },
        });
      }
      contents.push({ role: 'user', parts: responseParts });
    }

    return {
      status: 500,
      body: {
        ok: false,
        error: 'Assistant reached maximum tool-call iterations without completing.',
      },
    };
  } catch (err) {
    return {
      status: 500,
      body: {
        ok: false,
        error: err instanceof Error ? err.message : 'Gemini request failed.',
      },
    };
  }
}
