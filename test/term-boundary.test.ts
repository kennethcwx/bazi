/**
 * The year and month pillars turn at a 节, an instant that is the same
 * everywhere. A birth must be compared to it as an instant, not by its local
 * clock: before this was fixed, a Chicago birth after the term but "before"
 * it on the local clock got the old month, and a Singapore birth just after a
 * term got the old month again once its ~65-minute solar correction was applied.
 */

import { describe, it, expect } from 'vitest';
import { SolarTerm, SolarTime } from 'tyme4ts';
import { buildChart } from '../src/engine/chart';
import type { BirthInput } from '../src/engine/types';

const BJ = 8 * 3_600_000;

/** The 节 of a year as UTC milliseconds. Term tables are in Beijing time. */
function termUtc(year: number, index: number): number {
  const t = SolarTerm.fromIndex(year, index).getJulianDay().getSolarTime();
  return Date.UTC(t.getYear(), t.getMonth() - 1, t.getDay(), t.getHour(), t.getMinute(), t.getSecond()) - BJ;
}

/** The wall clock in a zone at a UTC instant. */
function wall(utc: number, timeZone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(utc)).map((p) => [p.type, p.value]));
  return { year: +parts.year!, month: +parts.month!, day: +parts.day!, hour: +parts.hour!, minute: +parts.minute! };
}

/** Year and month pillars at an instant, read in the term tables' own clock. */
function expected(utc: number): { year: string; month: string } {
  const d = new Date(utc + BJ);
  const e = SolarTime.fromYmdHms(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(),
    d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()).getSixtyCycleHour().getEightChar();
  return { year: e.getYear().getName(), month: e.getMonth().getName() };
}

const PLACES = [
  { tz: 'America/Chicago', lon: -87.63 },
  { tz: 'Europe/Paris', lon: 2.35 },
  { tz: 'Asia/Singapore', lon: 103.82 },
  { tz: 'Asia/Shanghai', lon: 121.47 },
  { tz: 'Australia/Sydney', lon: 151.21 },
] as const;

describe('solar-term boundaries are compared as instants', () => {
  it('puts births 20 minutes either side of every 节 in 2020–2030 on the right side, in any zone', () => {
    for (let y = 2020; y <= 2030; y++) {
      for (let k = 1; k < 24; k += 2) {
        const term = termUtc(y, k);
        for (const offset of [-20, 20]) {
          const at = term + offset * 60_000;
          const want = expected(at);
          for (const p of PLACES) {
            for (const trueSolar of [true, false]) {
              const input: BirthInput = {
                ...wall(at, p.tz), timeZone: p.tz, longitude: p.lon,
                gender: 'female', useTrueSolarTime: trueSolar,
              };
              const c = buildChart(input);
              expect(c.pillars.month.ganZhi, `${p.tz} ${offset}min ${JSON.stringify(input)}`).toBe(want.month);
              expect(c.pillars.year.ganZhi).toBe(want.year);
            }
          }
        }
      }
    }
  });

  it('changes the year at 立春 by the instant, not the local date', () => {
    // 立春 2024 is 16:27 on 4 Feb in Beijing: 02:27 the same day in Chicago.
    const lichun = termUtc(2024, 3);
    const before = buildChart({ ...wall(lichun - 3_600_000, 'America/Chicago'), timeZone: 'America/Chicago', longitude: -87.63, gender: 'male', useTrueSolarTime: false });
    const after = buildChart({ ...wall(lichun + 3_600_000, 'America/Chicago'), timeZone: 'America/Chicago', longitude: -87.63, gender: 'male', useTrueSolarTime: false });
    expect(before.pillars.year.ganZhi).toBe('癸卯');
    expect(after.pillars.year.ganZhi).toBe('甲辰');
  });

  it('keeps the day and hour pillars on local solar time', () => {
    // Far from any term: true-solar time still moves the hour, as before.
    const base = { year: 2024, month: 3, day: 20, hour: 23, minute: 30, timeZone: 'Asia/Singapore', longitude: 103.82, gender: 'male' as const };
    const solar = buildChart({ ...base, useTrueSolarTime: true });
    const clock = buildChart({ ...base, useTrueSolarTime: false });
    expect(solar.pillars.hour!.branch).toBe('亥');
    expect(clock.pillars.hour!.branch).toBe('子');
  });
});
