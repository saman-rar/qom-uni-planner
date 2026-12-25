'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { Course } from '@/lib/course';
import Header from './layout/header';
import View from './view/view';
import CourseSelect from './course/course-select';
import CourseDetailModal from './course-detail-modal';
import { Button } from './ui/button';
import { Card } from './ui/card';
import SelectionGuide from './guide/guide';
import CourseSelectSheet from './course/course-select-sheet';
import BehsatanAuthModal from './behsatan/behsatan-auth-modal';

const days = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنجشنبه',
];

export function CoursePlanner() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [courseDetail, setCoureDetail] = useState<Course | null>(null);
  const [selectionGuide, setSelectionGuide] = useState<
    'general' | 'special' | null
  >(null);

  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [synced, setSynced] = useState(false);
  const [remembered, setRemembered] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const openLogin = useCallback(() => {
    setAuthNotice(null);
    setAuthOpen(true);
  }, []);
  const closeAuth = useCallback(() => {
    setAuthOpen(false);
    setAuthNotice(null);
  }, []);

  const loadCourses = useCallback(async (signal?: AbortSignal) => {
    setLoadState('loading');
    try {
      const response = await fetch('/api/courses', {
        credentials: 'same-origin',
        cache: 'no-store',
        signal,
      });
      const data = await response.json();
      if (!response.ok || data?.ok !== true || !Array.isArray(data.courses)) {
        throw new Error('Failed to load courses');
      }
      const loadedCourses = data.courses as Course[];
      setCourses(loadedCourses);
      setSynced(data.synced === true);
      setRemembered(data.remembered === true);
      setLastSyncedAt(
        typeof data.lastSyncedAt === 'string' ? data.lastSyncedAt : null,
      );
      setSelectedIds((prev) =>
        prev.filter((id) => loadedCourses.some((course) => course.id === id)),
      );
      setLoadState('ready');
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') return;
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadCourses(controller.signal);
    return () => controller.abort();
  }, [loadCourses]);

  useEffect(() => {
    if (!courseDetail) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCoureDetail(null);
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [courseDetail]);

  const applyImported = (result: {
    courses: Course[];
    lastSyncedAt: string | null;
    remembered?: boolean;
  }) => {
    setCourses(result.courses);
    setSynced(true);
    setLastSyncedAt(result.lastSyncedAt);
    if (typeof result.remembered === 'boolean') {
      setRemembered(result.remembered);
    }
    setAuthOpen(false);
    setAuthNotice(null);
    setCoureDetail(null);
    setSelectedIds((prev) =>
      prev.filter((id) =>
        result.courses.some((course) => course.id === id),
      ),
    );
  };

  const handleSyncClick = async () => {
    if (syncing) return;
    if (!remembered) {
      openLogin();
      return;
    }

    setSyncing(true);
    try {
      const response = await fetch('/api/behsatan/session/sync', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data?.ok === true && Array.isArray(data.courses)) {
        applyImported({
          courses: data.courses as Course[],
          lastSyncedAt:
            typeof data.lastSyncedAt === 'string' ? data.lastSyncedAt : null,
          remembered: true,
        });
        return;
      }

      if (data?.error?.code === 'SESSION_EXPIRED' || response.status === 401) {
        setRemembered(false);
        setAuthNotice(
          'نشست ذخیره‌شده بهستان منقضی شده است. لطفاً دوباره وارد شوید.',
        );
      } else {
        setAuthNotice('همگام‌سازی خودکار انجام نشد. لطفاً دوباره وارد شوید.');
      }
      setAuthOpen(true);
    } catch {
      setAuthNotice(
        'ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید یا وارد شوید.',
      );
      setAuthOpen(true);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <main>
      <div className='min-h-screen bg-background text-foreground transition-colors'>
        <div className='mx-auto flex min-h-screen max-w-[1700px] flex-col p-3 lg:p-5'>
          <Header
            onSync={() => {
              void handleSyncClick();
            }}
            syncing={syncing}
          />

          {loadState === 'loading' && (
            <Card className='mx-auto mt-4 flex w-full max-w-3xl items-center justify-center gap-2 rounded-3xl p-10 text-sm text-muted-foreground'>
              <RefreshCw className='size-4 animate-spin' />
              در حال بارگذاری دروس...
            </Card>
          )}

          {loadState === 'error' && (
            <Card className='mx-auto mt-4 flex w-full max-w-3xl flex-col items-center gap-3 rounded-3xl p-10 text-center'>
              <p className='text-sm font-bold'>
                دریافت اطلاعات دروس با خطا مواجه شد.
              </p>
              <Button
                type='button'
                variant='outline'
                onClick={() => void loadCourses()}
              >
                <RefreshCw className='size-4' />
                تلاش مجدد
              </Button>
            </Card>
          )}

          {loadState === 'ready' && (
            <section className='grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(0,1fr)_470px]'>
              <View
                courses={courses}
                days={days}
                selectedIds={selectedIds}
                setSelectedIds={setSelectedIds}
                setCourseDetail={setCoureDetail}
              />

              <div className='order-1 xl:order-2'>
                <div className='sticky top-2 right-0 mb-3 flex flex-wrap gap-2 rounded-3xl bg-foreground/5 p-2 text-xs backdrop-blur-xl dark:bg-foreground/5 sm:mb-5 sm:p-3 sm:text-sm xl:relative xl:text-base'>
                  <Button
                    onClick={() => setSelectionGuide('special')}
                    className='min-w-[96px] flex-1 py-4 sm:min-w-[110px] sm:py-5'
                    variant={'secondary'}
                  >
                    چارت هشت ترم
                  </Button>
                  <Button
                    onClick={() => setSelectionGuide('general')}
                    className='min-w-[96px] flex-1 py-4 sm:min-w-[110px] sm:py-5'
                    variant={'secondary'}
                  >
                    راهنمای دروس عمومی
                  </Button>
                  <CourseSelectSheet
                    className='flex min-w-[80px] flex-1 py-4 sm:min-w-[90px] sm:py-5 xl:hidden'
                    courses={courses}
                    days={days}
                    selectedIds={selectedIds}
                    setSelectedIds={setSelectedIds}
                    synced={synced}
                    syncing={syncing}
                    onLoginClick={() => {
                      void handleSyncClick();
                    }}
                    onSync={() => {
                      void handleSyncClick();
                    }}
                    lastSyncedAt={lastSyncedAt}
                  >
                    دروس
                  </CourseSelectSheet>
                </div>
                <div className='hidden xl:block'>
                  <CourseSelect
                    className='max-h-[calc(100vh-118px)]'
                    courses={courses}
                    days={days}
                    selectedIds={selectedIds}
                    setSelectedIds={setSelectedIds}
                    synced={synced}
                    syncing={syncing}
                    onLoginClick={() => {
                      void handleSyncClick();
                    }}
                    onSync={() => {
                      void handleSyncClick();
                    }}
                    lastSyncedAt={lastSyncedAt}
                  />
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <CourseDetailModal
        courseDetail={courseDetail}
        setCourseDetail={setCoureDetail}
        setSelectedIds={setSelectedIds}
      />
      <SelectionGuide guide={selectionGuide} setGuide={setSelectionGuide} />
      <BehsatanAuthModal
        open={authOpen}
        onClose={closeAuth}
        onImported={applyImported}
        notice={authNotice}
      />
    </main>
  );
}
