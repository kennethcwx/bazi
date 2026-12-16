/**
 * The work and money day readers follow the relationship reader's rule: only
 * structure scores, colour only votes, and most days stay quiet.
 */

import { describe, it, expect } from 'vitest';
import { buildChart, transitPillars } from '../src/engine/chart';
import { readWorkDay, WORK_MODE_LABEL, type WorkDay } from '../src/analyzer/topics/workday';
import { readMoneyDay, MONEY_MODE_LABEL, STOREHOUSE, type MoneyDay } from '../src/analyzer/topics/moneyday';
import { favourOf } from '../src/analyzer/topics/forecast';
import type { Favour } from '../src/analyzer/topics/dayread';
import { controls, elementOfBranch, elementOfStem } from '../src/analyzer/elements';
import { LOCALES } from '../src/i18n/text';
import type { BirthInput, Chart } from '../src/engine/types';

const birth = (o: Partial<BirthInput> = {}): BirthInput => ({
  year: 1990, month: 6, day: 15, hour: 14, minute: 30,
  timeZone: 'Asia/Singapore', gender: 'male', useTrueSolarTime: false, ...o,
});
const CHINESE_PROSE = /[的是不有在了会要为与和之则者宜主多易]/;

const charts: Chart[] = [
  buildChart(birth()),
  buildChart(birth({ year: 1992, month: 11, day: 3, hour: 9, gender: 'female' })),
  buildChart(birth({ year: 1985, month: 2, day: 20, hour: 6 })),
  buildChart(birth({ year: 2001, month: 8, day: 8, hour: 22, gender: 'female' })),
];

function days(): { stem: string; branch: string }[] {
  const out = [];
  const start = Date.UTC(2026, 0, 1);
  for (let i = 0; i < 60; i++) {
    const d = new Date(start + i * 86_400_000);
    const p = transitPillars(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()).day;
    out.push({ stem: p.getHeavenStem().getName(), branch: p.getEarthBranch().getName() });
  }
  return out;
}
const CYCLE = days();
const work = (c: Chart): WorkDay[] => CYCLE.map((d) => readWorkDay(c, d));
const money = (c: Chart, f: Favour = favourOf(c)): MoneyDay[] => CYCLE.map((d) => readMoneyDay(c, f, d));
const text = (d: { notes: readonly { zh: string }[] }) => d.notes.map((n) => n.zh).join(' ');

describe('work day — what registers', () => {
  const STRUCTURAL = /事业宫|月柱伏吟|天克地冲/;

  it('only a relation to the career palace or a month-pillar mirror lifts a day', () => {
    for (const c of charts) {
      for (const d of work(c)) {
        const structural = STRUCTURAL.test(text(d));
        if (!structural) expect(d.band, text(d)).toBe('quiet');
        if (d.band !== 'quiet') expect(structural).toBe(true);
      }
    }
  });

  it('keeps most days quiet across a full cycle', () => {
    for (const c of charts) expect(work(c).filter((d) => d.band === 'quiet').length).toBeGreaterThan(30);
  });

  it('gives a mode to every day that registers and none to a quiet one', () => {
    for (const c of charts) {
      for (const d of work(c)) {
        if (d.band === 'quiet') expect(d.mode).toBe('quiet');
        else expect(['backed', 'pressed', 'shifting', 'friction']).toContain(d.mode);
      }
    }
  });

  it('reads a clash on the month branch as shifting unless something heavier outvotes it', () => {
    for (const c of charts) {
      for (const d of work(c).filter((x) => /冲事业宫/.test(text(x)) && !/刑|害|破/.test(text(x)))) {
        expect(d.mode).toBe('shifting');
      }
    }
  });

  it('flags the one day in sixty that repeats the month pillar', () => {
    for (const c of charts) {
      const mirror = work(c).filter((d) => /月柱伏吟/.test(text(d)));
      expect(mirror).toHaveLength(1);
      expect(mirror[0]!.band).not.toBe('quiet');
    }
  });

  it('names a ten god every day', () => {
    for (const d of work(charts[0]!)) expect(d.notes.length).toBeGreaterThan(0);
  });
});

describe('money day — what registers', () => {
  it('only 财透通根, 群劫争财 or 冲开财库 lifts a day', () => {
    for (const c of charts) {
      for (const d of money(c)) {
        const structural = /财透通根|财旺身弱|群劫争财|冲开/.test(text(d));
        if (!structural) expect(d.band, text(d)).toBe('quiet');
        if (d.band !== 'quiet') expect(structural).toBe(true);
      }
    }
  });

  it('marks 财透通根 exactly on days whose stem and branch are both the wealth element', () => {
    for (const c of charts) {
      const wealth = controls(c.dayMasterElement);
      CYCLE.forEach((day, i) => {
        const both = elementOfStem(day.stem) === wealth && elementOfBranch(day.branch) === wealth;
        expect(/财透通根|财旺身弱/.test(text(money(c)[i]!))).toBe(both);
      });
    }
  });

  it('only opens the storehouse when the chart holds it', () => {
    for (const c of charts) {
      const store = STOREHOUSE[controls(c.dayMasterElement)];
      const held = [c.pillars.year, c.pillars.month, c.pillars.day, c.pillars.hour]
        .some((p) => p?.branch === store);
      const opened = money(c).some((d) => /冲开/.test(text(d)));
      if (!held) expect(opened).toBe(false);
    }
  });

  it('keeps most days quiet across a full cycle', () => {
    for (const c of charts) expect(money(c).filter((d) => d.band === 'quiet').length).toBeGreaterThan(30);
  });

  it('reads the same money day as within reach or spending depending on whether wealth is favourable', () => {
    const c = charts[0]!;
    const wealth = controls(c.dayMasterElement);
    const fav: Favour = { favourable: [wealth], unfavourable: [] };
    const unfav: Favour = { favourable: [], unfavourable: [wealth] };
    const a = money(c, fav);
    const b = money(c, unfav);
    for (let i = 0; i < 60; i++) {
      expect(b[i]!.score).toBe(a[i]!.score);
      if (/财透通根|财旺身弱/.test(text(a[i]!))) {
        expect(a[i]!.mode).not.toBe('spending');
        expect(text(b[i]!)).toMatch(/财旺身弱/);
      }
    }
  });
});

describe('work and money — language', () => {
  it('writes every note in both languages without leaking Chinese prose into English', () => {
    for (const c of charts) {
      for (const d of [...work(c), ...money(c)]) {
        for (const n of d.notes) {
          expect(n.zh.length).toBeGreaterThan(0);
          expect(CHINESE_PROSE.test(n.en), `leaked: ${n.en}`).toBe(false);
        }
      }
    }
    for (const m of [...Object.values(WORK_MODE_LABEL), ...Object.values(MONEY_MODE_LABEL)]) {
      for (const l of LOCALES) expect(m[l].length).toBeGreaterThan(0);
    }
  });
});
