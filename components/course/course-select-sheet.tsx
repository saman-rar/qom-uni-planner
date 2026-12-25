import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/sheet';
import CourseSelect from './course-select';
import { type Course } from '@/lib/course';
import { Dispatch, ReactNode, SetStateAction } from 'react';
import { cn } from 'cn';

interface CourseSelectSheetProps {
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
  children: ReactNode;
}

export default function CourseSelectSheet({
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
  children,
}: CourseSelectSheetProps) {
  return (
    <Sheet modal>
      <SheetTrigger asChild className={cn(className)}>
        <Button variant='secondary'>{children}</Button>
      </SheetTrigger>
      <SheetContent
        dir='rtl'
        side='left'
        className='w-[92vw] gap-0 overflow-hidden p-0 data-[side=left]:w-[92vw] sm:max-w-md data-[side=left]:sm:max-w-md'
      >
        <CourseSelect
          className='h-full min-h-0 flex-1 rounded-none border-0'
          courses={courses}
          days={days}
          selectedIds={selectedIds}
          setSelectedIds={setSelectedIds}
          synced={synced}
          syncing={syncing}
          onLoginClick={onLoginClick}
          onSync={onSync}
          lastSyncedAt={lastSyncedAt}
        />
      </SheetContent>
    </Sheet>
  );
}
