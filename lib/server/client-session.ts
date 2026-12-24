import { randomBytes } from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';

export const CLIENT_COOKIE_NAME = 'qom_planner_session';
const CLIENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export type ClientIdentity = {
  clientId: string;
  isNew: boolean;
  setCookieHeader?: string;
};

function isValidClientId(value: string): boolean {
  return /^[A-Za-z0-9_-]{30,100}$/.test(value);
}

export function resolveClient(request: NextRequest): ClientIdentity {
  const existing = request.cookies.get(CLIENT_COOKIE_NAME)?.value;
  if (existing && isValidClientId(existing)) {
    return { clientId: existing, isNew: false };
  }

  const clientId = randomBytes(32).toString('base64url');
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const setCookieHeader = `${CLIENT_COOKIE_NAME}=${clientId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${CLIENT_COOKIE_MAX_AGE}${secure}`;
  return { clientId, isNew: true, setCookieHeader };
}

export function withClientCookie(
  response: NextResponse,
  identity: ClientIdentity,
): NextResponse {
  if (identity.setCookieHeader) {
    response.headers.append('Set-Cookie', identity.setCookieHeader);
  }
  return response;
}
