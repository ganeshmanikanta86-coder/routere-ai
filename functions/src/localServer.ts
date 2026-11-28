import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import {
  executeDirectToolCall,
  isRateLimited,
  probeGeminiHealth,
  runLogisticsAssistant,
} from './assistantRunner.js';
import type {
  CallerContext,
  FirestoreCollectionLike,
  FirestoreCollectionQuery,
  FirestoreLike,
  UserRole,
} from './geminiTools.js';

const functionsRoot = resolve(__dirname, '..');
const workspaceRoot = resolve(functionsRoot, '..');

function parseEnvFile(filePath: string): Record<string, string> {
  if (!existsSync(filePath)) return {};
  const result: Record<string, string> = {};
  for (const rawLine of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

const fnEnv = parseEnvFile(resolve(functionsRoot, '.env'));
const rootEnv = parseEnvFile(resolve(workspaceRoot, '.env'));

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || fnEnv.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || fnEnv.GEMINI_MODEL || 'gemini-3-flash-preview';
const FIREBASE_API_KEY =
  process.env.FIREBASE_API_KEY ||
  process.env.VITE_FIREBASE_API_KEY ||
  fnEnv.FIREBASE_API_KEY ||
  rootEnv.VITE_FIREBASE_API_KEY ||
  '';
const PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID ||
  process.env.VITE_FIREBASE_PROJECT_ID ||
  fnEnv.FIREBASE_PROJECT_ID ||
  rootEnv.VITE_FIREBASE_PROJECT_ID ||
  'ruralroute';
const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS ||
  fnEnv.ALLOWED_ORIGINS ||
  'https://ruralroute.web.app,https://ruralroute.firebaseapp.com,http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173'
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const PORT = Number(process.env.PORT || 8000);

const VALID_ROLES = new Set<UserRole>([
  'BUSINESS_OWNER',
  'TRANSPORT_PROVIDER',
  'DRIVER',
  'ADMIN',
]);

type FsValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  arrayValue?: { values?: FsValue[] };
  mapValue?: { fields?: Record<string, FsValue> };
  timestampValue?: string;
};

function decodeValue(val: FsValue | undefined): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) return (val.arrayValue?.values ?? []).map((v) => decodeValue(v));
  if ('mapValue' in val) return decodeFields(val.mapValue?.fields);
  return undefined;
}

function decodeFields(fields: Record<string, FsValue> | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields ?? {})) {
    out[k] = decodeValue(v);
  }
  return out;
}

function encodeValue(val: unknown): FsValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'string') return { stringValue: val };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (Array.isArray(val)) return { arrayValue: { values: val.map(encodeValue) } };
  return { stringValue: String(val) };
}

function encodeFields(obj: Record<string, unknown>): Record<string, FsValue> {
  const fields: Record<string, FsValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'updatedAt' || k === 'createdAt') {
      fields[k] = { timestampValue: new Date().toISOString() };
    } else {
      fields[k] = encodeValue(v);
    }
  }
  return fields;
}

function createRestFirestore(idToken: string): FirestoreLike {
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
  const headers = { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' };

  const makeCollection = (docPathPrefix: string, collectionId: string): FirestoreCollectionLike => {
    const queryRoot = docPathPrefix ? `${baseUrl}/${docPathPrefix}` : baseUrl;

    const makeQuery = (
      filters: Array<{ field: string; op: string; value: unknown }> = [],
      limitCount?: number,
    ): FirestoreCollectionQuery => ({
      where(field, op, value) {
        return makeQuery([...filters, { field, op, value }], limitCount);
      },
      limit(count) {
        return makeQuery(filters, count);
      },
      async get() {
        const opMap: Record<string, string> = { '==': 'EQUAL', in: 'IN' };
        const structuredQuery: Record<string, unknown> = { from: [{ collectionId }] };
        if (filters.length === 1) {
          const f = filters[0]!;
          structuredQuery.where = {
            fieldFilter: {
              field: { fieldPath: f.field },
              op: opMap[f.op] ?? 'EQUAL',
              value: encodeValue(f.value),
            },
          };
        } else if (filters.length > 1) {
          structuredQuery.where = {
            compositeFilter: {
              op: 'AND',
              filters: filters.map((f) => ({
                fieldFilter: {
                  field: { fieldPath: f.field },
                  op: opMap[f.op] ?? 'EQUAL',
                  value: encodeValue(f.value),
                },
              })),
            },
          };
        }
        if (typeof limitCount === 'number') {
          structuredQuery.limit = limitCount;
        }

        const r = await fetch(`${queryRoot}:runQuery`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ structuredQuery }),
        });
        if (!r.ok) return { docs: [] };

        const rows = (await r.json()) as Array<{
          document?: { name: string; fields?: Record<string, FsValue> };
        }>;
        const docs = rows
          .filter((row) => row.document)
          .map((row) => {
            const id = row.document!.name.split('/').pop() ?? '';
            const decoded = decodeFields(row.document!.fields);
            return { id, data: () => decoded };
          });
        return { docs };
      },
    });

    const fullCollectionPath = docPathPrefix ? `${docPathPrefix}/${collectionId}` : collectionId;
    return {
      ...makeQuery(),
      doc(id: string) {
        const docRelPath = `${fullCollectionPath}/${id}`;
        const docUrl = `${baseUrl}/${docRelPath}`;
        return {
          async get() {
            const r = await fetch(docUrl, { headers });
            if (!r.ok) return { id, exists: false, data: () => undefined };
            const docJson = (await r.json()) as { fields?: Record<string, FsValue> };
            return { id, exists: true, data: () => decodeFields(docJson.fields) };
          },
          async set(data: Record<string, unknown>) {
            await fetch(docUrl, {
              method: 'PATCH',
              headers,
              body: JSON.stringify({ fields: encodeFields(data) }),
            });
          },
          async update(data: Record<string, unknown>) {
            const params = Object.keys(data)
              .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
              .join('&');
            await fetch(`${docUrl}?${params}`, {
              method: 'PATCH',
              headers,
              body: JSON.stringify({ fields: encodeFields(data) }),
            });
          },
          collection(subName: string) {
            return makeCollection(docRelPath, subName);
          },
        };
      },
      async add(data: Record<string, unknown>) {
        const r = await fetch(`${baseUrl}/${fullCollectionPath}`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ fields: encodeFields(data) }),
        });
        const j = (await r.json()) as { name?: string };
        return { id: j.name?.split('/').pop() ?? '' };
      },
    };
  };

  return {
    collection(name: string) {
      return makeCollection('', name);
    },
  };
}

function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(Buffer.from(parts[1]!, 'base64url').toString('utf8')) as {
      exp?: number;
    };
    if (typeof payload.exp !== 'number') return true;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

async function verifyIdToken(idToken: string): Promise<{ uid: string; claimRole?: string } | null> {
  if (!FIREBASE_API_KEY || isJwtExpired(idToken)) return null;
  const r = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    },
  );
  if (!r.ok) return null;
  const json = (await r.json()) as {
    users?: Array<{ localId?: string; customAttributes?: string }>;
  };
  const u = json.users?.[0];
  if (!u?.localId) return null;
  let claimRole: string | undefined;
  if (u.customAttributes) {
    try {
      claimRole = (JSON.parse(u.customAttributes) as { role?: string }).role;
    } catch {
      claimRole = undefined;
    }
  }
  return { uid: u.localId, claimRole };
}

const server = createServer(async (req, res) => {
  const reqOrigin = req.headers.origin;
  if (reqOrigin && ALLOWED_ORIGINS.includes(reqOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', reqOrigin);
    res.setHeader('Vary', 'Origin');
  } else if (!reqOrigin) {
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGINS[0] ?? 'https://ruralroute.web.app');
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqPath = (req.url ?? '/').split('?')[0] ?? '/';
  if (req.method === 'GET' && (reqPath === '/health' || reqPath === '/api/health' || reqPath === '/')) {
    const forceRefresh = (req.url ?? '').includes('refresh=1');
    const healthOutcome = await probeGeminiHealth({
      apiKey: GEMINI_API_KEY,
      preferredModel: GEMINI_MODEL,
      forceRefresh,
    });
    res.writeHead(healthOutcome.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(healthOutcome.body));
    return;
  }

  if (req.method !== 'POST' || !reqPath.endsWith('/logisticsAssistant')) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Not found.' }));
    return;
  }

  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Authentication token required.' }));
    return;
  }

  const verified = await verifyIdToken(token);
  if (!verified) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Invalid or expired Firebase ID token.' }));
    return;
  }

  const db = createRestFirestore(token);
  const userSnap = await db.collection('users').doc(verified.uid).get();
  const docRole = userSnap.exists ? userSnap.data()?.role : undefined;
  const resolvedRole =
    typeof verified.claimRole === 'string' && VALID_ROLES.has(verified.claimRole as UserRole)
      ? (verified.claimRole as UserRole)
      : typeof docRole === 'string' && VALID_ROLES.has(docRole as UserRole)
        ? (docRole as UserRole)
        : null;

  if (!resolvedRole) {
    res.writeHead(403, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Unauthorized role or missing user profile.' }));
    return;
  }

  const caller: CallerContext = { uid: verified.uid, role: resolvedRole };
  if (isRateLimited(caller.uid)) {
    res.writeHead(429, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Rate limit exceeded. Wait a minute and retry.' }));
    return;
  }

  let rawBody = '';
  for await (const chunk of req) {
    rawBody += chunk;
  }
  const parsed = rawBody
    ? (JSON.parse(rawBody) as {
        action?: unknown;
        toolName?: unknown;
        args?: unknown;
        query?: unknown;
        language?: unknown;
      })
    : {};

  if (parsed.action === 'executeTool') {
    const toolName = typeof parsed.toolName === 'string' ? parsed.toolName.trim() : '';
    const args =
      parsed.args && typeof parsed.args === 'object' && !Array.isArray(parsed.args)
        ? (parsed.args as Record<string, unknown>)
        : {};
    const outcome = await executeDirectToolCall({ toolName, args, caller, db });
    res.writeHead(outcome.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(outcome.body));
    return;
  }

  const queryText = typeof parsed.query === 'string' ? parsed.query.trim() : '';
  const languageCode: 'en' | 'te' | 'hi' =
    parsed.language === 'te' || parsed.language === 'hi' ? parsed.language : 'en';

  if (!queryText || queryText.length > 1000) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Query must be between 1 and 1000 characters.' }));
    return;
  }

  if (!GEMINI_API_KEY) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'GEMINI_API_KEY missing in functions/.env' }));
    return;
  }

  const outcome = await runLogisticsAssistant({
    apiKey: GEMINI_API_KEY,
    preferredModel: GEMINI_MODEL,
    queryText,
    languageCode,
    caller,
    db,
  });

  res.writeHead(outcome.status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(outcome.body));
});

server.listen(PORT, () => {
  console.log(`RuralRoute AI Gemini Backend listening at http://localhost:${PORT}/api/logisticsAssistant`);
});
