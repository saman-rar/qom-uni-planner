import { CookieJar } from './cookie-jar';
import { BehsatanError } from './errors';

export const BEHSATAN_ORIGIN = 'https://edu.qom.ac.ir';

const DEFAULT_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json;charset=UTF-8',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'fa-IR,fa;q=0.9,en;q=0.6',
  Origin: BEHSATAN_ORIGIN,
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

export class BehsatanHttpClient {
  private readonly jar: CookieJar;
  private readonly timeoutMs: number;

  constructor(jar: CookieJar, timeoutMs = 15000) {
    this.jar = jar;
    this.timeoutMs = timeoutMs;
  }

  get cookies(): CookieJar {
    return this.jar;
  }

  async postJson(
    path: string,
    body: unknown,
    options?: { referer?: string },
  ): Promise<Record<string, unknown>> {
    const url = path.startsWith('https://')
      ? path
      : `${BEHSATAN_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;

    if (!url.startsWith('https://')) {
      throw new BehsatanError('CONNECTION_ERROR');
    }

    const headers: Record<string, string> = {
      ...DEFAULT_HEADERS,
      Referer: options?.referer ?? `${BEHSATAN_ORIGIN}/browser/fa/`,
    };

    const cookieHeader = this.jar.toHeader();
    if (cookieHeader) headers.Cookie = cookieHeader;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        redirect: 'manual',
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new BehsatanError('CONNECTION_ERROR');
    }

    this.jar.updateFromResponse(response.headers);

    if (response.status >= 300 && response.status < 400) {
      // Never follow redirects: doing so could leak the temporary cookie jar.
      throw new BehsatanError('CONNECTION_ERROR');
    }

    if (response.status === 401) {
      throw new BehsatanError('SESSION_EXPIRED');
    }

    if (!response.ok) {
      throw new BehsatanError('CONNECTION_ERROR');
    }

    let text: string;
    try {
      text = await response.text();
    } catch {
      throw new BehsatanError('CONNECTION_ERROR');
    }

    if (!text.trim()) {
      throw new BehsatanError('INVALID_RESPONSE');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new BehsatanError('INVALID_RESPONSE');
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new BehsatanError('INVALID_RESPONSE');
    }

    return parsed as Record<string, unknown>;
  }
}
