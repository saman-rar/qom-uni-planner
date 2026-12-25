import { RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Dispatch, SetStateAction } from 'react';
import { ALL_FILTER_VALUE } from '@/lib/course';
import CustomComboBox from '../custom/custom-combobox';

interface CourseFilterProps {
  faculty: string;
  setFaculty: Dispatch<SetStateAction<string>>;
  group: string;
  setGroup: Dispatch<SetStateAction<string>>;
  query: string;
  setQuery: Dispatch<SetStateAction<string>>;
  faculties: string[];
  groups: string[];
  lastSyncedAt?: string | null;
  onSync?: () => void;
  syncing?: boolean;
}

const CourseFilter = ({
  faculty,
  setFaculty,
  group,
  setGroup,
  query,
  setQuery,
  faculties,
  groups,
  lastSyncedAt,
  onSync,
  syncing = false,
}: CourseFilterProps) => {
  return (
    <div className='border-b border-border px-3 pb-3 pt-3 sm:px-4 sm:pb-4 sm:pt-4'>
      <div className='mb-3 flex items-start justify-between gap-2'>
        <div className='min-w-0'>
          <h2 className='font-extrabold'>دروس ارائه‌شده</h2>
          <p className='mt-1 text-xs text-muted-foreground'>
            {lastSyncedAt
              ? `آخرین همگام‌سازی: ${new Date(lastSyncedAt).toLocaleDateString('fa-IR')}`
              : 'دروس دریافت‌شده از سامانه بهستان'}
          </p>
        </div>
        {onSync && (
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={onSync}
            disabled={syncing}
            className='h-9 shrink-0 gap-1.5 whitespace-nowrap px-2.5 text-xs'
          >
            {syncing ? (
              <RefreshCw className='size-3.5 animate-spin' />
            ) : (
              <ShieldCheck className='size-3.5' />
            )}
            {syncing ? 'در حال همگام‌سازی...' : 'همگام‌سازی با بهستان'}
          </Button>
        )}
      </div>
      <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
        <label className='space-y-1.5 text-xs text-muted-foreground'>
          <CustomComboBox
            emptyText='هیچ دانشکده‌ای پیدا نشد.'
            placeholder='دانشکده'
            items={[ALL_FILTER_VALUE, ...faculties]}
            value={faculty}
            onValueChange={setFaculty}
          />
        </label>
        <label className='space-y-1.5 text-xs text-muted-foreground'>
          <CustomComboBox
            emptyText='هیچ رشته‌ای پیدا نشد.'
            placeholder='رشته تحصیلی'
            items={[ALL_FILTER_VALUE, ...groups]}
            value={group}
            onValueChange={setGroup}
          />
        </label>
      </div>
      <div className='relative mt-3'>
        <Search className='absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='نام درس، کد یا استاد...'
          className='pr-9'
        />
      </div>
    </div>
  );
};
export default CourseFilter;
