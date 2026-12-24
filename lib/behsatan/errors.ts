export type BehsatanErrorCode =
  | 'VALIDATION'
  | 'INVALID_CREDENTIALS'
  | 'INVALID_CAPTCHA'
  | 'CAPTCHA_EXPIRED'
  | 'CAPTCHA_UNAVAILABLE'
  | 'CONNECTION_ERROR'
  | 'SESSION_EXPIRED'
  | 'INVALID_RESPONSE'
  | 'RATE_LIMITED'
  | 'ATTEMPT_EXPIRED'
  | 'UNKNOWN';

export const BEHSATAN_ERROR_MESSAGES: Record<BehsatanErrorCode, string> = {
  VALIDATION: 'Please check the information you entered.',
  INVALID_CREDENTIALS: 'Invalid username or password.',
  INVALID_CAPTCHA: 'Incorrect or expired CAPTCHA.',
  CAPTCHA_EXPIRED: 'Incorrect or expired CAPTCHA.',
  CAPTCHA_UNAVAILABLE: 'CAPTCHA image loading failure.',
  CONNECTION_ERROR: 'Behsatan connection error.',
  SESSION_EXPIRED:
    'Your Behsatan session has expired. Please sign in again.',
  INVALID_RESPONSE:
    'Unexpected response from Behsatan. Please try again.',
  RATE_LIMITED: 'Too many attempts. Please wait and try again.',
  ATTEMPT_EXPIRED: 'Authentication session expired. Please try again.',
  UNKNOWN: 'Something went wrong. Please try again.',
};

const ERROR_STATUS: Record<BehsatanErrorCode, number> = {
  VALIDATION: 400,
  INVALID_CREDENTIALS: 401,
  INVALID_CAPTCHA: 400,
  CAPTCHA_EXPIRED: 400,
  CAPTCHA_UNAVAILABLE: 502,
  CONNECTION_ERROR: 502,
  SESSION_EXPIRED: 401,
  INVALID_RESPONSE: 502,
  RATE_LIMITED: 429,
  ATTEMPT_EXPIRED: 410,
  UNKNOWN: 500,
};

export class BehsatanError extends Error {
  readonly code: BehsatanErrorCode;
  readonly status: number;
  readonly captcha?: string;

  constructor(
    code: BehsatanErrorCode,
    options?: { message?: string; status?: number; captcha?: string },
  ) {
    super(options?.message ?? BEHSATAN_ERROR_MESSAGES[code]);
    this.name = 'BehsatanError';
    this.code = code;
    this.status = options?.status ?? ERROR_STATUS[code];
    this.captcha = options?.captcha;
  }
}

export function toBehsatanError(error: unknown): BehsatanError {
  if (error instanceof BehsatanError) return error;
  return new BehsatanError('UNKNOWN');
}
