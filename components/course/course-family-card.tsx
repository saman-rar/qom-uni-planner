'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from 'cn';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  isCourseScheduled,
  type Course,
} from '@/lib/course';
import formatClassTime from '@/lib/format-class-time';
import toPersianDigits from '@/lib/format-digits';

interface CourseFamilyCardProps {
  title: string;
  courses: Course[];
  days: string[];
  selectedIds: string[];
  selected: Course[];
  onToggle: (course: Course) => void;
}

function scheduleLabel(course: Course, days: string[]) {
  const dayLabel =
    course.day >= 0 && course.day < days.length ? days[course.day] : null;
  if (course.end > course.start) {
    const time = `${formatClassTime(course.start)}–${formatClassTime(course.end)}`;
    return dayLabel ? `${dayLabel} ${time}` : time;
  }
  return dayLabel ? `${dayLabel} — ساعت اعلام نشده` : 'زمان اعلام نشده';
}

function hasConflict(course: Course, selected: Course[]) {
  if (!isCourseScheduled(course)) return false;
  return selected.some(
    (item) =>
      isCourseScheduled(item) &&
      item.day === course.day &&
      Math.max(item.start, course.start) < Math.min(item.end, course.end),
  );
}

export default function CourseFamilyCard({
  title,
  courses,
  days,
  selectedIds,
  selected,
  onToggle,
}: CourseFamilyCardProps) {
  const isCarousel = courses.length > 1;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(() => {
    const selectedIndex = courses.findIndex((course) =>
      selectedIds.includes(course.id),
    );
    return selectedIndex >= 0 ? selectedIndex : 0;
  });
  const currentIndex = Math.min(
    activeIndex,
    Math.max(0, courses.length - 1),
  );

  useEffect(() => {
    if (activeIndex > courses.length - 1) {
      setActiveIndex(Math.max(0, courses.length - 1));
    }
  }, [activeIndex, courses.length]);

  const goToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(courses.length - 1, index));
    setActiveIndex(clamped);
    const container = scrollRef.current;
    const child = container?.children[clamped];
    if (child instanceof HTMLElement) {
      child.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'start',
      });
    }
  };

  const handleScroll = () => {
    const container = scrollRef.current;
    if (!container) return;
    const containerLeft = container.getBoundingClientRect().left;
    let nearestIndex = activeIndex;
    let nearestDistance = Number.POSITIVE_INFINITY;

    Array.from(container.children).forEach((child, index) => {
      const rect = child.getBoundingClientRect();
      const distance = Math.abs(rect.left - containerLeft);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    });

    if (nearestIndex !== activeIndex) setActiveIndex(nearestIndex);
  };

  return (
    <article className='overflow-hidden rounded-2xl border border-border bg-muted/15 transition hover:bg-muted/25'>
      <div className='flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-3 py-2.5'>
        <div className='flex min-w-0 items-center gap-2'>
          <h3 className='truncate text-sm font-extrabold'>{title}</h3>
          {isCarousel && (
            <Badge variant='outline' className='shrink-0 text-[10px]'>
              {toPersianDigits(courses.length)} گروه
            </Badge>
          )}
        </div>

        {isCarousel && (
          <div className='flex items-center gap-1'>
            <span className='min-w-10 text-center text-[10px] text-muted-foreground'>
              {toPersianDigits(currentIndex + 1)} از{' '}
              {toPersianDigits(courses.length)}
            </span>
            <Button
              type='button'
              variant='outline'
              size='icon-sm'
              className='size-7 rounded-lg'
              onClick={() => goToIndex(currentIndex + 1)}
              disabled={currentIndex >= courses.length - 1}
              aria-label='گروه بعدی درس'
            >
              <ChevronLeft className='size-4' />
            </Button>
            <Button
              type='button'
              variant='outline'
              size='icon-sm'
              className='size-7 rounded-lg'
              onClick={() => goToIndex(currentIndex - 1)}
              disabled={currentIndex <= 0}
              aria-label='گروه قبلی درس'
            >
              <ChevronRight className='size-4' />
            </Button>
          </div>
        )}
      </div>

      <div
        ref={scrollRef}
        onScroll={isCarousel ? handleScroll : undefined}
        className={cn(
          'flex snap-x snap-mandatory',
          isCarousel &&
            'overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        )}
      >
        {courses.map((course) => {
          const isSelected = selectedIds.includes(course.id);
          const conflict = !isSelected && hasConflict(course, selected);

          return (
            <div
              key={course.id}
              className='min-w-full snap-start p-3'
            >
              <div className='flex h-full flex-col'>
                <div className='flex items-start justify-between gap-3'>
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-bold'>
                      {course.professor}
                    </p>
                    <p className='mt-1 text-[10px] text-muted-foreground'>
                      {course.code}
                    </p>
                  </div>
                  <Badge className='shrink-0'>
                    {course.units > 0
                      ? `${toPersianDigits(course.units)} واحد`
                      : 'واحد نامشخص'}
                  </Badge>
                </div>

                <div className='mt-3 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground'>
                  <span>کلاس: {scheduleLabel(course, days)}</span>
                  <span>ظرفیت: {course.capacity || '—'}</span>
                  <span className='col-span-2'>
                    امتحان: {course.exam || 'اعلام‌نشده'}
                  </span>
                </div>

                <div className='mt-auto flex items-center justify-between gap-2 pt-3'>
                  <span
                    className={`text-[11px] ${conflict ? 'text-destructive' : 'text-muted-foreground'}`}
                  >
                    {conflict
                      ? 'تداخل زمانی با برنامه فعلی'
                      : isSelected
                        ? 'به برنامه اضافه شده'
                        : 'آماده افزودن'}
                  </span>
                  <Button
                    type='button'
                    size='sm'
                    variant={isSelected ? 'outline' : 'default'}
                    onClick={() => onToggle(course)}
                  >
                    {isSelected ? (
                      <>
                        <Check className='size-3.5' /> افزوده شد
                      </>
                    ) : (
                      'افزودن'
                    )}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
