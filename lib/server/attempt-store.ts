import { randomBytes } from 'node:crypto';
import { CookieJar } from '../behsatan/cookie-jar';
import type { AuthenticationState, BehsatanRp } from '../behsatan/client';
import type { UserGender } from '../course';

export type AttemptStage = 'awaiting_captcha' | 'authenticated';

export type AuthAttempt = {
  id: string;
  clientId: string;
  jar: CookieJar;
  stage: AttemptStage;
  createdAt: number;
  lastActivityAt: number;
  expiresAt: number;
  loginAttempts: number;
  sid?: string;
  rp?: BehsatanRp;
  auth?: AuthenticationState;
  authExpiresAt?: number;
  gender?: UserGender;
  remember?: boolean;
};

const CAPTCHA_TTL_MS = 10 * 60 * 1000;
const AUTHENTICATED_TTL_MS = 5 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const MAX_ACTIVE_ATTEMPTS = 1500;

type GlobalWithAttempts = typeof globalThis & {
  __qomAuthAttempts?: Map<string, AuthAttempt>;
};

function getAttemptsMap(): Map<string, AuthAttempt> {
  const globalStore = globalThis as GlobalWithAttempts;
  if (!globalStore.__qomAuthAttempts) {
    globalStore.__qomAuthAttempts = new Map();
  }
  return globalStore.__qomAuthAttempts;
}

function destroyAttemptRecord(attempt: AuthAttempt) {
  attempt.jar.clear();
  attempt.auth = undefined;
}

export function sweepExpiredAttempts(now = Date.now()) {
  const map = getAttemptsMap();
  for (const [id, attempt] of map) {
    if (attempt.expiresAt <= now) {
      destroyAttemptRecord(attempt);
      map.delete(id);
    }
  }

  if (map.size > MAX_ACTIVE_ATTEMPTS) {
    const sorted = Array.from(map.values()).sort(
      (a, b) => a.lastActivityAt - b.lastActivityAt,
    );
    const excess = map.size - MAX_ACTIVE_ATTEMPTS;
    for (let i = 0; i < excess; i += 1) {
      const attempt = sorted[i];
      if (!attempt) break;
      destroyAttemptRecord(attempt);
      map.delete(attempt.id);
    }
  }
}

export function createAttempt(clientId: string): AuthAttempt {
  sweepExpiredAttempts();
  const map = getAttemptsMap();

  // Starting a new attempt invalidates this client's previous temporary session.
  for (const [id, attempt] of map) {
    if (attempt.clientId === clientId) {
      destroyAttemptRecord(attempt);
      map.delete(id);
    }
  }

  const now = Date.now();
  const attempt: AuthAttempt = {
    id: randomBytes(32).toString('base64url'),
    clientId,
    jar: new CookieJar(),
    stage: 'awaiting_captcha',
    createdAt: now,
    lastActivityAt: now,
    expiresAt: now + CAPTCHA_TTL_MS,
    loginAttempts: 0,
  };
  map.set(attempt.id, attempt);
  return attempt;
}

export function getAttempt(
  attemptId: string,
  clientId: string,
  options?: { touch?: boolean },
): AuthAttempt | null {
  sweepExpiredAttempts();
  const attempt = getAttemptsMap().get(attemptId);
  if (!attempt || attempt.clientId !== clientId) return null;
  if (attempt.expiresAt <= Date.now()) {
    destroyAttemptRecord(attempt);
    getAttemptsMap().delete(attemptId);
    return null;
  }
  if (options?.touch !== false) {
    const now = Date.now();
    attempt.lastActivityAt = now;
    if (attempt.stage === 'authenticated' && attempt.authExpiresAt) {
      if (attempt.authExpiresAt <= now) {
        destroyAttemptRecord(attempt);
        getAttemptsMap().delete(attemptId);
        return null;
      }
      attempt.expiresAt = attempt.authExpiresAt;
    } else {
      attempt.expiresAt = now + CAPTCHA_TTL_MS;
    }
  }
  return attempt;
}

export function destroyAttempt(attemptId: string, clientId?: string): boolean {
  const map = getAttemptsMap();
  const attempt = map.get(attemptId);
  if (!attempt) return false;
  if (clientId && attempt.clientId !== clientId) return false;
  destroyAttemptRecord(attempt);
  map.delete(attemptId);
  return true;
}

export function markAttemptAuthenticated(
  attempt: AuthAttempt,
  auth: AuthenticationState,
): void {
  const now = Date.now();
  attempt.stage = 'authenticated';
  attempt.auth = auth;
  attempt.sid = auth.sid;
  attempt.rp = auth.rp;
  attempt.lastActivityAt = now;
  const idleMs = auth.token.idleTimeMinutes
    ? auth.token.idleTimeMinutes * 60 * 1000
    : AUTHENTICATED_TTL_MS;
  const authExpiresAt = now + Math.min(idleMs, AUTHENTICATED_TTL_MS);
  attempt.authExpiresAt = authExpiresAt;
  attempt.expiresAt = authExpiresAt;
}

export function registerLoginFailure(attempt: AuthAttempt): boolean {
  attempt.loginAttempts += 1;
  attempt.lastActivityAt = Date.now();
  if (attempt.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
    destroyAttempt(attempt.id);
    return true;
  }
  return false;
}

export const authAttemptLimits = {
  CAPTCHA_TTL_MS,
  AUTHENTICATED_TTL_MS,
  MAX_LOGIN_ATTEMPTS,
};
