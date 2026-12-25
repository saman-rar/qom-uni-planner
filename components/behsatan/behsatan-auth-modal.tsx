'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Course } from '@/lib/course';
import BehsatanAuth from './behsatan-auth';

type ImportedResult = {
  courses: Course[];
  lastSyncedAt: string | null;
  remembered?: boolean;
};

interface BehsatanAuthModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (result: ImportedResult) => void;
  notice?: string | null;
}

export default function BehsatanAuthModal({
  open,
  onClose,
  onImported,
  notice,
}: BehsatanAuthModalProps) {
  useEffect(() => {
    if (!open) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleEscape);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className='fixed inset-0 z-50 overflow-y-auto bg-black/65 p-3 backdrop-blur-sm sm:p-5'
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className='flex min-h-full items-center justify-center'
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          role='dialog'
          aria-modal='true'
          aria-label='ورود به سامانه بهستان'
          className='relative my-auto w-full max-w-2xl'
        >
          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={onClose}
            aria-label='بستن'
            className='absolute left-3 top-3 z-10 size-9 rounded-full bg-background/80 text-muted-foreground shadow-sm backdrop-blur hover:bg-muted hover:text-foreground'
          >
            <X className='size-5' />
          </Button>
          <BehsatanAuth
            onImported={onImported}
            onCancel={onClose}
            notice={notice}
            className='max-w-none px-0 pb-0'
          />
        </div>
      </div>
    </div>
  );
}
