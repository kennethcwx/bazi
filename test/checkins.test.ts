/**
 * Check-ins keep the time they were logged, without breaking logs saved
 * before times were recorded.
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { loggedTime, readCheckIns, readCheckInTimes, writeCheckIn } from '../app/checkins';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(k: string) { return this.map.has(k) ? this.map.get(k)! : null; }
  setItem(k: string, v: string) { this.map.set(k, String(v)); }
  removeItem(k: string) { this.map.delete(k); }
  clear() { this.map.clear(); }
}
const store = new MemoryStorage();
const originalWindow = (globalThis as { window?: unknown }).window;
(globalThis as { window?: unknown }).window = { localStorage: store };
afterAll(() => {
  if (originalWindow === undefined) delete (globalThis as { window?: unknown }).window;
  else (globalThis as { window?: unknown }).window = originalWindow;
});
beforeEach(() => store.clear());

describe('check-in times', () => {
  it('records when a day was logged', () => {
    const at = new Date('2026-12-19T13:42:00Z');
    writeCheckIn('2026-12-19', 'smooth', at);
    expect(readCheckIns()).toEqual({ '2026-12-19': 'smooth' });
    expect(readCheckInTimes()).toEqual({ '2026-12-19': at.toISOString() });
  });

  it('updates the time when the answer changes, and clears it with the log', () => {
    writeCheckIn('2026-12-19', 'smooth', new Date('2026-12-19T01:00:00Z'));
    writeCheckIn('2026-12-19', 'rough', new Date('2026-12-19T12:00:00Z'));
    expect(readCheckInTimes()['2026-12-19']).toBe('2026-12-19T12:00:00.000Z');
    writeCheckIn('2026-12-19', null);
    expect(readCheckIns()).toEqual({});
    expect(readCheckInTimes()).toEqual({});
  });

  it('keeps older logs that have no time', () => {
    store.setItem('bazi_checkin', JSON.stringify({ '2026-12-01': 'mixed' }));
    expect(readCheckIns()).toEqual({ '2026-12-01': 'mixed' });
    expect(readCheckInTimes()).toEqual({});
    expect(loggedTime(readCheckInTimes()['2026-12-01'], 'en')).toBeNull();
  });

  it('drops a time that is not a date', () => {
    store.setItem('bazi_checkin_at', JSON.stringify({ '2026-12-01': 'soon', bad: '2026-12-01T00:00:00Z' }));
    expect(readCheckInTimes()).toEqual({});
  });

  it('formats the time for the reader', () => {
    expect(loggedTime('2026-12-19T13:42:00Z', 'en')).toMatch(/\d{1,2}:42/);
  });
});
