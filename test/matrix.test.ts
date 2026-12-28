/**
 * The Destiny Matrix against published charts. The first fixture is a full
 * "Matrix of Destiny" chart copied off a picture point by point, including all
 * 64 ages; the second is another site's worked example.
 */

import { describe, expect, it } from 'vitest';
import { ageOn, ageRing, buildMatrix, pairMatrix, parseDate, reduce22, ringIndex, type NodeKey } from '../src/matrix/chart';
import { ARCANA, arcanum } from '../src/matrix/arcana';
import { sectionsOf, TOPICS, matrixUserMessage } from '../src/matrix/read';
import { DECK } from '../src/tarot/cards';

const on = (iso: string) => buildMatrix(parseDate(iso)!);

describe('reduce22', () => {
  it('keeps 22 and folds above it', () => {
    expect([22, 23, 29, 40, 88].map(reduce22)).toEqual([22, 5, 11, 4, 16]);
  });
});

describe('a published chart, point by point', () => {
  // The picture shows day 12, month 9 and a year point of 4 but no year;
  // 2002 gives a 4 directly (2+0+0+2).
  const m = on('2002-09-12');
  const expected: Record<NodeKey, number> = {
    day: 12, month: 9, year: 4, root: 7, centre: 5,
    fatherTop: 21, motherTop: 13, fatherLow: 11, motherLow: 19,
    dayMid: 11, dayIn: 17, dayHeart: 22, monthMid: 5, monthIn: 14, monthHeart: 19,
    yearMid: 13, yearIn: 9, rootMid: 19, rootIn: 12,
    fatherTopMid: 11, fatherTopIn: 8, motherTopMid: 4, motherTopIn: 18,
    fatherLowMid: 9, fatherLowIn: 16, motherLowMid: 7, motherLowIn: 6,
    channel: 21, money: 3, love: 6,
  };
  it('matches every node', () => {
    const got = Object.fromEntries(Object.entries(m.nodes).map(([k, p]) => [k, p.value]));
    expect(got).toEqual(expected);
  });
  it('matches every age on the ring', () => {
    const ring = ageRing(m).map((p) => p.value);
    expect(ring).toEqual([
      12, 3, 18, 6, 6, 15, 9, 3,
      21, 9, 6, 9, 3, 15, 12, 21,
      9, 13, 4, 8, 22, 3, 8, 21,
      13, 16, 3, 20, 17, 11, 21, 7,
      4, 5, 19, 7, 15, 5, 8, 19,
      11, 22, 11, 11, 18, 7, 7, 14,
      7, 22, 15, 5, 8, 17, 9, 10,
      19, 6, 5, 9, 4, 20, 16, 10,
    ]);
  });
});

describe('purposes', () => {
  it('matches a worked example (14 March 1992)', () => {
    const p = on('1992-03-14').purposes;
    expect([p.sky, p.earth, p.personal, p.father, p.mother, p.social, p.spiritual].map((x) => x.value))
      .toEqual([14, 8, 22, 22, 13, 8, 3]);
  });
});

describe('pairs', () => {
  it('adds the same point of both and does not care who is first', () => {
    const a = on('1994-05-10'); const b = on('1995-08-21');
    const ab = pairMatrix(a, b);
    for (const k of Object.keys(ab.nodes) as NodeKey[]) {
      expect(ab.nodes[k].value).toBe(reduce22(a.nodes[k].value + b.nodes[k].value));
      expect(pairMatrix(b, a).nodes[k].value).toBe(ab.nodes[k].value);
    }
  });
});

describe('dates and ages', () => {
  it('rejects dates that do not exist', () => {
    for (const bad of ['1994-02-30', '1994-13-01', '', 'x', null, 5]) expect(parseDate(bad)).toBeNull();
  });
  it('counts full years', () => {
    const b = parseDate('1994-05-10')!;
    expect(ageOn(b, parseDate('2026-05-09')!)).toBe(31);
    expect(ageOn(b, parseDate('2026-05-10')!)).toBe(32);
  });
  it('finds the point in force, and restarts at 80', () => {
    const ring = ageRing(on('1994-05-10'));
    expect(ring[ringIndex(32)]!.from).toBe(32);
    expect(ring[ringIndex(34)]!.from).toBe(33);
    expect(ring[ringIndex(39)]!.from).toBe(38);
    expect(ringIndex(80)).toBe(0);
  });
});

describe('meanings', () => {
  it('has all 22 in both languages', () => {
    expect(ARCANA).toHaveLength(22);
    for (const a of ARCANA) {
      for (const f of [a.name, a.gift, a.shadow, a.love, a.money]) {
        expect(f.zh.length).toBeGreaterThan(0);
        expect(f.en.length).toBeGreaterThan(0);
        expect(f.en).not.toMatch(/[\u4e00-\u9fff]/);
      }
    }
  });
  it('uses the older numbering: 8 Justice, 11 Strength, 22 the Fool', () => {
    expect(arcanum(8).name.en).toBe('Justice');
    expect(arcanum(11).name.en).toBe('Strength');
    expect(arcanum(22).name.en).toBe('The Fool');
  });
  it('shows the picture that belongs to the name', () => {
    for (const a of ARCANA) expect(DECK[a.card]!.name).toEqual(a.name);
  });
});

describe('what the model is given', () => {
  const m = on('1994-05-10');
  it('names every number in the topic, and never the birth date', () => {
    for (const locale of ['zh', 'en'] as const) {
      for (const topic of TOPICS) {
        const msg = matrixUserMessage({ matrix: m, pair: false, age: 32 }, topic, '', locale);
        expect(msg).not.toMatch(/1994|05-10/);
        for (const s of sectionsOf({ matrix: m, pair: false, age: 32 }).filter((x) => x.topics.includes(topic))) {
          for (const i of s.items) expect(msg).toContain(arcanum(i.point.value).name[locale]);
        }
      }
    }
  });
  it('a pair has no age section', () => {
    expect(sectionsOf({ matrix: m, pair: true, age: null }).some((s) => s.key === 'now')).toBe(false);
    expect(sectionsOf({ matrix: m, pair: false, age: 32 }).some((s) => s.key === 'now')).toBe(true);
  });
});
