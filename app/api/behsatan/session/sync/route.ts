import type { NextRequest } from 'next/server';
import { resolveClient } from '@/lib/server/client-session';
import { syncRememberedCourses } from '@/lib/server/behsatan-service';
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
    enforceRateLimit(request, identity.clientId, 'remembered-sync', 10);
    const result = await syncRememberedCourses(identity.clientId);
    return jsonNoStore({ ok: true, ...result }, 200, identity);
  } catch (error) {
    return errorResponse(error, identity);
  }
}
