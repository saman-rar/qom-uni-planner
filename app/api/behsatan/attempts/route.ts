import type { NextRequest } from 'next/server';
import { resolveClient } from '@/lib/server/client-session';
import { createCaptchaAttempt } from '@/lib/server/behsatan-service';
import {
  enforceRateLimit,
  errorResponse,
  jsonNoStore,
} from '@/lib/server/api-utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const identity = resolveClient(request);
  try {
    enforceRateLimit(request, identity.clientId, 'create', 20);
    const result = await createCaptchaAttempt(identity.clientId);
    return jsonNoStore(
      { ok: true, attemptId: result.attemptId, captcha: result.captcha },
      200,
      identity,
    );
  } catch (error) {
    return errorResponse(error, identity);
  }
}
