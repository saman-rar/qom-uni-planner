'use client';

import { Dispatch, SetStateAction, useMemo, useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import CourseFilter from './course-filter';
import CourseList from './course-list';
import { ALL_FILTER_VALUE, type Course } from '@/lib/course';
import { cn } from 'cn';

interface CourseSelectProps {
  courses: Course[];
  selectedIds: string[];
  days: string[];
  synced: boolean;
  syncing?: boolean;
  onLoginClick: () => void;
  onSync?: () => void;
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  lastSyncedAt?: string | null;
  className?: string;
}

const CourseSelect = ({
  courses,
  days,
  selectedIds,
  setSelectedIds,
  synced,
  syncing = false,
  onLoginClick,
  onSync,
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

  if (!synced) {
    return (
      <Card
        className={cn(
          'flex min-h-[420px] flex-col overflow-hidden xl:min-h-[650px]',
          className,
        )}
      >
        <div className='border-b border-border px-4 pb-4 pt-4'>
          <div className='flex items-center justify-between gap-2'>
            <div>
              <h2 className='font-extrabold'>دروس ارائه‌شده</h2>
              <p className='mt-1 text-xs text-muted-foreground'>
                برای مشاهده لیست دروس ابتدا وارد سامانه بهستان شوید.
              </p>
            </div>
            <ShieldCheck
              className='size-4 text-muted-foreground'
              aria-hidden
            />
          </div>
        </div>
        <div className='flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center'>
          <div className='flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary'>
            <ShieldCheck className='size-7' />
          </div>
          <div className='max-w-sm space-y-2'>
            <h3 className='text-base font-extrabold leading-7'>
              برای دریافت لیست دروس باید در سامانه بهستان وارد شوید
            </h3>
            <p className='text-xs leading-6 text-muted-foreground'>
              برای مشاهده دروس ارائه‌شده دانشگاه، با حساب کاربری خود در سامانه
              جامع دانشگاهی بهستان وارد شوید.
            </p>
          </div>
          <Button
            type='button'
            onClick={onLoginClick}
            className='h-11 px-6'
            disabled={syncing}
          >
            {syncing ? (
              <Loader2 className='size-4 animate-spin' />
            ) : (
              <ShieldCheck className='size-4' />
            )}
            {syncing ? 'در حال همگام‌سازی...' : 'ورود به سامانه بهستان'}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        'flex min-h-[420px] flex-col overflow-hidden xl:min-h-[650px]',
        className,
      )}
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
        onSync={onSync}
        syncing={syncing}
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
