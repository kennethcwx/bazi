/** Readings counted from the rising sign (whole-sign houses). */

import { describe, expect, it } from 'vitest';
import { computeNatal, longitude, SIGNS } from '../src/astro/natal';
import { HOUSE_WORD, readRising, readRisingDay, readSeason, risingSign } from '../src/astro/rising';

const J2000 = Date.UTC(2000, 0, 1, 12);
const DAY = 86_400_000;
const c = computeNatal({ instantMs: J2000, lat: 51.5, lon: 0, timeKnown: true }); // Aries rising
const none = computeNatal({ instantMs: J2000, lat: 51.5, lon: 0, timeKnown: false });
const zhInEn = /[\u4e00-\u9fff]/;

describe('rising sign', () => {
  it('needs a birth time', () => {
    expect(readRising(none)).toBeNull();
    expect(readRisingDay(none, J2000)).toBeNull();
    expect(readSeason(none, J2000)).toEqual([]);
  });

  it('names the traditional ruler and where it sits', () => {
    const r = readRising(c)!;
    expect(SIGNS[r.sign]!.en).toBe('Aries');
    expect(r.ruler).toBe('Mars');
    // Mars was at 28° Aquarius: the 11th sign counting from Aries.
    expect(r.rulerText.en).toContain('ruled by Mars, which sits in your 11th house (Aquarius)');
  });

  it('has a profile for every rising sign, in both languages', () => {
    const seen = new Set<number>();
    for (let h = 0; h < 24; h++) {
      const x = computeNatal({ instantMs: J2000 + h * 3_600_000, lat: 1.35, lon: 103.82, timeKnown: true });
      const r = readRising(x)!;
      seen.add(r.sign);
      for (const f of [r.way, r.watch, r.impression, r.rulerText]) {
        expect(f.zh.length).toBeGreaterThan(3);
        expect(f.en).not.toMatch(zhInEn);
      }
    }
    expect(seen.size).toBe(12);
  });

  it('puts the Moon in the first house when it is in the rising sign, and visits all twelve in a month', () => {
    const houses = new Set<number>();
    for (let i = 0; i < 28; i++) {
      const at = J2000 + i * DAY;
      const d = readRisingDay(c, at)!;
      const sign = Math.floor(longitude('Moon', new Date(at)) / 30);
      expect(d.house).toBe(((sign - risingSign(c)! + 12) % 12) + 1);
      expect(d.word).toBe(HOUSE_WORD[d.house - 1]);
      expect(d.text.en).not.toMatch(zhInEn);
      houses.add(d.house);
    }
    expect(houses.size).toBe(12);
  });

  it('notices a planet on the rising degree', () => {
    const onAsc = { ...c, ascendant: longitude('Sun', new Date(J2000)) };
    expect(readRisingDay(onAsc, J2000)!.touch!.source.en).toBe('Sun conjunct your rising degree');
  });

  it('says how long each planet stays', () => {
    const s = readSeason(c, J2000);
    expect(s.map((x) => x.key)).toEqual(['Sun', 'Venus', 'Mars', 'Mercury']);
    const sun = s[0]!;
    // The Sun left Capricorn on 20 January 2000 at 18:23 UT.
    expect([sun.house, sun.daysLeft]).toEqual([10, 20]);
  });
});
