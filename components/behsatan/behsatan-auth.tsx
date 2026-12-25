'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ImageOff,
  Loader2,
  LogIn,
  RefreshCw,
  User,
} from 'lucide-react';
import { cn } from 'cn';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Course } from '@/lib/course';

type ImportedResult = {
  courses: Course[];
  lastSyncedAt: string | null;
  remembered?: boolean;
};

type BehsatanAuthProps = {
  onImported: (result: ImportedResult) => void;
  onCancel?: () => void;
  className?: string;
  notice?: string | null;
};

type AuthError = {
  code: string;
  message: string;
};

type Stage =
  | 'loading-captcha'
  | 'ready'
  | 'authenticating'
  | 'authenticated'
  | 'retrieving'
  | 'success';

const ERROR_FALLBACKS: Record<string, string> = {
  VALIDATION: 'لطفاً اطلاعات واردشده را بررسی کنید.',
  INVALID_CREDENTIALS: 'نام کاربری یا رمز عبور اشتباه است.',
  INVALID_CAPTCHA: 'کد امنیتی اشتباه یا منقضی شده است.',
  CAPTCHA_EXPIRED: 'کد امنیتی اشتباه یا منقضی شده است.',
  CAPTCHA_UNAVAILABLE: 'بارگذاری تصویر کد امنیتی ناموفق بود.',
  CONNECTION_ERROR: 'خطا در ارتباط با سامانه بهستان.',
  SESSION_EXPIRED:
    'نشست شما در سامانه بهستان منقضی شده است. لطفاً دوباره وارد شوید.',
  INVALID_RESPONSE:
    'پاسخ غیرمنتظره‌ای از سامانه بهستان دریافت شد. لطفاً دوباره تلاش کنید.',
  RATE_LIMITED:
    'تعداد تلاش‌ها بیش از حد مجاز است. لطفاً کمی صبر کنید و دوباره تلاش کنید.',
  ATTEMPT_EXPIRED: 'نشست احراز هویت منقضی شده است. لطفاً دوباره تلاش کنید.',
  UNKNOWN: 'مشکلی پیش آمد. لطفاً دوباره تلاش کنید.',
};

function getErrorMessage(payload: unknown, fallbackCode = 'UNKNOWN'): AuthError {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    const error = record.error;
    if (error && typeof error === 'object') {
      const errorRecord = error as Record<string, unknown>;
      const code =
        typeof errorRecord.code === 'string' ? errorRecord.code : fallbackCode;
      const message =
        ERROR_FALLBACKS[code] ??
        (typeof errorRecord.message === 'string' && errorRecord.message.trim()
          ? errorRecord.message
          : ERROR_FALLBACKS.UNKNOWN);
      return { code, message };
    }
  }
  return {
    code: fallbackCode,
    message: ERROR_FALLBACKS[fallbackCode] ?? ERROR_FALLBACKS.UNKNOWN,
  };
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const data = await response.json();
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return data as Record<string, unknown>;
    }
  } catch {
    // Handled by the caller as an unexpected response.
  }
  return {};
}

export default function BehsatanAuth({
  onImported,
  onCancel,
  className,
  notice,
}: BehsatanAuthProps) {
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const attemptIdRef = useRef<string | null>(null);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaLoading, setCaptchaLoading] = useState(true);
  const [captchaFailed, setCaptchaFailed] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<'' | 'male' | 'female'>('');
  const [rememberMe, setRememberMe] = useState(false);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [stage, setStage] = useState<Stage>('loading-captcha');
  const [error, setError] = useState<AuthError | null>(null);
  const [importedCount, setImportedCount] = useState(0);

  const mountedRef = useRef(true);
  const completedRef = useRef(false);
  const rememberedRef = useRef(false);
  const runIdRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setActiveAttempt = (id: string | null) => {
    attemptIdRef.current = id;
    setAttemptId(id);
  };

  const createAttempt = async () => {
    const runId = ++runIdRef.current;
    setStage('loading-captcha');
    setCaptchaLoading(true);
    setCaptchaFailed(false);
    setCaptcha(null);
    setCaptchaAnswer('');
    setError(null);
    setActiveAttempt(null);

    try {
      const response = await fetch('/api/behsatan/attempts', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await readJson(response);
      if (runId !== runIdRef.current || !mountedRef.current) {
        const staleId = typeof data.attemptId === 'string' ? data.attemptId : null;
        if (staleId) {
          fetch(`/api/behsatan/attempts/${encodeURIComponent(staleId)}`, {
            method: 'DELETE',
            credentials: 'same-origin',
            keepalive: true,
          }).catch(() => undefined);
        }
        return;
      }

      if (!response.ok || data.ok !== true || typeof data.captcha !== 'string') {
        const parsedError = getErrorMessage(
          data,
          response.ok ? 'CAPTCHA_UNAVAILABLE' : 'CONNECTION_ERROR',
        );
        setError(parsedError);
        setCaptchaLoading(false);
        setCaptchaFailed(true);
        setStage('ready');
        return;
      }

      const newAttemptId =
        typeof data.attemptId === 'string' ? data.attemptId : null;
      if (!newAttemptId) {
        setError({ code: 'INVALID_RESPONSE', message: ERROR_FALLBACKS.INVALID_RESPONSE });
        setCaptchaLoading(false);
        setCaptchaFailed(true);
        setStage('ready');
        return;
      }

      setActiveAttempt(newAttemptId);
      setCaptcha(data.captcha);
      setCaptchaLoading(false);
      setCaptchaFailed(false);
      setStage('ready');
    } catch {
      if (runId !== runIdRef.current || !mountedRef.current) return;
      setError({ code: 'CONNECTION_ERROR', message: ERROR_FALLBACKS.CONNECTION_ERROR });
      setCaptchaLoading(false);
      setCaptchaFailed(true);
      setStage('ready');
    }
  };

  const refreshCaptcha = async (options?: { preserveError?: boolean }) => {
    if (!attemptIdRef.current) {
      await createAttempt();
      return;
    }
    const currentAttemptId = attemptIdRef.current;
    const runId = ++runIdRef.current;
    setCaptchaLoading(true);
    setCaptchaFailed(false);
    setCaptchaAnswer('');
    if (!options?.preserveError) setError(null);

    try {
      const response = await fetch(
        `/api/behsatan/attempts/${encodeURIComponent(currentAttemptId)}/captcha`,
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        },
      );
      const data = await readJson(response);
      if (runId !== runIdRef.current || !mountedRef.current) return;

      if (response.ok && data.ok === true && typeof data.captcha === 'string') {
        setCaptcha(data.captcha);
        setCaptchaLoading(false);
        setCaptchaFailed(false);
        return;
      }

      const parsedError = getErrorMessage(
        data,
        response.ok ? 'CAPTCHA_UNAVAILABLE' : 'CONNECTION_ERROR',
      );
      setError(parsedError);
      setCaptcha(null);
      setCaptchaLoading(false);
      setCaptchaFailed(true);
      setActiveAttempt(null);
      setStage('ready');
    } catch {
      if (runId !== runIdRef.current || !mountedRef.current) return;
      setError({ code: 'CONNECTION_ERROR', message: ERROR_FALLBACKS.CONNECTION_ERROR });
      setCaptcha(null);
      setCaptchaLoading(false);
      setCaptchaFailed(true);
      setStage('ready');
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    completedRef.current = false;
    void createAttempt();

    return () => {
      mountedRef.current = false;
      runIdRef.current += 1;
      if (timerRef.current) clearTimeout(timerRef.current);
      const id = attemptIdRef.current;
      if (id && !completedRef.current) {
        fetch(`/api/behsatan/attempts/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          credentials: 'same-origin',
          keepalive: true,
        }).catch(() => undefined);
      }
    };
    // Intentionally only runs once when the authentication panel mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const busy =
    stage === 'authenticating' ||
    stage === 'authenticated' ||
    stage === 'retrieving';

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    const currentAttemptId = attemptIdRef.current;
    if (!currentAttemptId || !captcha || captchaFailed) {
      setError({ code: 'CAPTCHA_UNAVAILABLE', message: ERROR_FALLBACKS.CAPTCHA_UNAVAILABLE });
      return;
    }

    const usernameValue = username.trim();
    const passwordValue = password;
    const captchaValue = captchaAnswer.trim();

    if (!usernameValue || !passwordValue || !captchaValue) {
      setError({
        code: 'VALIDATION',
        message: 'لطفاً نام کاربری، رمز عبور و کد امنیتی را وارد کنید.',
      });
      return;
    }
    if (!gender) {
      setError({
        code: 'VALIDATION',
        message:
          'لطفاً جنسیت خود را انتخاب کنید تا دروس مناسب نمایش داده شوند.',
      });
      return;
    }

    // Do not keep the password in component state while the request is running.
    setPassword('');
    setCaptchaAnswer('');
    setError(null);
    setStage('authenticating');

    try {
      const loginResponse = await fetch(
        `/api/behsatan/attempts/${encodeURIComponent(currentAttemptId)}/login`,
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: usernameValue,
            password: passwordValue,
            captcha: captchaValue,
            gender,
            remember: rememberMe,
          }),
        },
      );
      const loginData = await readJson(loginResponse);
      if (!mountedRef.current) return;

      if (!loginResponse.ok || loginData.ok !== true) {
        const parsedError = getErrorMessage(
          loginData,
          loginResponse.ok ? 'INVALID_CREDENTIALS' : 'CONNECTION_ERROR',
        );

        if (typeof loginData.captcha === 'string') {
          setCaptcha(loginData.captcha);
          setCaptchaFailed(false);
          setCaptchaLoading(false);
          setStage('ready');
          setError(parsedError);
        } else if (
          parsedError.code === 'INVALID_CREDENTIALS' ||
          parsedError.code === 'INVALID_CAPTCHA' ||
          parsedError.code === 'CAPTCHA_EXPIRED'
        ) {
          setStage('ready');
          setError(parsedError);
          await refreshCaptcha({ preserveError: true });
        } else {
          setStage('ready');
          setError(parsedError);
          setActiveAttempt(null);
          setCaptcha(null);
          setCaptchaFailed(true);
        }
        return;
      }

      rememberedRef.current = loginData.remembered === true;
      setStage('authenticated');
      await new Promise<void>((resolve) => {
        timerRef.current = setTimeout(resolve, 350);
      });
      if (!mountedRef.current) return;

      setStage('retrieving');
      const coursesResponse = await fetch(
        `/api/behsatan/attempts/${encodeURIComponent(currentAttemptId)}/courses`,
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        },
      );
      const coursesData = await readJson(coursesResponse);
      if (!mountedRef.current) return;

      if (
        !coursesResponse.ok ||
        coursesData.ok !== true ||
        !Array.isArray(coursesData.courses)
      ) {
        const parsedError = getErrorMessage(
          coursesData,
          coursesResponse.ok ? 'INVALID_RESPONSE' : 'CONNECTION_ERROR',
        );
        setStage('ready');
        setError(parsedError);
        setActiveAttempt(null);
        setCaptcha(null);
        setCaptchaFailed(true);
        return;
      }

      completedRef.current = true;
      setActiveAttempt(null);
      const importedCourses = coursesData.courses as Course[];
      setImportedCount(importedCourses.length);
      setUsername('');
      setPassword('');
      setCaptchaAnswer('');
      setCaptcha(null);
      setStage('success');

      timerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        onImported({
          courses: importedCourses,
          lastSyncedAt:
            typeof coursesData.lastSyncedAt === 'string'
              ? coursesData.lastSyncedAt
              : null,
          remembered: rememberedRef.current,
        });
      }, 650);
    } catch {
      if (!mountedRef.current) return;
      setStage('ready');
      setError({ code: 'CONNECTION_ERROR', message: ERROR_FALLBACKS.CONNECTION_ERROR });
      setPassword('');
      setActiveAttempt(null);
      setCaptcha(null);
      setCaptchaFailed(true);
    }
  };

  const handleRetryAttempt = () => {
    setError(null);
    void createAttempt();
  };

  const statusMessage =
    stage === 'authenticating'
      ? 'در حال ورود به سامانه بهستان...'
      : stage === 'authenticated'
        ? 'ورود موفق بود.'
        : stage === 'retrieving'
          ? 'در حال دریافت دروس...'
          : stage === 'success'
            ? `دروس با موفقیت دریافت شدند (${importedCount} درس).`
            : null;

  const canSubmit =
    !!attemptId &&
    !!captcha &&
    !captchaFailed &&
    !captchaLoading &&
    !busy &&
    username.trim().length > 0 &&
    password.length > 0 &&
    gender !== '' &&
    captchaAnswer.trim().length > 0;

  return (
    <div className={cn('mx-auto w-full max-w-2xl', className)}>
      <Card className='overflow-hidden rounded-3xl'>
        <div className='border-b border-border bg-muted/20 p-4 sm:p-5' dir='rtl'>
          <h2 className='text-lg font-extrabold sm:text-xl'>
            ورود به سامانه بهستان
          </h2>
          <p className='mt-2 flex items-start gap-1.5 text-sm leading-5 text-muted-foreground'>
            <span>
              ورود فقط برای دریافت لیست دروس لازم است؛ نام کاربری و رمز عبور
              شما جایی ذخیره نمی‌شود و فقط برای ورود به سامانه بهستان استفاده
              می‌شود.
            </span>
          </p>
        </div>

        <div className='p-4 sm:p-5' dir='rtl'>
          <form onSubmit={handleSubmit} className='space-y-4' noValidate>
            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='behsatan-username'>نام کاربری دانشگاه</Label>
                <div className='relative'>
                  <User className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
                  <Input
                    id='behsatan-username'
                    name='username'
                    type='text'
                    inputMode='text'
                    autoComplete='off'
                    spellCheck={false}
                    dir='ltr'
                    placeholder='نام کاربری دانشگاه'
                    className='h-10 pl-9 text-right'
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    disabled={busy || stage === 'success'}
                    required
                  />
                </div>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='behsatan-password'>رمز عبور دانشگاه</Label>
                <div className='relative'>
                  <button
                    type='button'
                    onClick={() => setShowPassword((value) => !value)}
                    className='absolute left-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground'
                    aria-label={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
                    disabled={busy || stage === 'success'}
                  >
                    {showPassword ? (
                      <EyeOff className='size-4' />
                    ) : (
                      <Eye className='size-4' />
                    )}
                  </button>
                  <Input
                    id='behsatan-password'
                    name='password'
                    type={showPassword ? 'text' : 'password'}
                    autoComplete='off'
                    dir='ltr'
                    placeholder='رمز عبور دانشگاه'
                    className='h-10 px-9 text-right'
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={busy || stage === 'success'}
                    required
                  />
                </div>
              </div>
            </div>

            <div className='space-y-2'>
              <Label>جنسیت</Label>
              <div
                role='radiogroup'
                aria-label='جنسیت'
                className='grid grid-cols-2 gap-2'
              >
                {(
                  [
                    { value: 'male', label: 'آقا' },
                    { value: 'female', label: 'خانم' },
                  ] as const
                ).map((option) => {
                  const selected = gender === option.value;
                  return (
                    <button
                      key={option.value}
                      type='button'
                      role='radio'
                      aria-checked={selected}
                      onClick={() => setGender(option.value)}
                      disabled={busy || stage === 'success'}
                      className={cn(
                        'flex h-10 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50',
                        selected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-input bg-background hover:bg-muted',
                      )}
                    >
                      {selected ? (
                        <CheckCircle2 className='size-4' />
                      ) : (
                        <span className='size-4 rounded-full border border-current opacity-40' />
                      )}
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='behsatan-captcha-answer'>کد امنیتی</Label>
              <div className='grid gap-3 sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)] sm:items-start'>
                <div className='flex items-center gap-2'>
                  <div className='flex h-[74px] min-w-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border border-border bg-white'>
                    {captchaLoading ? (
                      <span className='flex items-center gap-2 text-xs text-muted-foreground'>
                        <Loader2 className='size-4 animate-spin' />
                        در حال بارگذاری...
                      </span>
                    ) : captchaFailed || !captcha ? (
                      <span className='flex flex-col items-center gap-1 px-2 text-center text-[11px] text-destructive'>
                        <ImageOff className='size-4' />
                        بارگذاری تصویر ناموفق بود
                      </span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={captcha}
                        alt='تصویر کد امنیتی بهستان'
                        className='h-full w-full object-contain'
                        onError={() => {
                          setCaptchaFailed(true);
                          setError({
                            code: 'CAPTCHA_UNAVAILABLE',
                            message: ERROR_FALLBACKS.CAPTCHA_UNAVAILABLE,
                          });
                        }}
                      />
                    )}
                  </div>
                  <Button
                    type='button'
                    variant='outline'
                    size='icon'
                    className='size-[74px] shrink-0 rounded-2xl'
                    onClick={() => void refreshCaptcha()}
                    disabled={captchaLoading || busy || stage === 'success'}
                    aria-label='تازه‌سازی کد امنیتی'
                    title='تازه‌سازی کد امنیتی'
                  >
                    <RefreshCw
                      className={cn('size-5', captchaLoading && 'animate-spin')}
                    />
                  </Button>
                </div>

                <Input
                  id='behsatan-captcha-answer'
                  name='captcha'
                  type='text'
                  autoComplete='off'
                  spellCheck={false}
                  dir='ltr'
                  placeholder='کد تصویر را وارد کنید'
                  className='h-10 text-right'
                  value={captchaAnswer}
                  onChange={(event) => setCaptchaAnswer(event.target.value)}
                  disabled={busy || stage === 'success'}
                  aria-invalid={error?.code === 'INVALID_CAPTCHA' || error?.code === 'CAPTCHA_EXPIRED'}
                  required
                />
              </div>
            </div>

            <label className='flex cursor-pointer items-start gap-2.5 rounded-2xl border border-border bg-muted/20 p-3.5'>
              <input
                type='checkbox'
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                disabled={busy || stage === 'success'}
                className='mt-0.5 size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed'
              />
              <span className='space-y-1 text-right'>
                <span className='block text-sm font-bold'>مرا به خاطر بسپار</span>
                <span className='block text-xs leading-5 text-muted-foreground'>
                  ورود شما در این مرورگر ذخیره می‌شود تا وقتی نشست بهستان معتبر
                  است، دفعات بعد بدون وارد کردن نام کاربری، رمز عبور و کد امنیتی
                  بتوانید دروس را همگام‌سازی کنید. نام کاربری و رمز عبور ذخیره
                  نمی‌شود.
                </span>
              </span>
            </label>

            {notice && !error && (
              <div
                role='status'
                className='flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/[0.08] p-3 text-sm text-amber-700 dark:text-amber-400'
              >
                <AlertCircle className='mt-0.5 size-4 shrink-0' />
                <p>{notice}</p>
              </div>
            )}

            {error && (
              <div
                role='alert'
                className='flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/[0.07] p-3 text-sm text-destructive'
              >
                <AlertCircle className='mt-0.5 size-4 shrink-0' />
                <div className='space-y-1'>
                  <p className='font-bold'>{error.message}</p>
                  {(error.code === 'ATTEMPT_EXPIRED' ||
                    error.code === 'SESSION_EXPIRED' ||
                    (!attemptId && error.code !== 'RATE_LIMITED') ||
                    captchaFailed) && (
                      <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        className='mt-1'
                        onClick={
                          captchaFailed && attemptId
                            ? () => void refreshCaptcha()
                            : handleRetryAttempt
                        }
                      >
                        <RefreshCw className='size-3.5' />
                        تلاش مجدد
                      </Button>
                    )}
                </div>
              </div>
            )}

            {statusMessage && (
              <div
                role='status'
                className={cn(
                  'flex items-start gap-2.5 rounded-2xl border p-3 text-sm',
                  stage === 'success'
                    ? 'border-primary/25 bg-primary/[0.07] text-primary'
                    : 'border-border bg-muted/25 text-foreground',
                )}
              >
                {stage === 'success' ? (
                  <CheckCircle2 className='mt-0.5 size-4 shrink-0' />
                ) : (
                  <Loader2 className='mt-0.5 size-4 shrink-0 animate-spin' />
                )}
                <p className='font-bold'>{statusMessage}</p>
              </div>
            )}

            <div className='flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center'>
              <div>
                {onCancel && (
                  <Button
                    type='button'
                    variant='ghost'
                    onClick={onCancel}
                    className='h-11 w-full px-6 sm:w-auto'
                    disabled={busy || stage === 'success'}
                  >
                    انصراف
                  </Button>
                )}
              </div>
              <Button
                type='submit'
                className='h-11 w-full px-6 sm:w-auto flex justify-center items-center'
                disabled={!canSubmit}
              >
                {busy ? (
                  <>
                    <Loader2 className='size-4 animate-spin' />
                    {stage === 'authenticating'
                      ? 'در حال ورود...'
                      : stage === 'authenticated'
                        ? 'ورود موفق بود.'
                        : 'در حال دریافت دروس...'}
                  </>
                ) : (
                  <>
                    ورود و دریافت دروس
                    <LogIn className='size-4' />
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}
