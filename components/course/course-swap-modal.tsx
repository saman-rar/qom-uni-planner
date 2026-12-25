import { useEffect } from 'react';
import {
  ArrowLeftRight,
  CalendarDays,
  UserRound,
  X,
} from 'lucide-react';
import type { Course } from '@/lib/course';
import formatClassTime from '@/lib/format-class-time';
import { Button } from '../ui/button';

interface CourseSwapModalProps {
  course: Course;
  existing: Course;
  days: string[];
  onConfirm: () => void;
  onCancel: () => void;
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

function CourseSummary({
  course,
  days,
  tone,
}: {
  course: Course;
  days: string[];
  tone: 'current' | 'next';
}) {
  return (
    <div
      className={
        tone === 'current'
          ? 'rounded-2xl border border-border bg-muted/20 p-3.5'
          : 'rounded-2xl border border-primary/30 bg-primary/[0.06] p-3.5'
      }
    >
      <p className="mb-2 text-[11px] font-medium text-muted-foreground">
        {tone === 'current' ? 'درس انتخاب‌شده فعلی' : 'درس جدید'}
      </p>
      <p className="text-sm font-extrabold">{course.title}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{course.code}</p>
      <div className="mt-3 space-y-2 text-xs">
        <div className="flex items-center gap-2">
          <UserRound className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="font-medium">{course.professor}</span>
        </div>
        <div className="flex items-center gap-2">
          <CalendarDays className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="font-medium">{scheduleLabel(course, days)}</span>
        </div>
      </div>
    </div>
  );
}

export default function CourseSwapModal({
  course,
  existing,
  days,
  onConfirm,
  onCancel,
}: CourseSwapModalProps) {
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onCancel]);

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-4'
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-swap-title"
        className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-border bg-card text-card-foreground shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border bg-muted/20 p-4 sm:gap-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:size-11">
              <ArrowLeftRight className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-primary">
                تداخل کد درس
              </p>
              <h3
                id="course-swap-title"
                className="mt-1 text-base font-extrabold sm:text-lg"
              >
                جایگزینی این استاد و ساعت؟
              </h3>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onCancel}
            aria-label="بستن"
          >
            <X className="size-5" />
          </Button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <p className="text-sm leading-7 text-muted-foreground">
            این درس با درس انتخاب‌شده‌ی شما کد یکسانی دارد. آیا مطمئن هستید که
            این استاد و ساعت را با این استاد و ساعت عوض کنید؟
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <CourseSummary course={existing} days={days} tone="current" />
            <CourseSummary course={course} days={days} tone="next" />
          </div>
        </div>

        <div className="flex gap-2 border-t border-border bg-muted/15 px-3 py-2">
          <Button
            variant="outline"
            className="flex-1 rounded-xl py-4"
            onClick={onCancel}
          >
            انصراف
          </Button>
          <Button
            className="flex-1 rounded-xl py-4"
            onClick={onConfirm}
          >
            بله، جایگزین کن
          </Button>
        </div>
      </div>
    </div>
  );
}
