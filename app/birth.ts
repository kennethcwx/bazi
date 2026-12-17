/**
 * A remembered birth as the API's request body. Shared by the Today and
 * Chart screens so both ask about the same moment in the same way.
 */

import { PLACES } from '../src/places';
import type { SavedBirth } from '../src/storage';

export function birthPayload(b: Omit<SavedBirth, 'label'>) {
  const [y, mo, d] = b.date.split('-').map(Number);
  const [h, mi] = b.time ? b.time.split(':').map(Number) : [undefined, undefined];
  const p = PLACES[b.placeIndex]!;
  return {
    year: y, month: mo, day: d,
    ...(b.timeKnown && h !== undefined ? { hour: h, minute: mi ?? 0 } : {}),
    timeZone: p.tz,
    longitude: p.lon,
    gender: b.gender,
    useTrueSolarTime: b.useTrueSolarTime,
    lateZi: b.lateZi ?? 'next-day',
  };
}

/** The person's own calendar date, YYYY-MM-DD. Never the server's: the
 *  server runs on UTC, a day behind Singapore every morning until 08:00. */
export function localIso(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Whether a clock time is near enough to 23:00 that the 晚子时 rule could
 * apply once true solar time moves it (up to about two hours in western
 * China). The form only offers the rule then, so nobody else sees it.
 */
export function nearLateZi(time: string): boolean {
  const h = Number(time.slice(0, 2));
  return time.length >= 4 && (h >= 22 || h <= 1);
}
