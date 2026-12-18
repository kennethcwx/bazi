/**
 * Daily check-ins: how the person says a day went. Kept on the device only,
 * like the rest of their details, keyed by their own calendar date.
 */

export type CheckIn = 'smooth' | 'mixed' | 'rough';

const KEY = 'bazi_checkin';
const VALID = new Set<CheckIn>(['smooth', 'mixed', 'rough']);

/** Every logged day, YYYY-MM-DD → outcome. Unknown values are dropped. */
export function readCheckIns(): Record<string, CheckIn> {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, CheckIn> = {};
    for (const [d, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(d) && VALID.has(v as CheckIn)) out[d] = v as CheckIn;
    }
    return out;
  } catch { return {}; }
}

/** Log a day, or clear it with null. Storage failures are ignored: a nicety. */
export function writeCheckIn(date: string, v: CheckIn | null): void {
  try {
    const all = readCheckIns();
    if (v) all[date] = v; else delete all[date];
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* storage unavailable */ }
}
