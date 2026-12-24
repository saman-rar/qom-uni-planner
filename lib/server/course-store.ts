import { createHash, randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { colorForCourse, type Course } from '../course.ts';

export type StoredCourseCollection = {
  courses: Course[];
  lastSyncedAt: string;
  updatedAt: string;
  source: 'behsatan';
};

type CourseStoreFile = {
  version: 1;
  users: Record<string, StoredCourseCollection>;
};

export type CourseSyncStats = {
  inserted: number;
  updated: number;
  removed: number;
  total: number;
};

export type UserCoursesResult = {
  courses: Course[];
  synced: boolean;
  lastSyncedAt: string | null;
  updatedAt: string | null;
};

function getDataFilePath(): string {
  const customDir = process.env.QOM_DATA_DIR?.trim();
  const baseDir = customDir
    ? path.resolve(customDir)
    : path.join(process.cwd(), '.data');
  return path.join(baseDir, 'courses.json');
}

function userStorageKey(clientId: string): string {
  return createHash('sha256').update(clientId).digest('hex');
}

function emptyStore(): CourseStoreFile {
  return { version: 1, users: {} };
}

async function readStore(): Promise<CourseStoreFile> {
  try {
    const content = await fs.readFile(getDataFilePath(), 'utf8');
    const parsed = JSON.parse(content) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return emptyStore();
    }
    const record = parsed as Partial<CourseStoreFile>;
    if (!record.users || typeof record.users !== 'object') return emptyStore();
    return { version: 1, users: record.users };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') return emptyStore();
    if (error instanceof SyntaxError) return emptyStore();
    throw error;
  }
}

async function writeStore(store: CourseStoreFile): Promise<void> {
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
  __qomCourseStoreQueue?: Promise<void>;
};

async function withStoreLock<T>(operation: () => Promise<T>): Promise<T> {
  const globalStore = globalThis as GlobalWithLock;
  const previous = globalStore.__qomCourseStoreQueue ?? Promise.resolve();
  let release: () => void = () => undefined;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalStore.__qomCourseStoreQueue = previous.then(() => current);
  await previous;
  try {
    return await operation();
  } finally {
    release();
  }
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function normalizeCourse(value: unknown): Course | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const id = typeof record.id === 'string' ? record.id.trim() : '';
  if (!id) return null;
  const code = typeof record.code === 'string' ? record.code : 'â€”';
  const title = typeof record.title === 'string' ? record.title.trim() : '';
  if (!title) return null;

  return {
    id,
    code,
    title,
    units: Math.max(0, toFiniteNumber(record.units)),
    professor:
      typeof record.professor === 'string' && record.professor.trim()
        ? record.professor
        : 'Ø§Ø¹Ù„Ø§Ù…â€ŒÙ†Ø´Ø¯Ù‡',
    capacity:
      typeof record.capacity === 'string' && record.capacity.trim()
        ? record.capacity
        : 'â€”',
    faculty:
      typeof record.faculty === 'string' && record.faculty.trim()
        ? record.faculty
        : 'Ø§Ø¹Ù„Ø§Ù…â€ŒÙ†Ø´Ø¯Ù‡',
    group:
      typeof record.group === 'string' && record.group.trim()
        ? record.group
        : 'Ø§Ø¹Ù„Ø§Ù…â€ŒÙ†Ø´Ø¯Ù‡',
    day:
      typeof record.day === 'number' && Number.isFinite(record.day)
        ? record.day
        : -1,
    start: Math.max(0, toFiniteNumber(record.start)),
    end: Math.max(0, toFiniteNumber(record.end)),
    exam:
      typeof record.exam === 'string' && record.exam.trim()
        ? record.exam
        : 'Ø§Ø¹Ù„Ø§Ù…â€ŒÙ†Ø´Ø¯Ù‡',
    color:
      typeof record.color === 'string' && record.color.trim()
        ? record.color
        : colorForCourse(id),
  };
}

function normalizeCourses(courses: unknown[]): Course[] {
  const byId = new Map<string, Course>();
  for (const item of courses) {
    const course = normalizeCourse(item);
    if (course) byId.set(course.id, course);
  }
  return Array.from(byId.values());
}

function coursesEqual(a: Course, b: Course): boolean {
  return (
    a.id === b.id &&
    a.code === b.code &&
    a.title === b.title &&
    a.units === b.units &&
    a.professor === b.professor &&
    a.capacity === b.capacity &&
    a.faculty === b.faculty &&
    a.group === b.group &&
    a.day === b.day &&
    a.start === b.start &&
    a.end === b.end &&
    a.exam === b.exam &&
    a.color === b.color
  );
}

export async function getUserCourses(
  clientId: string,
): Promise<UserCoursesResult> {
  const store = await readStore();
  const record = store.users[userStorageKey(clientId)];
  if (!record) {
    return { courses: [], synced: false, lastSyncedAt: null, updatedAt: null };
  }
  return {
    courses: normalizeCourses(Array.isArray(record.courses) ? record.courses : []),
    synced: true,
    lastSyncedAt: record.lastSyncedAt ?? null,
    updatedAt: record.updatedAt ?? null,
  };
}

export async function syncUserCourses(
  clientId: string,
  incomingCourses: Course[],
): Promise<{
  record: StoredCourseCollection;
  stats: CourseSyncStats;
}> {
  return withStoreLock(async () => {
    const store = await readStore();
    const key = userStorageKey(clientId);
    const existingRecord = store.users[key];
    const existingCourses = normalizeCourses(
      Array.isArray(existingRecord?.courses) ? existingRecord!.courses : [],
    );
    const existingById = new Map(
      existingCourses.map((course) => [course.id, course]),
    );

    const incoming = normalizeCourses(incomingCourses);
    const incomingIds = new Set(incoming.map((course) => course.id));

    let inserted = 0;
    let updated = 0;
    let removed = 0;

    for (const course of incoming) {
      const existing = existingById.get(course.id);
      if (!existing) {
        inserted += 1;
      } else if (!coursesEqual(existing, course)) {
        updated += 1;
      }
    }
    for (const existing of existingCourses) {
      if (!incomingIds.has(existing.id)) removed += 1;
    }

    const now = new Date().toISOString();
    const record: StoredCourseCollection = {
      courses: incoming,
      lastSyncedAt: now,
      updatedAt: now,
      source: 'behsatan',
    };

    // Only the current client's course collection is replaced; other users'
    // stored courses are left untouched.
    store.users[key] = record;
    await writeStore(store);

    return {
      record,
      stats: {
        inserted,
        updated,
        removed,
        total: incoming.length,
      },
    };
  });
}
