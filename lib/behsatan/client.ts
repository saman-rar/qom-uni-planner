import { hasNonEmptyAuthToken, parseAuthToken, type ParsedAuthToken } from './auth-token';
import { CookieJar } from './cookie-jar';
import { BehsatanError } from './errors';
import { BehsatanHttpClient } from './http';

export const LOGIN_API_PATH = '/frm/loginapi/loginapi.svc/';
export const NAV_API_PATH = '/frm/sys/sys.svc/';
export const COURSES_API_PATH =
  '/frm/BAS0237_CMP_ViewReport/BAS0237_CMP_ViewReport.svc/';

export type BehsatanRp = {
  f?: string;
  ft?: string;
  seq?: string;
  sid?: string;
  ct?: string;
  subfrm?: string;
  ut?: string;
  TrmType?: string;
};

export type AuthenticationState = {
  token: ParsedAuthToken;
  sid: string;
  ut: string;
  trmType?: string;
  rp: BehsatanRp;
};

export type CaptchaResult = {
  captcha: string;
  sid: string;
  rp: BehsatanRp;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function extractRp(response: Record<string, unknown>): BehsatanRp {
  const oaut = asRecord(response.oaut);
  const rp = asRecord(oaut?.rp) ?? {};
  const result: BehsatanRp = {};
  for (const key of ['f', 'ft', 'seq', 'sid', 'ct', 'subfrm', 'ut', 'TrmType'] as const) {
    const value = asString(rp[key]);
    if (value !== '') result[key] = value;
  }
  return result;
}

function extractSp(response: Record<string, unknown>): Record<string, unknown> {
  const oaut = asRecord(response.oaut);
  return asRecord(oaut?.sp) ?? {};
}

export function extractResponseMessages(response: Record<string, unknown>): string[] {
  const messages: string[] = [];
  const msg = asRecord(response.msg);
  if (!msg) return messages;

  const add = (value: unknown) => {
    if (typeof value === 'string' && value.trim()) messages.push(value.trim());
    else if (Array.isArray(value)) {
      for (const item of value) add(item);
    } else {
      const record = asRecord(value);
      if (!record) return;
      if (typeof record.m === 'string') add(record.m);
      if (typeof record.message === 'string') add(record.message);
      if (Array.isArray(record.m)) add(record.m);
    }
  };

  add(msg.errors);
  if (messages.length === 0) {
    add(msg.c);
    add(msg.war);
  }
  return messages;
}

export function extractNewCaptchaFromResponse(
  response: Record<string, unknown>,
): string | undefined {
  const capt = asString(response.capt);
  if (!capt.trim()) return undefined;
  return toCaptchaDataUrl(capt);
}

export function toCaptchaDataUrl(capt: string): string {
  const cleaned = capt.trim().replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
  let mime = 'image/png';
  if (cleaned.startsWith('/9j/')) mime = 'image/jpeg';
  else if (cleaned.startsWith('R0lGOD')) mime = 'image/gif';
  else if (cleaned.startsWith('iVBOR')) mime = 'image/png';
  return `data:${mime};base64,${cleaned}`;
}

function normalizeMessage(value: string): string {
  return value
    .replace(/[\u200B-\u200F]/g, '')
    .replace(/[يىئ]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function classifyAuthFailure(messages: string[]): {
  code: 'INVALID_CAPTCHA' | 'CAPTCHA_EXPIRED' | 'INVALID_CREDENTIALS' | 'SESSION_EXPIRED' | 'INVALID_RESPONSE';
} {
  const combined = normalizeMessage(messages.join(' '));
  if (/کد\s*امنی|امنیتی|کپچا|captcha|security\s*code/.test(combined)) {
    if (/منقضی|اعتبار|زمان|expired/.test(combined)) return { code: 'CAPTCHA_EXPIRED' };
    return { code: 'INVALID_CAPTCHA' };
  }
  if (/کاربری|رمز|عبور|password|username|credential/.test(combined)) {
    return { code: 'INVALID_CREDENTIALS' };
  }
  if (/نشست|session|مجدد|expired|منقضی|ورود/.test(combined)) {
    return { code: 'SESSION_EXPIRED' };
  }
  return { code: 'INVALID_RESPONSE' };
}

export function classifySessionMessages(messages: string[]): BehsatanError | null {
  if (messages.length === 0) return null;
  const combined = normalizeMessage(messages.join(' '));
  if (
    /50216|مجدد.*وارد|وارد\s*سامانه\s*شوید|نشست|session|expired|منقضی|لاگین|login|احراز\s*هویت|دسترسی/.test(
      combined,
    )
  ) {
    return new BehsatanError('SESSION_EXPIRED');
  }
  return null;
}

export class BehsatanClient {
  private readonly jar: CookieJar;
  private readonly http: BehsatanHttpClient;

  constructor(jar = new CookieJar()) {
    this.jar = jar;
    this.http = new BehsatanHttpClient(jar);
  }

  get cookies(): CookieJar {
    return this.jar;
  }

  private async loadCaptcha(act: '00' | '01'): Promise<CaptchaResult> {
    const response = await this.http.postJson(
      LOGIN_API_PATH,
      { act, r: {}, rp: {} },
      { referer: 'https://edu.qom.ac.ir/browser/fa/auth/login' },
    );
    const capt = asString(response.capt);
    if (!capt.trim()) {
      throw new BehsatanError('CAPTCHA_UNAVAILABLE');
    }
    const rp = extractRp(response);
    const sid = rp.sid || this.cookies.get('ASP.NET_SessionId') || '';
    if (!sid) throw new BehsatanError('INVALID_RESPONSE');
    return {
      captcha: toCaptchaDataUrl(capt),
      sid,
      rp,
    };
  }

  async getInitialCaptcha(): Promise<CaptchaResult> {
    return this.loadCaptcha('00');
  }

  async refreshCaptcha(): Promise<CaptchaResult> {
    return this.loadCaptcha('01');
  }

  async login(
    username: string,
    password: string,
    captchaAnswer: string,
  ): Promise<AuthenticationState> {
    const response = await this.http.postJson(
      LOGIN_API_PATH,
      {
        act: '09',
        r: {
          l: username,
          p: password,
          c: captchaAnswer,
          code: '',
          ticket: '',
          d: '0',
        },
        rp: {},
      },
      { referer: 'https://edu.qom.ac.ir/browser/fa/auth/login' },
    );

    if (hasNonEmptyAuthToken(response.t)) {
      const token = parseAuthToken(response.t);
      if (!token) throw new BehsatanError('INVALID_RESPONSE');
      const rp = extractRp(response);
      const sp = extractSp(response);
      const sid = rp.sid || this.cookies.get('ASP.NET_SessionId') || '';
      if (!sid) throw new BehsatanError('INVALID_RESPONSE');
      const ut = asString(sp.UsrType) || rp.ut || '0';
      const trmType = asString(sp.TrmType) || rp.TrmType || undefined;
      return { token, sid, ut, trmType, rp };
    }

    const messages = extractResponseMessages(response);
    const { code } = classifyAuthFailure(messages);
    const captcha = extractNewCaptchaFromResponse(response);
    throw new BehsatanError(code, { captcha });
  }

  async navigate(
    state: AuthenticationState,
    options: { fid: string; ft: string; subfrm?: string; trmType?: string },
  ): Promise<Record<string, unknown>> {
    const rpSp: Record<string, string> = {
      BrnNo: '0',
      BrnLimit: '0',
      UsrType: state.ut,
    };
    if (options.trmType) rpSp.TrmType = options.trmType;
    const body: Record<string, unknown> = {
      act: 'nav',
      r: {
        fid: options.fid,
        ft: options.ft,
        subfrm: options.subfrm ?? '',
      },
      rp: {
        sp: JSON.stringify(rpSp),
        loc: 'fa',
        ut: state.ut,
        b: '0',
        sid: state.sid,
      },
      t: state.token.raw,
    };
    return this.http.postJson(NAV_API_PATH, body, {
      referer: 'https://edu.qom.ac.ir/browser/fa/',
    });
  }

  async navigateToCourseReport(
    state: AuthenticationState,
  ): Promise<Record<string, unknown>> {
    return this.navigate(state, {
      fid: '212',
      ft: '1',
      subfrm: '',
      trmType: state.trmType || '2',
    });
  }

  async fetchStartupMenu(
    state: AuthenticationState,
  ): Promise<Record<string, unknown>> {
    const sp: Record<string, string> = { UsrType: state.ut };
    return this.http.postJson(
      '/frm/F0213_PROCESS_SYSMENU0/F0213_PROCESS_SYSMENU0.svc/',
      {
        act: '10',
        r: {},
        rp: {
          ...state.rp,
          sp: JSON.stringify(sp),
          loc: 'fa',
          c: '11130',
          ut: state.ut,
          sid: state.sid,
        },
        t: state.token.raw,
      },
      { referer: 'https://edu.qom.ac.ir/browser/fa/' },
    );
  }

  async fetchOfferedCourses(
    state: AuthenticationState,
  ): Promise<Record<string, unknown>> {
    const sp: Record<string, string> = { UsrType: state.ut };
    // TrmType selects the offered-courses report variant. Prefer the value
    // returned by Behsatan; the standard current-term report is type 2.
    sp.TrmType = state.trmType || '2';

    return this.http.postJson(
      COURSES_API_PATH,
      {
        MaxHlp: 200,
        act: '08',
        r: {
          Ra3: '0',
          BMu: '<Root/>',
          BMv: '<Root/>',
          AFek: '1',
        },
        rp: {
          c: 110015,
          ct: state.rp.ct ?? '',
          f: '212',
          ft: '1',
          seq: state.rp.seq ?? '',
          sid: state.sid,
          sp: JSON.stringify(sp),
          subfrm: '0',
          ut: state.ut,
        },
        t: state.token.raw,
      },
      { referer: 'https://edu.qom.ac.ir/browser/fa/' },
    );
  }
}

export function applyNavigationResponse(
  state: AuthenticationState,
  response: Record<string, unknown>,
): AuthenticationState {
  const rp = extractRp(response);
  const sp = extractSp(response);
  const sid = rp.sid || state.sid;
  const refreshedToken = hasNonEmptyAuthToken(response.t)
    ? parseAuthToken(response.t)
    : null;
  return {
    ...state,
    token: refreshedToken ?? state.token,
    sid,
    ut: asString(sp.UsrType) || state.ut,
    trmType: asString(sp.TrmType) || state.trmType,
    rp: {
      ...state.rp,
      ...rp,
      f: rp.f || state.rp.f || '212',
      ft: rp.ft || state.rp.ft || '1',
      sid,
    },
  };
}
