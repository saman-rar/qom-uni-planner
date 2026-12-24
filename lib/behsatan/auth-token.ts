export type ParsedAuthToken = {
  raw: string;
  ticket: string;
  idleTimeMinutes: number | null;
  payload: Record<string, unknown> | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function findStringField(
  record: Record<string, unknown> | null,
  keys: string[],
): string {
  if (!record) return '';
  const lowerKeys = new Map(
    Object.keys(record).map((key) => [key.toLowerCase(), key]),
  );
  for (const key of keys) {
    const actual = lowerKeys.get(key.toLowerCase());
    if (!actual) continue;
    const value = record[actual];
    if (typeof value === 'string' && value.trim()) return value;
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
}

function findNumberField(
  record: Record<string, unknown> | null,
  keys: string[],
): number | null {
  if (!record) return null;
  const lowerKeys = new Map(
    Object.keys(record).map((key) => [key.toLowerCase(), key]),
  );
  for (const key of keys) {
    const actual = lowerKeys.get(key.toLowerCase());
    if (!actual) continue;
    const value = record[actual];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

export function hasNonEmptyAuthToken(value: unknown): boolean {
  if (typeof value === 'string') return value.trim().length > 0 && value.trim() !== '{}';
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.keys(value as Record<string, unknown>).length > 0;
  }
  return false;
}

export function parseAuthToken(value: unknown): ParsedAuthToken | null {
  if (!hasNonEmptyAuthToken(value)) return null;

  let payload: Record<string, unknown> | null = null;
  let raw: string;

  if (typeof value === 'string') {
    raw = value.trim();
    if (raw.startsWith('{') || raw.startsWith('[')) {
      try {
        payload = asRecord(JSON.parse(raw));
      } catch {
        return null;
      }
      if (!payload) return null;
    }
  } else {
    payload = asRecord(value);
    if (!payload) return null;
    raw = JSON.stringify(payload);
  }

  const ticket = findStringField(payload, [
    'Ticket',
    'ticket',
    'AuthTicket',
    'Token',
  ]);
  const idleTime = findNumberField(payload, [
    'IdleTime',
    'idleTime',
    'IdleTimeMin',
    'ExpireMinutes',
  ]);

  if (payload && raw.startsWith('{')) {
    const hasAnyField = Object.keys(payload).length > 0;
    if (!hasAnyField) return null;
    // A ticket field, when present, must not be blank.
    const hasTicketKey = Object.keys(payload).some(
      (key) => key.toLowerCase() === 'ticket' || key.toLowerCase() === 'authticket',
    );
    if (hasTicketKey && !ticket) return null;
  }

  return {
    raw,
    ticket,
    idleTimeMinutes:
      idleTime !== null && idleTime > 0 ? Math.min(idleTime, 24 * 60) : null,
    payload,
  };
}
