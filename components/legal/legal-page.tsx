import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { CalendarDays, ChevronDown, List } from 'lucide-react';
import Logo from '@/public/Qom_University_logo.png';
import ThemeToggle from '@/components/them-toggle';

export type LegalSection = {
  id: string;
  title: string;
  icon: LucideIcon;
  content: ReactNode;
};

type LegalPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  updatedAt: string;
  icon: LucideIcon;
  sections: LegalSection[];
};

export const legalLinkClass =
  'rounded-sm font-bold text-primary underline decoration-primary/35 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card';

export function LegalList({ children }: { children: ReactNode }) {
  return (
    <ul className='list-disc space-y-2.5 ps-5 marker:text-primary/70'>
      {children}
    </ul>
  );
}

export function LegalCallout({ children }: { children: ReactNode }) {
  return (
    <div className='rounded-2xl border border-primary/20 bg-primary/[0.06] p-4 text-sm leading-7 text-foreground/85'>
      {children}
    </div>
  );
}

export default function LegalPage({
  eyebrow,
  title,
  description,
  updatedAt,
  icon: Icon,
  sections,
}: LegalPageProps) {
  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

  const tocLinks = (
    <ul className='grid gap-1 sm:grid-cols-2 lg:grid-cols-1'>
      {sections.map((section) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className={`block rounded-lg px-2.5 py-1.5 text-[13px] leading-5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground ${focusRing}`}
          >
            {section.title}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <main className='min-h-screen bg-background text-foreground'>
      <div className='mx-auto w-full max-w-6xl px-3 pb-8 pt-3 sm:px-5 sm:pb-10 sm:pt-5'>
        <header className='mb-4 flex items-center justify-between gap-3 rounded-3xl border border-border bg-card/80 px-3 py-2.5 shadow-sm backdrop-blur sm:px-4 sm:py-3'>
          <Link
            href='/'
            className={`group flex min-w-0 items-center gap-3 rounded-2xl ${focusRing}`}
          >
            <span className='flex size-9 shrink-0 items-center justify-center rounded-2xl bg-primary p-1 text-primary-foreground shadow-lg shadow-primary/20 sm:size-11'>
              <Image
                src={Logo}
                alt=''
                className='size-full object-contain'
              />
            </span>
            <span className='min-w-0'>
              <span className='block truncate text-[13px] font-extrabold leading-5 sm:text-base'>
                برنامه‌ریز انتخاب واحد دانشگاه قم
              </span>
              <span className='hidden text-xs text-muted-foreground sm:block'>
                بازگشت به برنامه‌ریز
              </span>
            </span>
          </Link>
          <ThemeToggle />
        </header>

        <article className='overflow-hidden rounded-[1.75rem] border border-border bg-card text-card-foreground shadow-sm sm:rounded-[2rem]'>
          <div className='border-b border-border bg-primary/[0.055] px-5 py-8 sm:px-8 sm:py-10 lg:px-12'>
            <div className='flex flex-wrap items-center gap-3'>
              <span className='flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20'>
                <Icon className='size-5' aria-hidden='true' />
              </span>
              <p className='text-xs font-bold tracking-wide text-primary sm:text-sm'>
                {eyebrow}
              </p>
            </div>
            <h1 className='mt-5 text-3xl font-black leading-tight sm:text-4xl'>
              {title}
            </h1>
            <p className='mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8'>
              {description}
            </p>
            <p className='mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs text-muted-foreground'>
              <CalendarDays
                className='size-3.5 text-primary'
                aria-hidden='true'
              />
              آخرین به‌روزرسانی: {updatedAt}
            </p>
          </div>

          <div className='grid gap-8 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)] lg:gap-12 lg:px-12'>
            <aside className='lg:sticky lg:top-6 lg:h-fit'>
              <details className='group rounded-2xl border border-border bg-muted/30 lg:hidden'>
                <summary
                  className={`flex cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-4 py-3 text-xs font-bold text-foreground [&::-webkit-details-marker]:hidden ${focusRing}`}
                >
                  <span className='flex items-center gap-2'>
                    <List className='size-4 text-primary' aria-hidden='true' />
                    در این صفحه
                  </span>
                  <ChevronDown
                    className='size-4 text-muted-foreground transition-transform group-open:rotate-180'
                    aria-hidden='true'
                  />
                </summary>
                <div className='border-t border-border p-3'>{tocLinks}</div>
              </details>

              <nav
                aria-label='فهرست مطالب'
                className='hidden rounded-2xl border border-border bg-muted/30 p-4 lg:block'
              >
                <p className='mb-3 flex items-center gap-2 text-xs font-bold text-foreground'>
                  <List className='size-4 text-primary' aria-hidden='true' />
                  در این صفحه
                </p>
                {tocLinks}
              </nav>
            </aside>

            <div className='min-w-0 space-y-10'>
              {sections.map((section) => {
                const SectionIcon = section.icon;
                return (
                  <section
                    key={section.id}
                    id={section.id}
                    className='scroll-mt-6 sm:scroll-mt-8'
                  >
                    <div className='flex items-center gap-2.5'>
                      <span className='flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                        <SectionIcon
                          className='size-4'
                          aria-hidden='true'
                        />
                      </span>
                      <h2 className='text-lg font-extrabold sm:text-xl'>
                        {section.title}
                      </h2>
                    </div>
                    <div className='mt-3 space-y-3 text-sm leading-7 text-muted-foreground [&_strong]:font-bold [&_strong]:text-foreground sm:text-[15px] sm:leading-8'>
                      {section.content}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
