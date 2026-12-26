import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import {
  Cookie,
  Database,
  ExternalLink,
  Gauge,
  KeyRound,
  LockKeyhole,
  MessagesSquare,
  RefreshCw,
  ShieldCheck,
  UserRoundCheck,
} from 'lucide-react';
import LegalPage, {
  LegalList,
  legalLinkClass,
  type LegalSection,
} from '@/components/legal/legal-page';

export const metadata: Metadata = {
  title: 'حریم خصوصی | برنامه‌ریز انتخاب واحد دانشگاه قم',
  description:
    'سیاست حریم خصوصی برنامه‌ریز انتخاب واحد دانشگاه قم؛ چه داده‌هایی ذخیره می‌شود و شما چه کنترل‌هایی روی آن دارید.',
};

const externalLinkClass = legalLinkClass;

function Code({ children }: { children: ReactNode }) {
  return (
    <code
      dir='ltr'
      className='mx-0.5 inline-block rounded-md bg-muted px-1.5 py-0.5 text-[0.82em] font-semibold leading-5 text-foreground'
    >
      {children}
    </code>
  );
}

const sections: LegalSection[] = [
  {
    id: 'overview',
    title: 'کلیات',
    icon: ShieldCheck,
    content: (
      <>
        <p>
          حریم خصوصی شما برای ما مهم است. این سرویس هیچ تبلیغات، ابزار تحلیلی
          یا ردیاب رفتاری ندارد و اطلاعات شما را نمی‌فروشد. داده‌ها فقط برای
          ارائه و حفظ عملکرد برنامه‌ریز پردازش می‌شوند.
        </p>
        <p>
          این سیاست توضیح می‌دهد چه اطلاعاتی دریافت می‌شود، چرا نگه داشته
          می‌شود و شما چه کنترل‌هایی روی آن دارید. با استفاده از سرویس، با
          شیوه‌های توضیح‌داده‌شده در این صفحه موافقت می‌کنید.
        </p>
      </>
    ),
  },
  {
    id: 'stored-data',
    title: 'داده‌هایی که ذخیره می‌شوند',
    icon: Database,
    content: (
      <>
        <p>برای کار کردن برنامه، این موارد روی سرور سرویس نگه داشته می‌شوند:</p>
        <LegalList>
          <li>
            <strong>دروس همگام‌شده:</strong> کد، عنوان، واحد، استاد، ظرفیت،
            دانشکده، گروه، زمان کلاس، زمان آزمون و رنگ نمایشی دروس. این اطلاعات
            در فایل <Code>courses.json</Code> ذخیره می‌شوند تا بار بعد هم
            برنامه شما در دسترس باشد.
          </li>
          <li>
            <strong>شناسه مرورگر:</strong> یک شناسه تصادفی که در کوکی{' '}
            <Code>qom_planner_session</Code> قرار می‌گیرد و داده‌های شما را از
            سایر مرورگرها جدا می‌کند. روی سرور فقط هش SHA-256 این شناسه نگه
            داشته می‌شود.
          </li>
          <li>
            <strong>نشست بهستان (فقط با فعال بودن «مرا به خاطر بسپار»):</strong>{' '}
            کوکی‌ها و توکن‌های نشست بهستان، جنسیت انتخاب‌شده و زمان انقضا در
            فایل <Code>behsatan-sessions.json</Code> ذخیره می‌شوند. این داده‌ها
            حداکثر ۳۰ روز اعتبار دارند و نام کاربری یا رمز عبور جزو آن‌ها نیست.
          </li>
        </LegalList>
        <p>
          این فایل‌ها روی سرور میزبان سرویس قرار دارند و به‌صورت عمومی در وب
          منتشر نمی‌شوند.
        </p>
      </>
    ),
  },
  {
    id: 'behsatan-login',
    title: 'اطلاعات ورود به بهستان',
    icon: KeyRound,
    content: (
      <>
        <p>
          نام کاربری، رمز عبور و کد امنیتی فقط هنگام ورود به بهستان استفاده
          می‌شوند و روی سرور ذخیره یا در گزارش‌های خطا ثبت نمی‌شوند. رمز عبور
          پس از ارسال از فرم ورود پاک می‌شود.
        </p>
        <p>
          ارتباط با سامانه بهستان از سمت سرور و روی HTTPS برقرار می‌شود. اگر
          گزینه «مرا به خاطر بسپار» را فعال نکنید، کوکی‌ها و اطلاعات نشست
          بهستان پس از همان همگام‌سازی از بین می‌روند.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: 'کوکی‌ها و حافظه مرورگر',
    icon: Cookie,
    content: (
      <>
        <p>این سرویس فقط از یک کوکی ضروری استفاده می‌کند:</p>
        <div className='overflow-x-auto rounded-2xl border border-border'>
          <table className='w-full min-w-[440px] text-right text-sm'>
            <thead className='bg-muted/50 text-xs text-foreground'>
              <tr>
                <th scope='col' className='px-4 py-3 font-bold'>
                  نام کوکی
                </th>
                <th scope='col' className='px-4 py-3 font-bold'>
                  هدف
                </th>
                <th scope='col' className='px-4 py-3 font-bold'>
                  مدت
                </th>
              </tr>
            </thead>
            <tbody className='divide-y divide-border text-[13px] leading-6 text-muted-foreground'>
              <tr>
                <td className='px-4 py-3'>
                  <Code>qom_planner_session</Code>
                </td>
                <td className='px-4 py-3'>
                  شناسایی مرورگر برای نمایش دروس ذخیره‌شده شما
                </td>
                <td className='whitespace-nowrap px-4 py-3'>تا ۳۰ روز</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          این کوکی <Code>HttpOnly</Code> و <Code>SameSite=Lax</Code> است و در
          محیط عملیاتی با ویژگی <Code>Secure</Code> ارسال می‌شود. از آن برای
          تبلیغات یا ردیابی استفاده نمی‌شود. اگر کوکی را پاک کنید، سرویس دیگر
          داده‌های قبلی این مرورگر را نمی‌شناسد و یک شناسه جدید می‌سازد.
        </p>
        <p>
          تنظیم پوسته روشن یا تاریک هم فقط در حافظه محلی مرورگر شما (
          <Code>localStorage</Code>) نگه داشته می‌شود.
        </p>
      </>
    ),
  },
  {
    id: 'temporary-data',
    title: 'نشست‌های موقت و محدودسازی درخواست‌ها',
    icon: Gauge,
    content: (
      <>
        <p>
          برای جلوگیری از سوءاستفاده و ورود خودکار، تعداد درخواست‌های ورود و
          دریافت کد امنیتی بر اساس شناسه مرورگر و نشانی IP محدود می‌شود. این
          شمارنده‌ها فقط برای بازه‌های کوتاه حدوداً یک‌دقیقه‌ای در حافظه موقت
          سرور می‌مانند و در فایل ذخیره نمی‌شوند.
        </p>
        <p>
          نشست‌های موقت ورود، مانند تصویر کد امنیتی و کوکی‌های موقت بهستان، فقط
          در حافظه سرور و برای مدت کوتاه (حداکثر حدود ۱۰ دقیقه) نگه داشته
          می‌شوند و پس از تکمیل، انصراف یا انقضا پاک می‌شوند.
        </p>
      </>
    ),
  },
  {
    id: 'your-choices',
    title: 'اختیارها و حذف داده‌ها',
    icon: UserRoundCheck,
    content: (
      <LegalList>
        <li>
          می‌توانید بدون فعال کردن «مرا به خاطر بسپار» از سرویس استفاده کنید؛ در
          این حالت نشست بهستان ذخیره نمی‌شود.
        </li>
        <li>
          اگر قبلاً نشست ذخیره‌شده‌ای دارید، با ورود مجدد و غیرفعال کردن «مرا به
          خاطر بسپار»، نشست ذخیره‌شده قبلی حذف می‌شود.
        </li>
        <li>
          با پاک کردن کوکی <Code>qom_planner_session</Code> در مرورگر، ارتباط
          این مرورگر با داده‌های ذخیره‌شده قطع می‌شود؛ اما رکوردهای قبلی تا
          زمان حذف درخواستی روی سرور باقی می‌مانند.
        </li>
        <li>
          برای درخواست حذف دروس همگام‌شده یا سایر داده‌های ذخیره‌شده، از طریق
          سایت شخصی سازنده (
          <a
            href='https://samanfaraji.ir'
            target='_blank'
            rel='noopener noreferrer'
            className={externalLinkClass}
          >
            <span dir='ltr'>samanfaraji.ir</span>
          </a>
          ) یا سایت انجمن (
          <a
            href='https://ceqom.ir'
            target='_blank'
            rel='noopener noreferrer'
            className={externalLinkClass}
          >
            <span dir='ltr'>ceqom.ir</span>
          </a>
          ) با ما تماس بگیرید.
        </li>
      </LegalList>
    ),
  },
  {
    id: 'external-services',
    title: 'سرویس‌های بیرونی',
    icon: ExternalLink,
    content: (
      <p>
        لینک حمایت به ریمیت (
        <a
          href='https://reymit.ir/saman.rar'
          target='_blank'
          rel='noopener noreferrer'
          className={externalLinkClass}
        >
          <span dir='ltr'>reymit.ir/saman.rar</span>
        </a>
        ) و لینک‌های انجمن و سایت شخصی سازنده به وب‌سایت‌های بیرونی می‌روند.
        وقتی روی این لینک‌ها کلیک می‌کنید، شرایط و سیاست حریم خصوصی خود آن
        سایت‌ها اعمال می‌شود و این سیاست شامل اطلاعاتی که آن‌ها دریافت می‌کنند
        نیست.
      </p>
    ),
  },
  {
    id: 'security',
    title: 'امنیت',
    icon: LockKeyhole,
    content: (
      <>
        <p>
          برای محافظت از داده‌ها از کوکی <Code>HttpOnly</Code>، جداسازی داده‌ها
          بر اساس شناسه مرورگر، نگه‌داشتن رمز عبور فقط در حافظه موقت و ارتباط
          HTTPS با سامانه بهستان استفاده می‌کنیم. با این حال هیچ روش ذخیره‌سازی
          یا انتقال داده‌ای صددرصد امن نیست و نمی‌توانیم امنیت مطلق را تضمین
          کنیم.
        </p>
        <p>
          اگر از دستگاه مشترک استفاده می‌کنید، پیشنهاد می‌کنیم «مرا به خاطر
          بسپار» را فعال نکنید و پس از پایان کار، کوکی‌های مرورگر را پاک کنید.
        </p>
      </>
    ),
  },
  {
    id: 'policy-changes',
    title: 'تغییرات این سیاست',
    icon: RefreshCw,
    content: (
      <p>
        اگر نحوه پردازش داده‌ها تغییر کند، این صفحه به‌روزرسانی می‌شود و تاریخ
        بالای آن تغییر می‌کند. پیشنهاد می‌کنیم هر چند وقت یک‌بار این صفحه را
        مرور کنید.
      </p>
    ),
  },
  {
    id: 'contact',
    title: 'ارتباط با ما',
    icon: MessagesSquare,
    content: (
      <p>
        اگر درباره حریم خصوصی سؤال، نگرانی یا درخواستی دارید، از طریق سایت
        انجمن علمی مهندسی کامپیوتر (
        <a
          href='https://ceqom.ir'
          target='_blank'
          rel='noopener noreferrer'
          className={externalLinkClass}
        >
          <span dir='ltr'>ceqom.ir</span>
        </a>
        ) یا سایت شخصی سازنده (
        <a
          href='https://samanfaraji.ir'
          target='_blank'
          rel='noopener noreferrer'
          className={externalLinkClass}
        >
          <span dir='ltr'>samanfaraji.ir</span>
        </a>
        ) با ما در ارتباط باشید.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow='Privacy Policy'
      title='حریم خصوصی'
      description='این صفحه توضیح می‌دهد برنامه‌ریز انتخاب واحد دانشگاه قم چه اطلاعاتی را دریافت می‌کند، چرا آن‌ها را نگه می‌دارد و شما چه کنترل‌هایی روی داده‌هایتان دارید.'
      updatedAt='۶ دی ۱۴۰۵'
      icon={ShieldCheck}
      sections={sections}
    />
  );
}
