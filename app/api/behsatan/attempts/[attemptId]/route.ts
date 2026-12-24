import type { NextRequest } from 'next/server';
import { resolveClient } from '@/lib/server/client-session';
import { cancelAttempt } from '@/lib/server/behsatan-service';
import {
  assertValidAttemptId,
  errorResponse,
  jsonNoStore,
} from '@/lib/server/api-utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> },
) {
  const identity = resolveClient(request);
  try {
    const { attemptId } = await context.params;
    assertValidAttemptId(attemptId);
    cancelAttempt(attemptId, identity.clientId);
    return jsonNoStore({ ok: true }, 200, identity);
  } catch (error) {
    return errorResponse(error, identity);
  }
}
