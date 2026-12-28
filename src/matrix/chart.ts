/**
 * 命运矩阵 — the Destiny Matrix (Natalia Ladini, 2006).
 *
 * Arithmetic on a birth date and nothing else: no time, no place. Every point
 * is a sum of other points, and any sum over 22 is folded by adding its digits
 * until it is 1–22, one number per major arcanum. 22 itself stays 22.
 *
 * Each node keeps the sum it came from, so the page can show its working the
 * way the rest of the app does.
 */

export const reduce22 = (n: number): number => {
  let v = n;
  while (v > 22) v = [...String(v)].reduce((s, d) => s + Number(d), 0);
  return v;
};

/**
 * Personal square: day (left), month (top), year (right), root (bottom).
 * Family square: the corners between them. Each corner has two inner points
 * on the way to the centre: `…In` nearer the centre, `…Mid` between.
 */
export type NodeKey =
  | 'day' | 'month' | 'year' | 'root' | 'centre'
  | 'fatherTop' | 'motherTop' | 'fatherLow' | 'motherLow'
  | 'dayIn' | 'dayMid' | 'monthIn' | 'monthMid' | 'yearIn' | 'yearMid' | 'rootIn' | 'rootMid'
  | 'fatherTopIn' | 'fatherTopMid' | 'motherTopIn' | 'motherTopMid'
  | 'fatherLowIn' | 'fatherLowMid' | 'motherLowIn' | 'motherLowMid'
  | 'dayHeart' | 'monthHeart'
  | 'channel' | 'money' | 'love';

export type PurposeKey =
  | 'sky' | 'earth' | 'personal' | 'father' | 'mother' | 'social' | 'spiritual' | 'planetary';

export interface Point {
  readonly value: number;
  /** What was added, before folding. A single part means it was read off the date. */
  readonly parts: readonly number[];
}

export interface Matrix {
  readonly nodes: Readonly<Record<NodeKey, Point>>;
  readonly purposes: Readonly<Record<PurposeKey, Point>>;
}

export interface BirthDate { readonly year: number; readonly month: number; readonly day: number }

/** Parse YYYY-MM-DD, or null when it is not a real calendar date. */
export function parseDate(iso: unknown): BirthDate | null {
  const m = typeof iso === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null;
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(year, month - 1, day));
  if (year < 1000 || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return { year, month, day };
}

const add = (...parts: number[]): Point =>
  ({ value: reduce22(parts.reduce((a, b) => a + b, 0)), parts });

type Values = Record<NodeKey, number>;

function purposesOf(n: Pick<Values, 'day' | 'month' | 'year' | 'root' | 'fatherTop' | 'motherTop' | 'fatherLow' | 'motherLow'>): Matrix['purposes'] {
  const sky = add(n.month, n.root);
  const earth = add(n.day, n.year);
  const personal = add(sky.value, earth.value);
  const father = add(n.fatherTop, n.fatherLow);
  const mother = add(n.motherTop, n.motherLow);
  const social = add(father.value, mother.value);
  const spiritual = add(personal.value, social.value);
  const planetary = add(social.value, spiritual.value);
  return { sky, earth, personal, father, mother, social, spiritual, planetary };
}

const valuesOf = (nodes: Record<NodeKey, Point>): Values =>
  Object.fromEntries(Object.entries(nodes).map(([k, p]) => [k, p.value])) as Values;

export function buildMatrix({ year, month, day }: BirthDate): Matrix {
  const a = add(day);
  const b = add(month);
  const c = add(...[...String(year)].map(Number));
  const d = add(a.value, b.value, c.value);
  const e = add(a.value, b.value, c.value, d.value);

  /** Two points between a corner and the centre. */
  const chain = (corner: Point) => {
    const inner = add(corner.value, e.value);
    return { inner, mid: add(corner.value, inner.value) };
  };
  const f = add(a.value, b.value);
  const g = add(b.value, c.value);
  const h = add(c.value, d.value);
  const i = add(d.value, a.value);
  const [ca, cb, cc, cd] = [chain(a), chain(b), chain(c), chain(d)];
  const [cf, cg, ch, ci] = [chain(f), chain(g), chain(h), chain(i)];
  const channel = add(cc.inner.value, cd.inner.value);

  const nodes: Record<NodeKey, Point> = {
    day: a, month: b, year: c, root: d, centre: e,
    fatherTop: f, motherTop: g, fatherLow: h, motherLow: i,
    dayIn: ca.inner, dayMid: ca.mid, monthIn: cb.inner, monthMid: cb.mid,
    yearIn: cc.inner, yearMid: cc.mid, rootIn: cd.inner, rootMid: cd.mid,
    fatherTopIn: cf.inner, fatherTopMid: cf.mid, motherTopIn: cg.inner, motherTopMid: cg.mid,
    fatherLowIn: ch.inner, fatherLowMid: ch.mid, motherLowIn: ci.inner, motherLowMid: ci.mid,
    dayHeart: add(ca.inner.value, e.value), monthHeart: add(cb.inner.value, e.value),
    channel, money: add(cc.inner.value, channel.value), love: add(cd.inner.value, channel.value),
  };
  return { nodes, purposes: purposesOf(valuesOf(nodes)) };
}

/**
 * Two people: each point is the same point of both charts added together and
 * folded again. The purposes are then worked out from the pair's own corners.
 * Some calculators add only the four main points and rebuild the rest, which
 * can give a different number on the inner points; most add point by point.
 */
export function pairMatrix(x: Matrix, y: Matrix): Matrix {
  const nodes = Object.fromEntries(
    (Object.keys(x.nodes) as NodeKey[]).map((k) => [k, add(x.nodes[k].value, y.nodes[k].value)]),
  ) as Record<NodeKey, Point>;
  return { nodes, purposes: purposesOf(valuesOf(nodes)) };
}

/* ---------- the age ring ---------- */

/** The eight corners in the order a life walks them, ten years apart. */
export const RING: readonly NodeKey[] =
  ['day', 'fatherTop', 'month', 'motherTop', 'year', 'fatherLow', 'root', 'motherLow'];

/** The years within a decade that carry their own point, as charts label them. */
export const RING_YEARS = [0, 1, 2, 3, 5, 6, 7, 8] as const;

export interface AgePoint { readonly from: number; readonly value: number }

/** 64 points: each decade is halved three times between its two corners. */
export function ageRing(m: Matrix): AgePoint[] {
  const out: AgePoint[] = [];
  const sum = (p: number, q: number) => reduce22(p + q);
  RING.forEach((key, i) => {
    const start = m.nodes[key].value;
    const end = m.nodes[RING[(i + 1) % RING.length]!].value;
    const half = sum(start, end);
    const q1 = sum(start, half);
    const q3 = sum(half, end);
    const values = [start, sum(start, q1), q1, sum(q1, half), half, sum(half, q3), q3, sum(q3, end)];
    values.forEach((value, j) => out.push({ from: i * 10 + RING_YEARS[j]!, value }));
  });
  return out;
}

/** Full years on a given local date. */
export function ageOn(b: BirthDate, today: BirthDate): number {
  const had = today.month > b.month || (today.month === b.month && today.day >= b.day);
  return today.year - b.year - (had ? 0 : 1);
}

/** Index into ageRing: the last point already reached. The ring restarts at 80. */
export function ringIndex(age: number): number {
  const a = ((age % 80) + 80) % 80;
  const within = a % 10;
  let j = 0;
  RING_YEARS.forEach((y, k) => { if (within >= y) j = k; });
  return Math.floor(a / 10) * RING_YEARS.length + j;
}
