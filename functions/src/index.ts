import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { defineSecret } from 'firebase-functions/params';
import { onRequest } from 'firebase-functions/v2/https';
import {
  executeDirectToolCall,
  isRateLimited,
  probeGeminiHealth,
  runLogisticsAssistant,
} from './assistantRunner.js';
import type { CallerContext, FirestoreLike, UserRole } from './geminiTools.js';

initializeApp();
const db = getFirestore();
const geminiApiKeySecret = defineSecret('GEMINI_API_KEY');

const VALID_ROLES = new Set<UserRole>([
  'BUSINESS_OWNER',
  'TRANSPORT_PROVIDER',
  'DRIVER',
  'ADMIN',
]);

function isValidRole(value: unknown): value is UserRole {
  return typeof value === 'string' && VALID_ROLES.has(value as UserRole);
}

function getAllowedOrigins(): string[] {
  const raw =
    process.env.ALLOWED_ORIGINS ||
    'https://ruralroute.web.app,http://127.0.0.1:5173,http://localhost:5173';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const logisticsAssistant = onRequest(
  {
    region: 'asia-south1',
    secrets: [geminiApiKeySecret],
    cors: getAllowedOrigins(),
  },
  async (req, res) => {
    const apiKey = geminiApiKeySecret.value() || process.env.GEMINI_API_KEY || '';
    const preferredModel = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';

    if (req.method === 'GET') {
      const healthOutcome = await probeGeminiHealth({
        apiKey,
        preferredModel,
        forceRefresh: req.query?.refresh === '1',
      });
      res.status(healthOutcome.status).json(healthOutcome.body);
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method not allowed.' });
      return;
    }

    const authHeader = req.headers.authorization ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ ok: false, error: 'Authentication token required.' });
      return;
    }

    let caller: CallerContext;
    try {
      // checkRevoked = true verifies token signature, expiry, and revocation status.
      const decoded = await getAuth().verifyIdToken(token, true);
      const claimRole = decoded.role;
      const userDoc = await db.collection('users').doc(decoded.uid).get();
      const docRole = userDoc.exists ? userDoc.data()?.role : undefined;

      // Trust only verified custom claims or Firestore user profile role — never req.body.
      const resolvedRole = isValidRole(claimRole)
        ? claimRole
        : isValidRole(docRole)
          ? docRole
          : null;

      if (!resolvedRole) {
        res.status(403).json({ ok: false, error: 'Unauthorized or missing trusted user role.' });
        return;
      }
      caller = { uid: decoded.uid, role: resolvedRole };
    } catch {
      res.status(401).json({ ok: false, error: 'Invalid, expired, or revoked authentication token.' });
      return;
    }

    if (isRateLimited(caller.uid)) {
      res.status(429).json({ ok: false, error: 'Rate limit exceeded. Wait a minute and retry.' });
      return;
    }

    const body = (req.body ?? {}) as {
      action?: unknown;
      toolName?: unknown;
      args?: unknown;
      query?: unknown;
      language?: unknown;
    };

    const dbAdapter: FirestoreLike = {
      collection(name: string) {
        const colRef = db.collection(name);
        return {
          where: (f, op, v) => colRef.where(f, op as FirebaseFirestore.WhereFilterOp, v),
          limit: (c) => colRef.limit(c),
          get: () => colRef.get(),
          doc: (id) => {
            const docRef = colRef.doc(id);
            return {
              get: () => docRef.get(),
              set: async (data, opts) => {
                await docRef.set(
                  {
                    ...data,
                    ...(data.updatedAt ? { updatedAt: FieldValue.serverTimestamp() } : {}),
                  },
                  opts ?? {},
                );
              },
              update: async (data) => {
                await docRef.update({
                  ...data,
                  ...(data.updatedAt ? { updatedAt: FieldValue.serverTimestamp() } : {}),
                });
              },
              collection: (sub) => {
                const subCol = docRef.collection(sub);
                return {
                  where: (f, op, v) => subCol.where(f, op as FirebaseFirestore.WhereFilterOp, v),
                  limit: (c) => subCol.limit(c),
                  get: () => subCol.get(),
                  doc: (subId) => {
                    const subDoc = subCol.doc(subId);
                    return {
                      get: () => subDoc.get(),
                      set: async (d, o) => {
                        await subDoc.set(d, o ?? {});
                      },
                      update: async (d) => {
                        await subDoc.update(d);
                      },
                    };
                  },
                };
              },
            };
          },
          add: async (data) => {
            const ref = await colRef.add({
              ...data,
              createdAt: FieldValue.serverTimestamp(),
            });
            return { id: ref.id };
          },
        };
      },
    };

    if (body.action === 'executeTool') {
      const toolName = typeof body.toolName === 'string' ? body.toolName.trim() : '';
      const args =
        body.args && typeof body.args === 'object' && !Array.isArray(body.args)
          ? (body.args as Record<string, unknown>)
          : {};
      const toolOutcome = await executeDirectToolCall({
        toolName,
        args,
        caller,
        db: dbAdapter,
      });
      res.status(toolOutcome.status).json(toolOutcome.body);
      return;
    }

    const queryText = typeof body.query === 'string' ? body.query.trim() : '';
    const languageCode: 'en' | 'te' | 'hi' =
      body.language === 'te' || body.language === 'hi' ? body.language : 'en';

    if (!queryText || queryText.length > 1000) {
      res.status(400).json({ ok: false, error: 'Query must be between 1 and 1000 characters.' });
      return;
    }

    if (!apiKey) {
      res.status(503).json({
        ok: false,
        code: 'AI_BACKEND_NOT_CONFIGURED',
        error:
          'GEMINI_API_KEY secret is not configured in Cloud Functions yet. Set it via firebase functions:secrets:set GEMINI_API_KEY.',
      });
      return;
    }

    const outcome = await runLogisticsAssistant({
      apiKey,
      preferredModel,
      queryText,
      languageCode,
      caller,
      db: dbAdapter,
    });

    res.status(outcome.status).json(outcome.body);
  },
);
