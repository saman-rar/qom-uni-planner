import {
  Download,
  Share2,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import ThemeToggle from '../them-toggle';
import SupportUs from './support-us';
import Image from 'next/image';
import Logo from '../../public/Qom_University_logo.png';

interface HeaderProps {
  onSync?: () => void;
  syncing?: boolean;
}

const Header = ({ onSync: _onSync, syncing: _syncing = false }: HeaderProps) => {
  return (
    <header className='mb-3 flex items-center justify-between gap-2 rounded-3xl border border-border bg-card/80 px-3 py-2.5 shadow-sm backdrop-blur sm:gap-3 sm:px-4 sm:py-3 md:px-6'>
      <div className='flex min-w-0 flex-1 items-center gap-2 sm:gap-3'>
        <div className='flex size-9 shrink-0 items-center justify-center rounded-2xl bg-primary p-1 text-primary-foreground shadow-lg shadow-primary/20 sm:size-11'>
          <Image src={Logo} alt='دانشگاه قم' />
        </div>
        <div className='min-w-0'>
          <div className='flex min-w-0 items-center gap-2'>
            <h1 className='line-clamp-2 text-[13px] font-extrabold leading-5 sm:truncate sm:text-base md:text-lg'>
              برنامه‌ریز انتخاب واحد دانشگاه قم
            </h1>
            <Badge className='hidden shrink-0 md:inline-flex'>بهستان</Badge>
          </div>
          <p className='mt-0.5 hidden truncate text-xs text-muted-foreground sm:block'>
            همگام‌شده با سامانه جامع دانشگاهی بهستان
          </p>
        </div>
      </div>
      <div className='flex shrink-0 items-center gap-1.5 sm:gap-2'>
        <SupportUs />
        <ThemeToggle />
        <Button variant='outline' className='hidden sm:inline-flex'>
          <Share2 className='size-4' /> اشتراک
        </Button>
        <Button variant='outline' className='hidden sm:inline-flex'>
          <Download className='size-4' /> خروجی
        </Button>
      </div>
    </header>
  );
};
export default Header;
