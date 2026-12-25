import { Dispatch, SetStateAction, useMemo, useState } from 'react';
import { getCourseBaseCode, type Course } from '@/lib/course';
import CourseSwapModal from './course-swap-modal';
import CourseFamilyCard from './course-family-card';

interface CourseListProps {
  courses: Course[];
  filtered: Course[];
  selectedIds: string[];
  days: string[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
}

const CourseList = ({
  filtered,
  selectedIds,
  setSelectedIds,
  courses,
  days,
}: CourseListProps) => {
  const selected = useMemo(
    () => courses.filter((course) => selectedIds.includes(course.id)),
    [courses, selectedIds],
  );

  const [pendingSwap, setPendingSwap] = useState<{
    course: Course;
    existing: Course;
  } | null>(null);

  const groups = useMemo(() => {
    const byFamily = new Map<string, Course[]>();
    for (const course of filtered) {
      const baseCode = getCourseBaseCode(course.code);
      const familyKey = baseCode && baseCode !== '—' ? baseCode : course.id;
      const existing = byFamily.get(familyKey);
      if (existing) existing.push(course);
      else byFamily.set(familyKey, [course]);
    }

    return Array.from(byFamily.entries()).map(([key, familyCourses]) => ({
      key,
      title: familyCourses[0]?.title ?? '',
      courses: familyCourses,
    }));
  }, [filtered]);

  const toggleCourse = (course: Course) => {
    if (selectedIds.includes(course.id)) {
      setSelectedIds((prev) => prev.filter((id) => id !== course.id));
      return;
    }

    const baseCode = getCourseBaseCode(course.code);
    const sameFamily = selected.filter(
      (item) =>
        item.id !== course.id &&
        getCourseBaseCode(item.code) === baseCode,
    );

    if (sameFamily.length > 0) {
      setPendingSwap({ course, existing: sameFamily[0] });
      return;
    }

    setSelectedIds((prev) => [...prev, course.id]);
  };

  const confirmSwap = () => {
    if (!pendingSwap) return;
    const newCourse = pendingSwap.course;
    const baseCode = getCourseBaseCode(newCourse.code);
    setSelectedIds((prev) => {
      const idsToRemove = prev.filter((id) => {
        const existing = courses.find((course) => course.id === id);
        return (
          existing !== undefined &&
          existing.id !== newCourse.id &&
          getCourseBaseCode(existing.code) === baseCode
        );
      });
      return [
        ...prev.filter((id) => !idsToRemove.includes(id)),
        newCourse.id,
      ];
    });
    setPendingSwap(null);
  };

  return (
    <>
      <div className='flex-1 space-y-3 overflow-y-auto p-2 sm:p-3'>
        {groups.map((group) => (
          <CourseFamilyCard
            key={group.key}
            title={group.title}
            courses={group.courses}
            days={days}
            selectedIds={selectedIds}
            selected={selected}
            onToggle={toggleCourse}
          />
        ))}

        {filtered.length === 0 && (
          <div className='rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground'>
            {courses.length === 0
              ? 'درسی از سامانه بهستان دریافت نشده است.'
              : 'درسی با این فیلتر پیدا نشد.'}
          </div>
        )}
      </div>
      {pendingSwap && (
        <CourseSwapModal
          course={pendingSwap.course}
          existing={pendingSwap.existing}
          days={days}
          onConfirm={confirmSwap}
          onCancel={() => setPendingSwap(null)}
        />
      )}
    </>
  );
};
export default CourseList;
