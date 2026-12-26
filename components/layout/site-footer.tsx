import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpLeft, Heart } from 'lucide-react';
import Logo from '@/public/Qom_University_logo.png';

const ASSOCIATION_URL = 'https://ceqom.ir';
const CREATOR_URL = 'https://samanfaraji.ir';
const SUPPORT_URL = 'https://reymit.ir/saman.rar';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card';

const linkClass = `group inline-flex items-center gap-1.5 rounded-md text-[11px] leading-[18px] transition-colors max-[359px]:gap-1 max-[359px]:text-[10px] sm:gap-2 sm:text-xs ${focusRing}`;

const linkTitleClass =
  'font-bold text-foreground transition-colors group-hover:text-primary';

const linkDomainClass =
  'text-[10px] font-medium text-muted-foreground sm:text-[11px]';

const linkIconClass =
  'size-3 shrink-0 text-muted-foreground transition-all group-hover:-translate-x-0.5 group-hover:text-primary max-[359px]:hidden sm:size-3.5';

const SiteFooter = () => {
  return (
    <footer
      aria-label='فوتر سایت'
      className='mx-auto w-full max-w-[1700px] px-3 pb-2.5 lg:px-5 lg:pb-5'
    >
      <div className='rounded-3xl border border-border bg-card px-4 py-1.5 text-card-foreground shadow-sm sm:px-5 sm:py-3'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex min-w-0 items-center gap-2 sm:gap-3'>
            <Link
              href='/'
              aria-label='بازگشت به صفحه اصلی'
              className={`flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary p-1 text-primary-foreground shadow-sm shadow-primary/20 ${focusRing}`}
            >
              <Image src={Logo} alt='' className='size-full object-contain' />
            </Link>

            <div className='min-w-0'>
              <Link
                href='/'
                className={`block truncate rounded-md text-xs font-extrabold leading-[18px] text-foreground transition-colors hover:text-primary sm:text-sm ${focusRing}`}
              >
                <span className='sm:hidden'>برنامه‌ریز دانشگاه قم</span>
                <span className='hidden sm:inline'>
                  برنامه‌ریز انتخاب واحد دانشگاه قم
                </span>
              </Link>
              <p className='mt-0.5 truncate text-[10px] leading-4 text-muted-foreground'>
                ساخته شده توسط{' '}
                <a
                  href={CREATOR_URL}
                  target='_blank'
                  rel='noopener noreferrer'
                  className={`rounded-sm font-bold text-foreground underline decoration-primary/40 underline-offset-2 transition-colors hover:text-primary ${focusRing}`}
                >
                  سامان فرجی
                  <span className='sr-only'> (در پنجره جدید باز می‌شود)</span>
                </a>
              </p>
            </div>
          </div>

          <a
            href={SUPPORT_URL}
            target='_blank'
            rel='noopener noreferrer'
            title='حمایت از پروژه در ریمیت'
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 text-[11px] font-bold text-primary-foreground shadow-sm shadow-primary/20 transition-colors hover:bg-primary/90 active:translate-y-px sm:h-9 sm:gap-2 sm:px-4 sm:text-xs ${focusRing}`}
          >
            <Heart className='size-3.5 fill-current' aria-hidden='true' />
            <span className='whitespace-nowrap'>حمایت در ریمیت</span>
            <ArrowUpLeft className='size-3.5' aria-hidden='true' />
            <span className='sr-only'> (در پنجره جدید باز می‌شود)</span>
          </a>
        </div>

        <div className='mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-border pt-2 sm:mt-2.5 sm:gap-x-5 sm:pt-2.5'>
          <a
            href={ASSOCIATION_URL}
            target='_blank'
            rel='noopener noreferrer'
            className={linkClass}
          >
            <span className={linkTitleClass}>
              انجمن علمی مهندسی کامپیوتر
            </span>
            <span dir='ltr' className={linkDomainClass}>
              ceqom.ir
            </span>
            <ArrowUpLeft className={linkIconClass} aria-hidden='true' />
            <span className='sr-only'> (در پنجره جدید باز می‌شود)</span>
          </a>

          <a
            href={CREATOR_URL}
            target='_blank'
            rel='noopener noreferrer'
            className={linkClass}
          >
            <span className={linkTitleClass}>سامان فرجی</span>
            <span dir='ltr' className={linkDomainClass}>
              samanfaraji.ir
            </span>
            <ArrowUpLeft className={linkIconClass} aria-hidden='true' />
            <span className='sr-only'> (در پنجره جدید باز می‌شود)</span>
          </a>

          <Link href='/terms' className={linkClass}>
            <span className={`${linkTitleClass} underline-offset-4 hover:underline`}>
              شرایط استفاده
            </span>
          </Link>

          <Link href='/privacy' className={linkClass}>
            <span className={`${linkTitleClass} underline-offset-4 hover:underline`}>
              حریم خصوصی
            </span>
          </Link>

          <span className='ms-auto hidden text-[10px] leading-[18px] text-muted-foreground sm:inline'>
            © ۱۴۰۵
          </span>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
