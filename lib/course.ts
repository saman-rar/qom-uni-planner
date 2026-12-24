export type UserGender = 'male' | 'female';

/**
 * Behsatan's report uses C1 like "1211093_01" (course code + class/group)
 * and some views may expose "01_1211093" (class/group + course code).
 * Both segments are numeric in the report, with the course code normally
 * being the longer segment. For non-standard formats, fall back to the
 * longest segment so sections of the same course share one family key.
 */
export function getCourseBaseCode(code: string): string {
  const trimmed = code.trim();
  if (!trimmed) return trimmed;
  const parts = trimmed.split('_').filter(Boolean);
  if (parts.length < 2) return trimmed;

  const longest = [...parts].sort((a, b) => {
    if (b.length !== a.length) return b.length - a.length;
    return parts.indexOf(b) - parts.indexOf(a);
  })[0];

  return longest ?? trimmed;
}

export type Course = {
  id: string;
  code: string;
  title: string;
  units: number;
  professor: string;
  capacity: string;
  faculty: string;
  group: string;
  day: number;
  start: number;
  end: number;
  exam: string;
  color: string;
};

export const COURSE_COLORS = [
  'cyan',
  'indigo',
  'emerald',
  'amber',
  'rose',
  'violet',
  'blue',
  'fuchsia',
  'teal',
] as const;

export const ALL_FILTER_VALUE = 'همه';

export const UNKNOWN_DAY = -1;

export function colorForCourse(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return COURSE_COLORS[hash % COURSE_COLORS.length];
}

export function isCourseScheduled(course: Pick<Course, 'day' | 'start' | 'end'>) {
  return course.day >= 0 && course.end > course.start;
}
