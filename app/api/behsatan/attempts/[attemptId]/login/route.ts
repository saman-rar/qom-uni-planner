import type { NextRequest } from 'next/server';
import { resolveClient } from '@/lib/server/client-session';
import { loginAttempt } from '@/lib/server/behsatan-service';
import {
  assertValidAttemptId,
  enforceRateLimit,
  errorResponse,
  jsonNoStore,
  readJsonObject,
  validateCredentials,
} from '@/lib/server/api-utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> },
) {
  const identity = resolveClient(request);
  try {
    const { attemptId } = await context.params;
    assertValidAttemptId(attemptId);
    enforceRateLimit(request, identity.clientId, 'login', 10);
    const body = await readJsonObject(request);
    const credentials = validateCredentials(body);
    const result = await loginAttempt(attemptId, identity.clientId, credentials);
    return jsonNoStore({ ok: true, ...result }, 200, identity);
  } catch (error) {
    return errorResponse(error, identity);
  }
}
