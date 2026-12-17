'use client';

/**
 * Today.
 *
 * The screen people open every day, so it answers one question fast: what is
 * today like for me? The day's element colours the hero; four life areas sit
 * under it; then the hours, what to lean on, and a one-tap check-in.
 *
 * Only what the analyzer decides is shown: every line here comes from
 * /api/today, which is src/analyzer/topics/today.ts and the day readers it
 * gathers (relationship, work, money, form).
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Nav from './Nav';
import { useLocale, LangSwitch, savedLocale } from './useLocale';
import { birthPayload, localIso } from './birth';
import { loadSelf, type SavedBirth } from '../src/storage';
import { PLACES } from '../src/places';
import { t, type Locale } from '../src/i18n/text';
import type { Element } from '../src/engine/types';

/** One life area's read: a mode (only when the day registers), and its notes. */
interface AreaRead { mode: string; modeLabel: string; band: string; notes: string[] }
type HourBand = 'good' | 'neutral' | 'avoid';
type CheckIn = 'smooth' | 'mixed' | 'rough';

interface TodayData {
  date: string;
  ganZhi: string;
  element: Element;
  elementName: string;
  tenGod: string;
  tenGodGloss: string | null;
  lunar: string;
  term: string;
  headline: string;
  relationship: AreaRead;
  work: AreaRead;
  money: AreaRead;
  form: 'steady' | 'low' | null;
  formLine: string;
  lean: { element: Element; name: string; colour: string; direction: string }[];
  hours: { index: number; branch: string; range: string; band: HourBand; notes: string[] }[];
  hoursCorrection: number;
}

const TEXT = {
  title: t('今日', 'Today'),
  dayOf: t('日', 'day'),
  love: t('感情', 'Love'),
  work: t('事业', 'Work'),
  money: t('财运', 'Money'),
  energy: t('状态', 'Energy'),
  nothing: t('今天这方面没有动静。', 'Nothing in play today.'),
  steady: t('稳', 'steady'),
  low: t('低', 'low'),
  even: t('平', 'even'),
  hours: t('时辰', 'Hours'),
  best: t('较顺', 'smoothest'),
  goEasy: t('宜缓', 'go easy'),
  clockHours: t('按钟表时间。', 'By clock time.'),
  noBest: t('今天没有特别顺的时辰', 'no standout hours today'),
  hourGood: t('顺', 'smooth'),
  hourNeutral: t('平', 'neutral'),
  hourAvoid: t('宜缓', 'go easy'),
  leanOn: t('用神', 'Lean on'),
  leanNote: t('五行对应的传统颜色与方位', 'the classical colour and direction of each element'),
  checkIn: t('今天过得怎样？', 'How did today go?'),
  checkInNote: t('记下来，日后可以对照推算。', 'Logging it lets you compare the reads against real days later.'),
  smooth: t('顺', 'Smooth'),
  mixed: t('一般', 'Mixed'),
  rough: t('不顺', 'Rough'),
  logged: t('已记下：', 'Logged: '),
  change: t('改', 'Change'),
  month: t('看整个月', 'See the month'),
  setupTitle: t('先填生辰', 'Add your birth details'),
  setupBody: t('今日的推算要对照你的命盘。填一次，之后每天打开就能看到。',
    'Today is read against your chart. Fill it in once and it shows here every day.'),
  setupCta: t('去填写', 'Set up my chart'),
  errConnect: t('连接失败，请稍后再试。', 'Could not connect. Try again shortly.'),
  loading: t('推算中…', 'Reading the day…'),
};

const CHECKIN_KEY = 'bazi_checkin';

function readCheckIns(): Record<string, CheckIn> {
  try {
    const raw = window.localStorage.getItem(CHECKIN_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
}

function writeCheckIn(date: string, v: CheckIn | null) {
  try {
    const all = readCheckIns();
    if (v) all[date] = v; else delete all[date];
    window.localStorage.setItem(CHECKIN_KEY, JSON.stringify(all));
  } catch { /* storage unavailable: the check-in is a nicety */ }
}

const toMin = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));

/** The 时辰 whose clock range holds the present minute. */
function currentHour(hours: TodayData['hours']): number {
  const d = new Date();
  const now = d.getHours() * 60 + d.getMinutes();
  for (const h of hours) {
    const [a, b] = h.range.split('–').map(toMin) as [number, number];
    if (a < b ? now >= a && now < b : now >= a || now < b) return h.index;
  }
  return 0;
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);


function dateTitle(iso: string, locale: Locale): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y!, m! - 1, d!);
  return locale === 'zh'
    ? date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })
    : date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Runs of consecutive hours in a band, as "07:05–09:05 · 11:05–15:05". */
function spans(hours: TodayData['hours'], band: HourBand): string {
  const out: string[] = [];
  let start: string | null = null;
  let end = '';
  for (const h of hours) {
    const [a, b] = h.range.split('–');
    if (h.band === band) {
      if (start === null) start = a!;
      end = b!;
    } else if (start !== null) {
      out.push(`${start}–${end}`);
      start = null;
    }
  }
  if (start !== null) out.push(`${start}–${end}`);
  return out.join(' · ');
}

/**
 * A life-area card. The first note is the summary; opening the card shows
 * the rest. The mode pill only carries colour when the day registers.
 */
function AreaCard({ name, read, empty }: { name: string; read: AreaRead; empty: string }) {
  const [first, ...rest] = read.notes;
  return (
    <details className="area">
      <summary>
        <span className="area-head">
          <span className="area-name">{name}</span>
          <span className={`pill m-${read.mode}`}>{read.modeLabel}</span>
        </span>
        <span className="area-line">{first ?? empty}</span>
      </summary>
      {rest.length > 0 && <ul className="area-more">{rest.map((n) => <li key={n}>{n}</li>)}</ul>}
    </details>
  );
}

export default function Today() {
  const [locale, setLocale] = useLocale();
  const [self, setSelf] = useState<SavedBirth | null | undefined>(undefined);
  const [data, setData] = useState<TodayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const [checkIn, setCheckIn] = useState<CheckIn | null>(null);
  // Set after mount: on the server there is no "the person's today".
  const [date, setDate] = useState<string | null>(null);

  async function load(b: SavedBirth, forLocale: Locale, day: string) {
    setError(null);
    try {
      const res = await fetch('/api/today', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...birthPayload(b), locale: forLocale, date: day }),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error ?? TEXT.errConnect[forLocale]); return; }
      setData(json as TodayData);
      // Open on the current 时辰 so the strip has a selection to read. The
      // ranges may be shifted to solar time, so find it in them, not by hour.
      setHour(currentHour((json as TodayData).hours));
    } catch {
      setError(TEXT.errConnect[forLocale]);
    }
  }

  useEffect(() => {
    const mine = loadSelf();
    const today = localIso();
    setDate(today);
    setSelf(mine);
    setCheckIn(readCheckIns()[today] ?? null);
    if (mine) void load(mine, savedLocale(), today);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function changeLocale(next: Locale) {
    setLocale(next);
    if (self && date) void load(self, next, date);
  }

  function log(v: CheckIn | null) {
    if (!date) return;
    setCheckIn(v);
    writeCheckIn(date, v);
  }

  const L = locale;
  const best = data ? spans(data.hours, 'good') : '';
  const easy = data ? spans(data.hours, 'avoid') : '';
  const picked = data && hour !== null ? data.hours[hour] : null;

  return (
    <main className="wrap today">
      <div className="head">
        <div>
          <h1>{date ? dateTitle(date, L) : TEXT.title[L]}</h1>
          <p className="sub">{data ? `${data.lunar} · ${data.term}` : '\u00a0'}</p>
        </div>
        <LangSwitch locale={L} onChange={changeLocale} />
      </div>

      {self === null && (
        <section className="card setup">
          <h2>{TEXT.setupTitle[L]}</h2>
          <p className="sub">{TEXT.setupBody[L]}</p>
          <Link href="/chart" className="btn">{TEXT.setupCta[L]}</Link>
        </section>
      )}

      {error && <div className="err" role="alert">{error}</div>}

      {self && !data && !error && <p className="note" aria-live="polite">{TEXT.loading[L]}</p>}

      {data && (
        <>
          <section className={`hero fill-${data.element}`} aria-labelledby="hero-gz">
            <div className="hero-top">
              <div id="hero-gz" className="hero-gz">{data.ganZhi}</div>
              <div className="hero-chips">
                <span className="hero-chip">{data.elementName}{L === 'zh' ? TEXT.dayOf.zh : ` ${TEXT.dayOf.en}`}</span>
                <span className="hero-chip">{data.tenGod}</span>
              </div>
            </div>
            {/* The chips already name the element and the 十神, and the Energy
                card carries the form, so the hero line says what the 十神 means. */}
            <p className="hero-line">{capitalise(data.tenGodGloss ?? data.headline)}</p>
          </section>

          <div className="areas">
            <AreaCard name={TEXT.love[L]} read={data.relationship} empty={TEXT.nothing[L]} />
            <AreaCard name={TEXT.work[L]} read={data.work} empty={TEXT.nothing[L]} />
            <AreaCard name={TEXT.money[L]} read={data.money} empty={TEXT.nothing[L]} />

            <div className="area">
              <span className="area-head">
                <span className="area-name">{TEXT.energy[L]}</span>
                <span className={`pill${data.form ? ` f-${data.form}` : ''}`}>
                  {data.form === 'steady' ? TEXT.steady[L] : data.form === 'low' ? TEXT.low[L] : TEXT.even[L]}
                </span>
              </span>
              <span className="area-line">{data.formLine}</span>
            </div>
          </div>

          <section className="card hours-card" aria-labelledby="hours-h">
            <h2 id="hours-h">{TEXT.hours[L]}</h2>
            <div className="hour-strip" role="group" aria-label={TEXT.hours[L]}>
              {data.hours.map((h) => (
                <button
                  key={h.index}
                  type="button"
                  className={`hb hb-${h.band}`}
                  aria-pressed={hour === h.index}
                  aria-label={`${h.branch} ${h.range} ${
                    h.band === 'good' ? TEXT.hourGood[L] : h.band === 'avoid' ? TEXT.hourAvoid[L] : TEXT.hourNeutral[L]}`}
                  onClick={() => setHour(h.index)}
                >
                  <span aria-hidden="true">{h.branch}</span>
                </button>
              ))}
            </div>
            <p className="hours-best">{best ? `${TEXT.best[L]} ${best}` : TEXT.noBest[L]}</p>
            {easy && <p className="hours-easy">{TEXT.goEasy[L]} {easy}</p>}
            <p className="hours-basis">
              {data.hoursCorrection !== 0 && self
                ? (L === 'zh'
                  ? `按${PLACES[self.placeIndex]!.zh}的真太阳时，比钟表${data.hoursCorrection < 0 ? '慢' : '快'} ${Math.abs(Math.round(data.hoursCorrection))} 分钟。`
                  : `By the sun in ${PLACES[self.placeIndex]!.en}: ${Math.abs(Math.round(data.hoursCorrection))} minutes ${data.hoursCorrection < 0 ? 'behind' : 'ahead of'} the clock.`)
                : TEXT.clockHours[L]}
            </p>
            {picked && (
              <div className="hour-pick" aria-live="polite">
                <div className="hour-pick-head">
                  {picked.branch}{L === 'zh' ? '时' : ''} · {picked.range}
                </div>
                <ul>{picked.notes.map((n) => <li key={n}>{n}</li>)}</ul>
              </div>
            )}
          </section>

          <section className="lean" aria-label={TEXT.leanOn[L]}>
            <span className="lean-k">{TEXT.leanOn[L]}</span>
            {data.lean.map((l) => (
              <span key={l.element} className="lean-item">
                <span className={`swatch fill-${l.element}`} aria-hidden="true" />
                {l.name} · {l.colour} · {l.direction}
              </span>
            ))}
            <span className="lean-note">{TEXT.leanNote[L]}</span>
          </section>

          <section className="card checkin" aria-labelledby="checkin-h">
            <h2 id="checkin-h">{TEXT.checkIn[L]}</h2>
            {checkIn ? (
              <p className="checkin-done">
                {TEXT.logged[L]}<strong>{TEXT[checkIn][L]}</strong>
                <button type="button" className="linkish" onClick={() => log(null)}>{TEXT.change[L]}</button>
              </p>
            ) : (
              <>
                <div className="checkin-row">
                  {(['smooth', 'mixed', 'rough'] as const).map((v) => (
                    <button key={v} type="button" className="soft" onClick={() => log(v)}>{TEXT[v][L]}</button>
                  ))}
                </div>
                <p className="note">{TEXT.checkInNote[L]}</p>
              </>
            )}
          </section>

          <Link href="/chart" className="more-link">{TEXT.month[L]} →</Link>
        </>
      )}

      <Nav locale={L} />
    </main>
  );
}
