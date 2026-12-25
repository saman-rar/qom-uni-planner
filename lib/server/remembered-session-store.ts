import { createHash, randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { AuthenticationState, BehsatanRp } from '../behsatan/client.ts';
import { parseAuthToken } from '../behsatan/auth-token.ts';
import type { UserGender } from '../course.ts';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type RememberedSessionData = {
  cookies: Record<string, string>;
  auth: AuthenticationState;
  gender: UserGender;
};

type StoredSession = RememberedSessionData & {
  savedAt: string;
  expiresAt: number;
};

type SessionStoreFile = {
  version: 1;
  users: Record<string, StoredSession>;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function getDataFilePath(): string {
  const customDir = process.env.QOM_DATA_DIR?.trim();
  const baseDir = customDir
    ? path.resolve(customDir)
    : path.join(process.cwd(), '.data');
  return path.join(baseDir, 'behsatan-sessions.json');
}

function userStorageKey(clientId: string): string {
  return createHash('sha256').update(clientId).digest('hex');
}

function emptyStore(): SessionStoreFile {
  return { version: 1, users: {} };
}

async function readStore(): Promise<SessionStoreFile> {
  try {
    const content = await fs.readFile(getDataFilePath(), 'utf8');
    const parsed = JSON.parse(content) as unknown;
    const record = asRecord(parsed);
    const users = asRecord(record?.users);
    if (!users) return emptyStore();
    return {
      version: 1,
      users: users as Record<string, StoredSession>,
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') return emptyStore();
    if (error instanceof SyntaxError) return emptyStore();
    throw error;
  }
}

async function writeStore(store: SessionStoreFile): Promise<void> {
  const filePath = getDataFilePath();
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const serialized = JSON.stringify(store, null, 2);
  const tempPath = `${filePath}.${process.pid}.${randomBytes(6).toString('hex')}.tmp`;
  try {
    await fs.writeFile(tempPath, serialized, 'utf8');
    try {
      await fs.rename(tempPath, filePath);
    } catch {
      await fs.writeFile(filePath, serialized, 'utf8');
      await fs.rm(tempPath, { force: true }).catch(() => undefined);
    }
  } catch (error) {
    await fs.rm(tempPath, { force: true }).catch(() => undefined);
    throw error;
  }
}

type GlobalWithLock = typeof globalThis & {
  __qomSessionStoreQueue?: Promise<void>;
};

async function withStoreLock<T>(operation: () => Promise<T>): Promise<T> {
  const globalStore = globalThis as GlobalWithLock;
  const previous = globalStore.__qomSessionStoreQueue ?? Promise.resolve();
  let release: () => void = () => undefined;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalStore.__qomSessionStoreQueue = previous.then(() => current);
  await previous;
  try {
    return await operation();
  } finally {
    release();
  }
}

function normalizeRp(value: unknown): BehsatanRp {
  const record = asRecord(value);
  const rp: BehsatanRp = {};
  if (!record) return rp;
  for (const key of ['f', 'ft', 'seq', 'sid', 'ct', 'subfrm', 'ut', 'TrmType'] as const) {
    const item = record[key];
    if (typeof item === 'string') rp[key] = item;
  }
  return rp;
}

function normalizeStoredSession(value: unknown): StoredSession | null {
  const record = asRecord(value);
  if (!record) return null;

  const expiresAt = record.expiresAt;
  if (typeof expiresAt !== 'number' || !Number.isFinite(expiresAt)) return null;
  if (expiresAt <= Date.now()) return null;

  const gender = record.gender;
  if (gender !== 'male' && gender !== 'female') return null;

  const cookiesRecord = asRecord(record.cookies);
  if (!cookiesRecord) return null;
  const cookies: Record<string, string> = {};
  for (const [name, cookieValue] of Object.entries(cookiesRecord)) {
    if (typeof cookieValue === 'string') cookies[name] = cookieValue;
  }

  const authRecord = asRecord(record.auth);
  if (!authRecord) return null;
  const sid = typeof authRecord.sid === 'string' ? authRecord.sid : '';
  if (!sid) return null;
  const ut = typeof authRecord.ut === 'string' ? authRecord.ut : '0';
  const tokenRecord = asRecord(authRecord.token);
  const token = parseAuthToken(
    tokenRecord && typeof tokenRecord.raw === 'string' ? tokenRecord.raw : null,
  );
  if (!token) return null;
  const trmType =
    typeof authRecord.trmType === 'string' && authRecord.trmType
      ? authRecord.trmType
      : undefined;

  return {
    cookies,
    auth: {
      token,
      sid,
      ut,
      ...(trmType ? { trmType } : {}),
      rp: normalizeRp(authRecord.rp),
    },
    gender,
    savedAt:
      typeof record.savedAt === 'string'
        ? record.savedAt
        : new Date().toISOString(),
    expiresAt,
  };
}

export async function getRememberedSession(
  clientId: string,
): Promise<RememberedSessionData | null> {
  const store = await readStore();
  const stored = normalizeStoredSession(store.users[userStorageKey(clientId)]);
  if (!stored) return null;
  return {
    cookies: stored.cookies,
    auth: stored.auth,
    gender: stored.gender,
  };
}

export async function hasRememberedSession(
  clientId: string,
): Promise<boolean> {
  return (await getRememberedSession(clientId)) !== null;
}

export async function saveRememberedSession(
  clientId: string,
  data: RememberedSessionData,
): Promise<void> {
  await withStoreLock(async () => {
    const store = await readStore();
    const now = Date.now();
    const users: Record<string, StoredSession> = {};
    for (const [key, value] of Object.entries(store.users)) {
      if (normalizeStoredSession(value)) users[key] = value;
    }
    users[userStorageKey(clientId)] = {
      cookies: data.cookies,
      auth: data.auth,
      gender: data.gender,
      savedAt: new Date(now).toISOString(),
      expiresAt: now + SESSION_TTL_MS,
    };
    await writeStore({ version: 1, users });
  });
}

export async function clearRememberedSession(clientId: string): Promise<void> {
  await withStoreLock(async () => {
    const store = await readStore();
    const key = userStorageKey(clientId);
    if (!(key in store.users)) return;
    delete store.users[key];
    await writeStore(store);
  });
}
