/**
 * 流年 verdicts: a year is read with the same scorer as a decade and a month.
 */
import { describe, it, expect } from 'vitest';
import { buildChart } from '../src/engine/chart';
import { analyzeChart } from '../src/analyzer/index';
import { scoreYears } from '../src/analyzer/topics/yearly';
import { scoreMonths } from '../src/analyzer/topics/monthly';
import type { BirthInput } from '../src/engine/types';

// 1994-05-10 08:15 Singapore, a weak 丙 Fire day master helped by Wood and Fire.
const birth: BirthInput = {
  year: 1994, month: 5, day: 10, hour: 8, minute: 15,
  timeZone: 'Asia/Singapore', longitude: 103.82, gender: 'male',
  useTrueSolarTime: true, lateZi: 'next-day',
} as BirthInput;

describe('scoreYears', () => {
  const chart = buildChart(birth);
  const { yongShen } = analyzeChart(chart);
  const years = scoreYears(chart, yongShen, 2026, 2028);

  it('reads 2026 to 2028 for this chart', () => {
    expect(years.map((y) => [y.year, y.ganZhi, y.verdict])).toEqual([
      [2026, '丙午', '有利'],   // Fire stem and branch: both favourable
      [2027, '丁未', '平稳'],   // Fire helps, Earth works against
      [2028, '戊申', '不利'],   // Earth and Metal: both against
    ]);
  });

  it('gives a reason for every year', () => {
    for (const y of years) expect(y.notes.length).toBeGreaterThan(0);
  });

  it('scores a year exactly as a month with the same pillar', () => {
    // A month whose stem and branch equal a year's gets the same score:
    // one scorer, so the layers can't disagree for hidden reasons.
    const months = scoreMonths(chart, yongShen, 2026);
    const june = months.find((m) => m.ganZhi === '甲午')!;
    const y2014 = scoreYears(chart, yongShen, 2014, 2014)[0]!;
    expect(y2014.ganZhi).toBe('甲午');
    expect(y2014.score).toBe(june.score);
    expect(y2014.verdict).toBe(june.verdict);
  });
});
