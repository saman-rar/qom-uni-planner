'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Coffee,
  ExternalLink,
  Heart,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '../ui/button';

const SUPPORT_URL = 'https://reymit.ir/saman.rar';

export default function SupportUs() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [open]);

  return (
    <>
      <Button
        type='button'
        variant='outline'
        onClick={() => setOpen(true)}
        className='gap-1.5 border-amber-400/50 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200'
        aria-label='حمایت از ما'
        title='حمایت از ما'
      >
        <Coffee className='size-4' />
        <span className='sm:hidden'>حمایت</span>
        <span className='hidden sm:inline'>حمایت از ما</span>
      </Button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className='fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm'
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
          <div
            role='dialog'
            aria-modal='true'
            aria-labelledby='support-modal-title'
            className='relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-2xl'
          >
            <div className='pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-br from-amber-400/25 via-orange-400/10 to-transparent' />
            <div className='pointer-events-none absolute -left-12 -top-12 size-40 rounded-full bg-amber-400/20 blur-3xl' />
            <div className='pointer-events-none absolute -right-10 top-16 size-32 rounded-full bg-orange-400/15 blur-3xl' />

            <button
              type='button'
              onClick={() => setOpen(false)}
              className='absolute left-4 top-4 z-10 flex size-8 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground'
              aria-label='بستن'
            >
              <X className='size-4' />
            </button>

            <div className='relative px-6 pb-6 pt-8 text-center'>
              <div className='mx-auto flex size-20 items-center justify-center rounded-[2rem] border border-amber-300/40 bg-gradient-to-br from-amber-300/40 to-orange-400/30 shadow-lg shadow-amber-500/15'>
                <div className='flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-inner'>
                  <Coffee className='size-8' />
                </div>
              </div>

              <div className='mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-500/10 px-3 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300'>
                <Sparkles className='size-3.5' />
                حمایت از ما
              </div>

              <h2
                id='support-modal-title'
                className='mt-3 text-xl font-extrabold leading-8'
              >
                یه فنجون قهوه مهمونم کن؟
              </h2>
              <p className='mt-2 text-sm leading-7 text-muted-foreground'>
                این برنامه با عشق و کلی کد نوشته شده تا انتخاب واحد برات
                راحت‌تر و دقیق‌تر باشه. اگه دوستش داری، با یه فنجون قهوه
                انرژی ادامه‌ی راه و بهترشدنش رو بهم بده.
              </p>

              <div className='mt-5 grid grid-cols-3 gap-2 text-[11px]'>
                <div className='rounded-2xl border border-border bg-muted/25 px-2 py-2.5'>
                  <span className='block text-base'>☕</span>
                  <span className='mt-1 block font-bold text-muted-foreground'>
                    یه قهوه
                  </span>
                </div>
                <div className='rounded-2xl border border-border bg-muted/25 px-2 py-2.5'>
                  <span className='block text-base'>💻</span>
                  <span className='mt-1 block font-bold text-muted-foreground'>
                    چند خط کد
                  </span>
                </div>
                <div className='rounded-2xl border border-border bg-muted/25 px-2 py-2.5'>
                  <span className='block text-base'>❤️</span>
                  <span className='mt-1 block font-bold text-muted-foreground'>
                    کلی انرژی
                  </span>
                </div>
              </div>

              <a
                href={SUPPORT_URL}
                target='_blank'
                rel='noopener noreferrer'
                className='mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-amber-500 to-orange-500 px-5 text-sm font-extrabold text-white shadow-lg shadow-orange-500/25 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-500/30 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
              >
                <Heart className='size-4 fill-current' />
                دعوت به قهوه
                <ExternalLink className='size-4' />
              </a>

              <button
                type='button'
                onClick={() => setOpen(false)}
                className='mt-3 text-xs text-muted-foreground transition hover:text-foreground'
              >
                شاید یه وقت دیگه
              </button>
            </div>
          </div>
          </div>,
          document.body,
        )}
    </>
  );
}
