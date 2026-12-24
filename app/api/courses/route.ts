import type { NextRequest } from 'next/server';
import { resolveClient } from '@/lib/server/client-session';
import { getUserCourses } from '@/lib/server/course-store';
import { errorResponse, jsonNoStore } from '@/lib/server/api-utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const identity = resolveClient(request);
  try {
    const result = await getUserCourses(identity.clientId);
    return jsonNoStore(
      {
        ok: true,
        courses: result.courses,
        synced: result.synced,
        lastSyncedAt: result.lastSyncedAt,
        updatedAt: result.updatedAt,
      },
      200,
      identity,
    );
  } catch (error) {
    return errorResponse(error, identity);
  }
}
