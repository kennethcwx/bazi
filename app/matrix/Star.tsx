'use client';

/**
 * The matrix drawn as two squares laid over each other. Every number is a
 * button that opens its meaning. The outer ring carries the ages as dots;
 * labelling 64 of them on a phone would be unreadable, so only the current
 * one is marked and the full list lives in its own sheet.
 */

import type { KeyboardEvent } from 'react';
import { arcanum } from '../../src/matrix/arcana';
import { RING_YEARS, type Matrix, type NodeKey } from '../../src/matrix/chart';
import { nodeLabel } from '../../src/matrix/read';
import type { Locale } from '../../src/i18n/text';

const C = 180;
const R = 148;
const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: +(C + r * Math.cos(a)).toFixed(2), y: +(C + r * Math.sin(a)).toFixed(2) };
};

/** Corner angle, and the points on its way in to the centre. */
const ARMS: readonly { deg: number; corner: NodeKey; mid: NodeKey; inner: NodeKey; heart?: NodeKey; personal: boolean }[] = [
  { deg: 180, corner: 'day', mid: 'dayMid', inner: 'dayIn', heart: 'dayHeart', personal: true },
  { deg: 225, corner: 'fatherTop', mid: 'fatherTopMid', inner: 'fatherTopIn', personal: false },
  { deg: 270, corner: 'month', mid: 'monthMid', inner: 'monthIn', heart: 'monthHeart', personal: true },
  { deg: 315, corner: 'motherTop', mid: 'motherTopMid', inner: 'motherTopIn', personal: false },
  { deg: 0, corner: 'year', mid: 'yearMid', inner: 'yearIn', personal: true },
  { deg: 45, corner: 'fatherLow', mid: 'fatherLowMid', inner: 'fatherLowIn', personal: false },
  { deg: 90, corner: 'root', mid: 'rootMid', inner: 'rootIn', personal: true },
  { deg: 135, corner: 'motherLow', mid: 'motherLowMid', inner: 'motherLowIn', personal: false },
];
const RADII = { mid: R - 34, inner: R - 58, heart: R - 86 };
const line = (degs: number[]) => degs.map((d) => { const p = at(d, R); return `${p.x},${p.y}`; }).join(' ');

/** Dot k of the ring: ages run clockwise from the day point on the left. */
function ringDot(k: number) {
  const n = RING_YEARS.length;
  const from = at(180 + Math.floor(k / n) * 45, R);
  const to = at(180 + (Math.floor(k / n) + 1) * 45, R);
  // Spread between the edges of the corner circles, not their centres, so the
  // first and last years of a decade are not hidden behind them.
  const j = k % n;
  const f = j === 0 ? 0 : 0.26 + ((j - 1) / (n - 2)) * 0.48;
  return { x: +(from.x + (to.x - from.x) * f).toFixed(2), y: +(from.y + (to.y - from.y) * f).toFixed(2) };
}

export default function Star({ matrix, now, locale, onPick, label }: {
  matrix: Matrix;
  /** Index on the age ring, or null when ages do not apply. */
  now: number | null;
  locale: Locale;
  onPick: (key: NodeKey) => void;
  label: string;
}) {
  const node = (key: NodeKey, p: { x: number; y: number }, r: number, cls: string) => {
    const v = matrix.nodes[key].value;
    const open = () => onPick(key);
    return (
      <g key={key} className={`mx-node ${cls}`} role="button" tabIndex={0}
        aria-label={`${nodeLabel(key)[locale]}: ${v} ${arcanum(v).name[locale]}`}
        onClick={open}
        onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>
        <circle cx={p.x} cy={p.y} r={r} />
        <text x={p.x} y={p.y} dy="0.35em">{v}</text>
      </g>
    );
  };
  const yearIn = at(0, RADII.inner);
  const rootIn = at(90, RADII.inner);
  const channel = { x: (yearIn.x + rootIn.x) / 2, y: (yearIn.y + rootIn.y) / 2 };
  const half = (p: { x: number; y: number }) => ({ x: (p.x + channel.x) / 2, y: (p.y + channel.y) / 2 });
  const money = half(yearIn);
  const love = half(rootIn);
  const here = now === null ? null : ringDot(now);

  return (
    <svg className="mx-star" viewBox="0 0 360 360" role="group" aria-label={label}>
      <g className="mx-lines" aria-hidden="true">
        <polygon points={line([180, 225, 270, 315, 0, 45, 90, 135])} />
        <polygon points={line([180, 270, 0, 90])} />
        <polygon points={line([225, 315, 45, 135])} />
        {[0, 45, 90, 135].map((d) => {
          const p = at(d, R); const q = at(d + 180, R);
          return <line key={d} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
        })}
        <line className="mx-channel" x1={yearIn.x} y1={yearIn.y} x2={rootIn.x} y2={rootIn.y} />
      </g>
      {now !== null && (
        <g className="mx-ring" aria-hidden="true">
          {Array.from({ length: 64 }, (_, k) => {
            if (k % RING_YEARS.length === 0) return null;
            const p = ringDot(k);
            return <circle key={k} cx={p.x} cy={p.y} r={1.8} />;
          })}
        </g>
      )}
      {ARMS.map((a) => (
        <g key={a.corner}>
          {a.heart && node(a.heart, at(a.deg, RADII.heart), 12, 'is-small')}
          {node(a.inner, at(a.deg, RADII.inner), 12, 'is-small')}
          {node(a.mid, at(a.deg, RADII.mid), 13, 'is-small')}
          {node(a.corner, at(a.deg, R), a.personal ? 23 : 20, a.personal ? 'is-main' : 'is-family')}
        </g>
      ))}
      {node('centre', { x: C, y: C }, 30, 'is-centre')}
      {node('channel', channel, 11, 'is-small')}
      {node('money', money, 11, 'is-money')}
      {node('love', love, 11, 'is-love')}
      <text className="mx-mark is-money" x={money.x - 15} y={money.y - 9} aria-hidden="true">$</text>
      <path className="mx-mark is-love" aria-hidden="true"
        transform={`translate(${love.x - 19} ${love.y - 17}) scale(0.5)`}
        d="M10 18 C2 12 0 8 0 5 A5 5 0 0 1 10 4 A5 5 0 0 1 20 5 C20 8 18 12 10 18Z" />
      {here && <circle className="mx-here" cx={here.x} cy={here.y} r={5.5} aria-hidden="true" />}
    </svg>
  );
}
