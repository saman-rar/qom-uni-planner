export class CookieJar {
  private cookies = new Map<string, string>();

  updateFromResponse(headers: Headers) {
    const headersWithSetCookie = headers as Headers & {
      getSetCookie?: () => string[];
    };

    let setCookies: string[] = [];
    if (typeof headersWithSetCookie.getSetCookie === 'function') {
      setCookies = headersWithSetCookie.getSetCookie();
    } else {
      const raw = headers.get('set-cookie');
      if (raw) {
        setCookies = raw.split(/,(?=\s*[A-Za-z0-9!#$%&'*+.^_`|~-]+=)/);
      }
    }

    for (const header of setCookies) {
      const parts = header.split(';');
      const nameValue = parts[0]?.trim();
      if (!nameValue) continue;
      const equalsIndex = nameValue.indexOf('=');
      if (equalsIndex <= 0) continue;

      const name = nameValue.slice(0, equalsIndex).trim();
      const value = nameValue.slice(equalsIndex + 1).trim();
      if (!name) continue;

      let expired = false;
      let maxAgeDelete = false;
      for (const part of parts.slice(1)) {
        const trimmed = part.trim();
        const lower = trimmed.toLowerCase();
        if (lower.startsWith('max-age=')) {
          const maxAge = Number(trimmed.slice('max-age='.length));
          if (Number.isNaN(maxAge) || maxAge <= 0) maxAgeDelete = true;
        } else if (lower.startsWith('expires=')) {
          const expiresAt = Date.parse(trimmed.slice('expires='.length));
          if (!Number.isNaN(expiresAt) && expiresAt <= Date.now()) expired = true;
        }
      }

      if (expired || maxAgeDelete || value === 'deleted') {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }

  get(name: string): string | undefined {
    return this.cookies.get(name);
  }

  toHeader(): string {
    return Array.from(this.cookies.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
  }

  hasCookies(): boolean {
    return this.cookies.size > 0;
  }

  serialize(): Record<string, string> {
    return Object.fromEntries(this.cookies.entries());
  }

  restore(cookies: Record<string, string>): void {
    this.cookies.clear();
    for (const [name, value] of Object.entries(cookies)) {
      if (name) this.cookies.set(name, value);
    }
  }

  clear() {
    this.cookies.clear();
  }
}
