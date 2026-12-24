import type { NextRequest } from 'next/server';
import { resolveClient } from '@/lib/server/client-session';
import { refreshAttemptCaptcha } from '@/lib/server/behsatan-service';
import {
  assertValidAttemptId,
  enforceRateLimit,
  errorResponse,
  jsonNoStore,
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
    enforceRateLimit(request, identity.clientId, 'captcha', 30);
    const result = await refreshAttemptCaptcha(attemptId, identity.clientId);
    return jsonNoStore({ ok: true, captcha: result.captcha }, 200, identity);
  } catch (error) {
    return errorResponse(error, identity);
  }
}
