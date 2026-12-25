import { NextResponse, type NextRequest } from 'next/server';
import {
  BEHSATAN_ERROR_MESSAGES,
  BehsatanError,
  toBehsatanError,
} from '../behsatan/errors';
import type { UserGender } from '../course';
import type { ClientIdentity } from './client-session';
import { withClientCookie } from './client-session';
import { checkRateLimit, getRequestIp } from './rate-limit';

export function jsonNoStore(
  data: unknown,
  status = 200,
  identity?: ClientIdentity,
): NextResponse {
  const response = NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
  if (identity) withClientCookie(response, identity);
  return response;
}

export function errorResponse(error: unknown, identity?: ClientIdentity): NextResponse {
  const behsatanError = toBehsatanError(error);
  const payload: Record<string, unknown> = {
    ok: false,
    error: {
      code: behsatanError.code,
      message:
        behsatanError.message ||
        BEHSATAN_ERROR_MESSAGES[behsatanError.code],
    },
  };
  if (behsatanError.captcha) payload.captcha = behsatanError.captcha;
  return jsonNoStore(payload, behsatanError.status, identity);
}

export async function readJsonObject(
  request: NextRequest,
): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new BehsatanError('VALIDATION');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BehsatanError('VALIDATION');
  }
  return body as Record<string, unknown>;
}

export function assertValidAttemptId(attemptId: string): void {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(attemptId)) {
    throw new BehsatanError('ATTEMPT_EXPIRED');
  }
}

function hasControlChars(value: string): boolean {
  return /[\u0000-\u001F\u007F]/.test(value);
}

export function validateCredentials(body: Record<string, unknown>): {
  username: string;
  password: string;
  captcha: string;
  gender: UserGender;
  remember: boolean;
} {
  const usernameRaw = body.username;
  const passwordRaw = body.password;
  const captchaRaw = body.captcha;
  const genderRaw = body.gender;
  const rememberRaw = body.remember;

  if (
    typeof usernameRaw !== 'string' ||
    typeof passwordRaw !== 'string' ||
    typeof captchaRaw !== 'string' ||
    (genderRaw !== 'male' && genderRaw !== 'female') ||
    (rememberRaw !== undefined && typeof rememberRaw !== 'boolean')
  ) {
    throw new BehsatanError('VALIDATION');
  }

  const username = usernameRaw.trim();
  const password = passwordRaw;
  const captcha = captchaRaw.trim();

  if (
    username.length < 1 ||
    username.length > 128 ||
    hasControlChars(username) ||
    hasControlChars(password)
  ) {
    throw new BehsatanError('VALIDATION');
  }
  if (password.length < 1 || password.length > 256) {
    throw new BehsatanError('VALIDATION');
  }
  if (
    captcha.length < 1 ||
    captcha.length > 32 ||
    hasControlChars(captcha)
  ) {
    throw new BehsatanError('VALIDATION');
  }

  return { username, password, captcha, gender: genderRaw, remember: rememberRaw === true };
}

export function enforceRateLimit(
  request: NextRequest,
  clientId: string,
  action: string,
  limitPerMinute: number,
): void {
  const ip = getRequestIp(request);
  const clientCheck = checkRateLimit(
    `behsatan:${action}:client:${clientId}`,
    limitPerMinute,
    60_000,
  );
  const ipCheck = checkRateLimit(
    `behsatan:${action}:ip:${ip}`,
    limitPerMinute * 4,
    60_000,
  );
  if (!clientCheck.allowed || !ipCheck.allowed) {
    throw new BehsatanError('RATE_LIMITED', {
      status: 429,
      message: `Too many attempts. Please try again in ${Math.max(clientCheck.retryAfterSeconds, ipCheck.retryAfterSeconds)} seconds.`,
    });
  }
}
