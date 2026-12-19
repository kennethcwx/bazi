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

/**
 * When each day was logged, YYYY-MM-DD → ISO instant. Kept under its own key
 * so check-ins saved before times were recorded stay readable as they are;
 * those days simply have no time.
 */
const AT_KEY = 'bazi_checkin_at';

export function readCheckInTimes(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(AT_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, string> = {};
    for (const [d, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(d) && typeof v === 'string' && !Number.isNaN(Date.parse(v))) out[d] = v;
    }
    return out;
  } catch { return {}; }
}

/**
 * Log a day, or clear it with null. Logging (or changing the answer) records
 * the moment it was logged; clearing removes the time too. Storage failures
 * are ignored: a nicety.
 */
export function writeCheckIn(date: string, v: CheckIn | null, at: Date = new Date()): void {
  try {
    const all = readCheckIns();
    const times = readCheckInTimes();
    if (v) { all[date] = v; times[date] = at.toISOString(); }
    else { delete all[date]; delete times[date]; }
    window.localStorage.setItem(KEY, JSON.stringify(all));
    window.localStorage.setItem(AT_KEY, JSON.stringify(times));
  } catch { /* storage unavailable */ }
}

/** "9:42 pm" / "下午9:42": the clock time a day was logged, in the reader's language. */
export function loggedTime(iso: string | undefined, locale: 'zh' | 'en'): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleTimeString(locale === 'zh' ? 'zh-CN' : 'en-SG', { hour: 'numeric', minute: '2-digit' });
}
