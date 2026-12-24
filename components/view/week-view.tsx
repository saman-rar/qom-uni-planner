import formatClassTime from '@/lib/format-class-time';
import { isCourseScheduled, type Course } from '@/lib/course';
import { Dispatch, SetStateAction, useMemo } from 'react';

const hours = Array.from({ length: 13 }, (_, i) => i + 8);

interface WeekViewProps {
  days: string[];
  classes: Course[];
  setClassDetail: Dispatch<SetStateAction<Course | null>>;
  selectedIds: string[];
  colorMap: Record<string, string>;
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
}

const WeekView = ({
  days,
  classes,
  setClassDetail,
  selectedIds,
  setSelectedIds,
  colorMap,
}: WeekViewProps) => {
  const selected = useMemo(
    () => classes.filter((course) => selectedIds.includes(course.id)),
    [classes, selectedIds],
  );

  const toggleCourse = (course: Course) => {
    setSelectedIds((prev) =>
      prev.includes(course.id)
        ? prev.filter((id) => id !== course.id)
        : [...prev, course.id],
    );
  };

  const gridTemplateColumns = `64px repeat(${days.length}, minmax(0, 1fr))`;

  return (
    <div className='w-full min-w-160'>
      <div className='w-full'>
        <div
          className='grid bg-muted/25'
          style={{ gridTemplateColumns }}
        >
          <div className='border-l border-border' />
          {days.map((day) => (
            <div
              key={day}
              className='border-r border-b border-border px-2 py-3 text-center text-sm font-bold bg-chart-1/35'
            >
              {day}
            </div>
          ))}
        </div>
        <div
          className='relative grid'
          style={{ height: 780, gridTemplateColumns }}
        >
          <div className='relative border-l border-border bg-muted/10'>
            {hours.map((hour) => (
              <div
                key={hour}
                className='absolute left-0 right-0 text-center text-[11px] text-muted-foreground'
                style={{
                  top: `${((hour - 8) / 12) * 100}%`,
                  transform: 'translateY(-50%)',
                }}
              >
                {String(hour).padStart(2, '0')}:00
              </div>
            ))}
          </div>
          {days.map((day, dayIndex) => (
            <div key={day} className='relative border-r border-border border-b'>
              {hours.slice(0, -1).map((hour) => (
                <div
                  key={hour}
                  className='absolute left-0 right-0 border-t border-border/80'
                  style={{ top: `${((hour - 8) / 12) * 100}%` }}
                />
              ))}
              {selected
                .filter((course) => isCourseScheduled(course))
                .filter((course) => course.day === dayIndex)
                .map((course) => {
                  const clampedStart = Math.min(20, Math.max(8, course.start));
                  const clampedEnd = Math.min(20, Math.max(8, course.end));
                  const top = ((clampedStart - 8) / 12) * 100;
                  const height = ((clampedEnd - clampedStart) / 12) * 100;
                  return (
                    <button
                      key={course.id}
                      onClick={() => setClassDetail(course)}
                      className={`absolute left-1.5 right-1.5 overflow-hidden rounded-xl border p-2 text-right shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${colorMap[course.color]}`}
                      style={{
                        top: `calc(${top}% + 4px)`,
                        height: `calc(${height}% - 7px)`,
                      }}
                    >
                      <div className='text-xs font-extrabold leading-5'>
                        {course.title}
                      </div>
                      <div className='mt-1 truncate text-[10px] opacity-80'>
                        {course.professor}
                      </div>
                      <div className='mt-1 text-[10px] opacity-70'>
                        {formatClassTime(course.start)}-
                        {formatClassTime(course.end)}
                      </div>
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
export default WeekView;
