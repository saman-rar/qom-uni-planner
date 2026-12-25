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

  const totalPages = Math.max(1, courses.length);
  const currentIndex = Math.min(
    activeIndex,
    Math.max(0, courses.length - 1),
  );
  const currentPage = currentIndex;

  useEffect(() => {
    if (activeIndex > courses.length - 1) {
      setActiveIndex(Math.max(0, courses.length - 1));
    }
  }, [activeIndex, courses.length]);

  const goToPage = (page: number) => {
    const targetIndex = Math.max(0, Math.min(totalPages - 1, page));
    setActiveIndex(targetIndex);
    const container = scrollRef.current;
    const child = container?.children[targetIndex];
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
    const containerRect = container.getBoundingClientRect();
    const isRtl = getComputedStyle(container).direction === 'rtl';
    const startEdge = isRtl ? containerRect.right : containerRect.left;

    let nearestIndex = currentIndex;
    let nearestDistance = Number.POSITIVE_INFINITY;

    Array.from(container.children).forEach((child, index) => {
      const rect = child.getBoundingClientRect();
      const childStart = isRtl ? rect.right : rect.left;
      const distance = Math.abs(childStart - startEdge);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    });

    if (nearestIndex !== activeIndex) setActiveIndex(nearestIndex);
  };

  const showControls = totalPages > 1;

  return (
    <section className='space-y-2'>
      <div className='flex flex-wrap items-center justify-between gap-2 px-1'>
        <div className='flex min-w-0 flex-1 flex-wrap items-center gap-2'>
          <h3 className='text-sm font-extrabold leading-6'>{title}</h3>
          {isCarousel && (
            <Badge variant='outline' className='shrink-0 text-[10px]'>
              {toPersianDigits(courses.length)} گروه
            </Badge>
          )}
        </div>

        {showControls && (
          <div className='flex items-center gap-1'>
            <span className='min-w-10 text-center text-[10px] text-muted-foreground'>
              {toPersianDigits(currentPage + 1)} از{' '}
              {toPersianDigits(totalPages)}
            </span>
            <Button
              type='button'
              variant='outline'
              size='icon-sm'
              className='size-7 rounded-lg'
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 0}
              aria-label='گروه قبلی درس'
            >
              <ChevronRight className='size-4' />
            </Button>
            <Button
              type='button'
              variant='outline'
              size='icon-sm'
              className='size-7 rounded-lg'
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= totalPages - 1}
              aria-label='گروه بعدی درس'
            >
              <ChevronLeft className='size-4' />
            </Button>

          </div>
        )}
      </div>

      <div
        ref={scrollRef}
        dir='rtl'
        onScroll={isCarousel ? handleScroll : undefined}
        className={cn(
          'flex items-stretch gap-2',
          isCarousel
            ? 'snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
            : 'overflow-hidden',
        )}
      >
        {courses.map((course) => {
          const isSelected = selectedIds.includes(course.id);
          const conflict = !isSelected && hasConflict(course, selected);

          return (
            <div
              key={course.id}
              className={cn(
                'min-w-0 shrink-0 snap-start',
                isCarousel
                  ? 'w-full min-w-full sm:w-[calc(50%-4px)] sm:min-w-[calc(50%-4px)]'
                  : 'w-full',
              )}
            >
              <article className='flex h-full flex-col rounded-2xl border border-border bg-muted/15 p-3 transition hover:bg-muted/25'>
                <div className='flex items-start justify-between gap-2'>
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

                <div className='mt-3 grid grid-cols-1 gap-2 text-[11px] text-muted-foreground sm:grid-cols-2'>
                  <span>کلاس: {scheduleLabel(course, days)}</span>
                  <span>ظرفیت: {course.capacity || '—'}</span>
                  <span className='sm:col-span-2'>
                    امتحان: {course.exam || 'اعلام‌نشده'}
                  </span>
                </div>

                <div className='mt-auto flex items-center justify-between gap-2 pt-3'>
                  <span
                    className={`text-[11px] ${conflict ? 'text-destructive' : 'text-muted-foreground'}`}
                  >
                    {conflict
                      ? 'تداخل زمانی'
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
              </article>
            </div>
          );
        })}
      </div>
    </section>
  );
}
