/**
 * The Today read gathers existing judgements; these tests pin that it does
 * not invent new ones and that it agrees with the sources it draws from.
 */

import { describe, it, expect } from 'vitest';
import { buildChart, transitPillars } from '../src/engine/chart';
import { readToday, ELEMENT_COLOUR, ELEMENT_DIRECTION, SOLAR_TERM } from '../src/analyzer/topics/today';
import { favourOf, forecastRelationship } from '../src/analyzer/topics/forecast';
import { dayTenGod } from '../src/analyzer/topics/dayread';
import { ELEMENTS } from '../src/analyzer/elements';
import { LOCALES } from '../src/i18n/text';
import type { BirthInput } from '../src/engine/types';

const birth = (o: Partial<BirthInput> = {}): BirthInput => ({
  year: 1990, month: 6, day: 15, hour: 14, minute: 30,
  timeZone: 'Asia/Singapore', gender: 'male', useTrueSolarTime: false, ...o,
});
const chart = buildChart(birth());

describe('today — the day itself', () => {
  it('reads 2026-12-15 as 癸亥, Water, in 大雪 on 十一月初七', () => {
    const r = readToday(chart, '2026-12-15');
    expect(r.ganZhi).toBe('癸亥');
    expect(r.element).toBe('水');
    expect(r.branchElement).toBe('水');
    expect(r.term.zh).toBe('大雪');
    expect(r.term.en).toBe('Major Snow');
    expect(r.lunar).toBe('十一月初七');
  });

  it('uses the same day pillar as the engine for every day of a 60-day cycle', () => {
    const start = Date.UTC(2026, 0, 1);
    for (let i = 0; i < 60; i++) {
      const d = new Date(start + i * 86_400_000);
      const iso = d.toISOString().slice(0, 10);
      const p = transitPillars(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()).day;
      const r = readToday(chart, iso);
      expect(r.ganZhi).toBe(p.getName());
      expect(r.tenGod).toBe(dayTenGod(chart, r.stem));
    }
  });
});

describe('today — agrees with the forecast', () => {
  it('has the same mode, band and form as the relationship forecast for that date', () => {
    const start = Date.UTC(2026, 0, 1);
    for (let i = 0; i < 60; i++) {
      const d = new Date(start + i * 86_400_000);
      const iso = d.toISOString().slice(0, 10);
      const f = forecastRelationship(chart, d, 1).days[0]!;
      const r = readToday(chart, iso);
      expect(r.relationship.mode).toBe(f.mode);
      expect(r.relationship.band).toBe(f.band);
      expect(r.form).toBe(f.form);
    }
  });

  it('keeps the form line out of the relationship notes', () => {
    for (const iso of ['2026-12-15', '2026-12-16', '2026-12-17', '2027-01-03']) {
      const r = readToday(chart, iso);
      for (const n of r.relationship.notes) {
        expect(n.en).not.toMatch(/favourable element|element you do without/);
      }
    }
  });

  it('returns twelve hours, one per 时辰, in order', () => {
    const r = readToday(chart, '2026-12-15');
    expect(r.hours).toHaveLength(12);
    expect(r.hours.map((h) => h.branch).join('')).toBe('子丑寅卯辰巳午未申酉戌亥');
  });
});

describe('today — favourable elements', () => {
  it('leans on exactly the chart\'s favourable elements', () => {
    const r = readToday(chart, '2026-12-15');
    expect(r.favourable).toEqual(favourOf(chart).favourable);
    expect(r.lean.map((l) => l.element)).toEqual([...r.favourable]);
  });

  it('has a colour and a direction for every element, in both languages', () => {
    for (const e of ELEMENTS) {
      for (const l of LOCALES) {
        expect(ELEMENT_COLOUR[e][l]).toBeTruthy();
        expect(ELEMENT_DIRECTION[e][l]).toBeTruthy();
      }
    }
  });

  it('names all 24 solar terms in English', () => {
    expect(Object.keys(SOLAR_TERM)).toHaveLength(24);
  });
});

describe('today — language', () => {
  it('writes the headline in each language without mixing scripts in English', () => {
    const r = readToday(chart, '2026-12-15');
    expect(r.headline.zh).toMatch(/水日/);
    expect(r.headline.en).toMatch(/^A Water day/);
    expect(r.headline.en).not.toMatch(/[一-鿿]/);
  });
});

describe('today — work and money', () => {
  it('carries the work and money reads for the day, with a note each', () => {
    const r = readToday(chart, '2026-12-15');
    expect(r.work.notes.length).toBeGreaterThan(0);
    expect(r.money.notes.length).toBeGreaterThan(0);
    if (r.work.band === 'quiet') expect(r.work.mode).toBe('quiet');
    if (r.money.band === 'quiet') expect(r.money.mode).toBe('quiet');
  });
});
