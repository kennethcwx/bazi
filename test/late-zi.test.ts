/**
 * 晚子时: a birth from 23:00. Two schools. By default the 子 hour opens the
 * next day; the 夜子时 school keeps the birth date's day pillar. The hour
 * pillar is the same either way, and nothing changes before 23:00.
 */

import { describe, it, expect } from 'vitest';
import { LunarSect2EightCharProvider, SolarTime } from 'tyme4ts';
import { buildChart } from '../src/engine/chart';
import { formatNote, isCaveat } from '../src/i18n/notes';
import type { BirthInput, LateZi } from '../src/engine/types';

const at = (hour: number, minute: number, lateZi?: LateZi, o: Partial<BirthInput> = {}) => buildChart({
  year: 1995, month: 3, day: 14, hour, minute, timeZone: 'Asia/Shanghai',
  gender: 'female', useTrueSolarTime: false, lateZi, ...o,
});

describe('晚子时 — the two schools', () => {
  it('advances the day pillar by default and keeps it under 夜子时', () => {
    const next = at(23, 30);
    const same = at(23, 30, 'same-day');
    const evening = at(22, 30);
    const morning = buildChart({ year: 1995, month: 3, day: 15, hour: 0, minute: 30, timeZone: 'Asia/Shanghai', gender: 'female', useTrueSolarTime: false });
    expect(next.pillars.day.ganZhi).toBe(morning.pillars.day.ganZhi);
    expect(same.pillars.day.ganZhi).toBe(evening.pillars.day.ganZhi);
    expect(next.pillars.day.ganZhi).not.toBe(same.pillars.day.ganZhi);
  });

  it('gives the same hour pillar under both schools', () => {
    expect(at(23, 30, 'same-day').pillars.hour!.ganZhi).toBe(at(23, 30).pillars.hour!.ganZhi);
  });

  it('agrees with tyme4ts\'s own 夜子时 provider across a full 60-day cycle', () => {
    const provider = new LunarSect2EightCharProvider();
    for (let i = 0; i < 60; i++) {
      const d = new Date(Date.UTC(2001, 0, 1) + i * 86_400_000);
      const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
      const ref = provider.getEightChar(SolarTime.fromYmdHms(y, m, day, 23, 20, 0).getLunarHour());
      const c = buildChart({ year: y, month: m, day, hour: 23, minute: 20, timeZone: 'Asia/Shanghai', gender: 'male', useTrueSolarTime: false, lateZi: 'same-day' });
      expect(c.pillars.day.ganZhi).toBe(ref.getDay().getName());
      expect(c.pillars.hour!.ganZhi).toBe(ref.getHour().getName());
    }
  });

  it('changes nothing for a birth before 23:00', () => {
    for (const h of [0, 6, 12, 22]) {
      expect(at(h, 59, 'same-day').pillars.day.ganZhi).toBe(at(h, 59).pillars.day.ganZhi);
      expect(at(h, 59, 'same-day').chartHash).toBe(at(h, 59).chartHash);
    }
  });

  it('decides by the charted clock, so true solar time can move a birth into or out of 23:00', () => {
    // 00:20 in Singapore is about 23:15 by the sun: a late-子 birth once corrected.
    const sg = (lateZi?: LateZi) => buildChart({ year: 1995, month: 3, day: 15, hour: 0, minute: 20, timeZone: 'Asia/Singapore', longitude: 103.82, gender: 'male', useTrueSolarTime: true, lateZi });
    expect(sg().moment.charted.hour).toBe(23);
    expect(sg('same-day').pillars.day.ganZhi).not.toBe(sg().pillars.day.ganZhi);
  });

  it('keeps the two schools apart in the reading cache', () => {
    expect(at(23, 30, 'same-day').chartHash).not.toBe(at(23, 30).chartHash);
  });

  it('treats an unknown value as the default', () => {
    const odd = at(23, 30, 'sideways' as LateZi);
    expect(odd.pillars.day.ganZhi).toBe(at(23, 30).pillars.day.ganZhi);
  });
});

describe('晚子时 — telling the person', () => {
  it('notes the rule on every 23:00 birth, in both languages, as a caveat', () => {
    for (const rule of ['next-day', 'same-day'] as const) {
      const note = at(23, 10, rule).moment.notes.find((n) => n.code === 'late-zi');
      expect(note).toEqual({ code: 'late-zi', convention: rule });
      expect(isCaveat(note!)).toBe(true);
      expect(formatNote(note!, 'zh')).toMatch(/晚子时/);
      expect(formatNote(note!, 'en')).toMatch(/after 23:00/);
    }
  });

  it('adds no note before 23:00 or when the hour is unknown', () => {
    expect(at(22, 50).moment.notes.some((n) => n.code === 'late-zi')).toBe(false);
    const unknown = buildChart({ year: 1995, month: 3, day: 14, timeZone: 'Asia/Shanghai', gender: 'male', lateZi: 'same-day' });
    expect(unknown.moment.notes.some((n) => n.code === 'late-zi')).toBe(false);
  });
});
