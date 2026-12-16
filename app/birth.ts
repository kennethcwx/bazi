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
  };
}

/** The person's own calendar date, YYYY-MM-DD. Never the server's: the
 *  server runs on UTC, a day behind Singapore every morning until 08:00. */
export function localIso(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
