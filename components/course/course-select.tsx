'use client';

import { Dispatch, SetStateAction, useMemo, useState } from 'react';
import { Card } from '../ui/card';
import CourseFilter from './course-filter';
import CourseList from './course-list';
import { ALL_FILTER_VALUE, type Course } from '@/lib/course';
import { cn } from 'cn';

interface CourseSelectProps {
  courses: Course[];
  selectedIds: string[];
  days: string[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  lastSyncedAt?: string | null;
  className?: string;
}

const CourseSelect = ({
  courses,
  days,
  selectedIds,
  setSelectedIds,
  lastSyncedAt,
  className,
}: CourseSelectProps) => {
  const [query, setQuery] = useState('');
  const [faculty, setFaculty] = useState(ALL_FILTER_VALUE);
  const [group, setGroup] = useState(ALL_FILTER_VALUE);

  const faculties = useMemo(
    () =>
      Array.from(
        new Set(
          courses
            .map((course) => course.faculty)
            .filter((value) => value && value !== 'اعلام‌نشده'),
        ),
      ).sort((a, b) => a.localeCompare(b, 'fa')),
    [courses],
  );

  const groups = useMemo(
    () =>
      Array.from(
        new Set(
          courses
            .map((course) => course.group)
            .filter((value) => value && value !== 'اعلام‌نشده'),
        ),
      ).sort((a, b) => a.localeCompare(b, 'fa')),
    [courses],
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesSearch =
        !normalized ||
        `${course.title} ${course.code} ${course.professor}`
          .toLowerCase()
          .includes(normalized);
      const matchesFaculty =
        faculty === ALL_FILTER_VALUE || course.faculty === faculty;
      const matchesGroup = group === ALL_FILTER_VALUE || course.group === group;
      return matchesSearch && matchesFaculty && matchesGroup;
    });
  }, [courses, query, faculty, group]);

  return (
    <Card
      className={cn('flex min-h-[650px] flex-col overflow-hidden', className)}
    >
      <CourseFilter
        faculty={faculty}
        setFaculty={setFaculty}
        group={group}
        setGroup={setGroup}
        query={query}
        setQuery={setQuery}
        faculties={faculties}
        groups={groups}
        lastSyncedAt={lastSyncedAt}
      />
      <CourseList
        courses={courses}
        filtered={filtered}
        days={days}
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
      />
    </Card>
  );
};
export default CourseSelect;
