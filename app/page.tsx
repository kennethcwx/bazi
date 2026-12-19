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
import { Sheet } from './Sheet';
import { readCheckIns, readCheckInTimes, writeCheckIn, loggedTime, type CheckIn } from './checkins';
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
  loggedAs: t('已记下，再点一次可取消。', 'Logged. Tap it again to clear.'),
  loggedAt: t('{time} 记下，再点一次可取消。', 'Logged at {time}. Tap it again to clear.'),
  close: t('关闭', 'Close'),
  quietMeans: t('今天这方面没有结构上的牵动，下面几条只是背景。', 'Nothing structural is touched today, so the lines below are background.'),
  month: t('我的日子', 'Your days'),
  setupTitle: t('先填生辰', 'Add your birth details'),
  setupBody: t('今日的推算要对照你的命盘。填一次，之后每天打开就能看到。',
    'Today is read against your chart. Fill it in once and it shows here every day.'),
  setupCta: t('去填写', 'Set up my chart'),
  genderTitle: t('还差性别', 'One detail missing'),
  genderBody: t('性别决定大运顺逆和配偶星，今日的推算需要它。补上就好。',
    'Your gender sets the direction of your luck pillars and which star is your spouse star, so today\'s read needs it.'),
  genderCta: t('去补上', 'Add it'),
  retry: t('重试', 'Try again'),
  errConnect: t('连接失败，请稍后再试。', 'Could not connect. Try again shortly.'),
  loading: t('推算中…', 'Reading the day…'),
};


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

type AreaKey = 'love' | 'work' | 'money' | 'energy';

/** What a card shows: its name, its pill, a one-line summary, all its notes. */
interface AreaView {
  key: AreaKey;
  name: string;
  pill: string;
  pillClass: string;
  quiet: boolean;
  notes: string[];
}

/**
 * A life-area card. Tapping it opens the full read in a bottom sheet rather
 * than expanding in place: expanding reflowed the whole grid (an opened card
 * took a full row and pushed its neighbours 100–180px), so the card you
 * tapped and the ones around it all moved. The grid now never changes.
 */
function AreaCard({ view, empty, onOpen }: { view: AreaView; empty: string; onOpen: () => void }) {
  return (
    <button type="button" className="area" onClick={onOpen} aria-haspopup="dialog">
      <span className="area-head">
        <span className="area-name">{view.name}</span>
        <span className={`pill ${view.pillClass}`}>{view.pill}</span>
      </span>
      <span className="area-line">{view.notes[0] ?? empty}</span>
    </button>
  );
}

/**
 * The full read for one area, as a bottom sheet. Base UI's Drawer gives the
 * swipe-down dismissal (by distance or by a fast flick), Escape, backdrop
 * tap, focus trapping and returning focus to the card.
 */
function AreaSheet({ view, locale, onClose }: { view: AreaView | null; locale: Locale; onClose: () => void }) {
  return (
    <Sheet
      item={view}
      onClose={onClose}
      closeLabel={TEXT.close[locale]}
      title={(v) => v.name}
      aside={(v) => <span className={`pill ${v.pillClass}`}>{v.pill}</span>}
      description={(v) => <>{SHEET_BASIS[v.key][locale]}{v.quiet && ` ${TEXT.quietMeans[locale]}`}</>}
    >
      {(v) => <ul className="sheet-notes">{v.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    </Sheet>
  );
}

const SHEET_BASIS: Record<AreaKey, { zh: string; en: string }> = {
  love: t('看流日与日支（夫妻宫）的关系。', 'Read from how the day meets your Spouse Palace, the day branch.'),
  work: t('看流日与月柱（事业宫，依此派）的关系。', 'Read from how the day meets your career palace, the month pillar (one school\'s choice).'),
  money: t('看财星在流日是否透出通根、比劫是否争财、财库是否被冲开。', 'Read from wealth showing in the day, peers competing for it, and whether your wealth storehouse is struck open.'),
  energy: t('看流日五行是你的用神还是忌神。', 'Read from whether the day runs on an element your chart favours.'),
};

export default function Today() {
  const [locale, setLocale] = useLocale();
  const [self, setSelf] = useState<SavedBirth | null | undefined>(undefined);
  const [data, setData] = useState<TodayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const [checkIn, setCheckIn] = useState<CheckIn | null>(null);
  const [checkInAt, setCheckInAt] = useState<string | null>(null);
  const [sheet, setSheet] = useState<AreaKey | null>(null);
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
    setCheckInAt(readCheckInTimes()[today] ?? null);
    if (mine?.gender) void load(mine, savedLocale(), today);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function changeLocale(next: Locale) {
    setLocale(next);
    if (self && date) void load(self, next, date);
  }

  function log(v: CheckIn | null) {
    if (!date) return;
    const now = new Date();
    setCheckIn(v);
    setCheckInAt(v ? now.toISOString() : null);
    writeCheckIn(date, v, now);
  }

  const L = locale;
  const best = data ? spans(data.hours, 'good') : '';
  const easy = data ? spans(data.hours, 'avoid') : '';
  const area = (key: AreaKey, name: string, r: AreaRead): AreaView => ({
    key, name, pill: r.modeLabel, pillClass: `m-${r.mode}`, quiet: r.band === 'quiet', notes: r.notes,
  });
  const views: AreaView[] = data ? [
    area('love', TEXT.love[L], data.relationship),
    area('work', TEXT.work[L], data.work),
    area('money', TEXT.money[L], data.money),
    {
      key: 'energy', name: TEXT.energy[L],
      pill: data.form === 'steady' ? TEXT.steady[L] : data.form === 'low' ? TEXT.low[L] : TEXT.even[L],
      pillClass: data.form ? `f-${data.form}` : '', quiet: data.form === null, notes: [data.formLine],
    },
  ] : [];

  return (
    <main className="wrap today">
      <div className="head">
        <div>
          <h1>{date ? dateTitle(date, L) : TEXT.title[L]}</h1>
          <p className="sub">{data ? `${data.lunar} · ${data.term}` : '\u00a0'}</p>
        </div>
        <LangSwitch locale={L} onChange={changeLocale} />
      </div>

      {(self === null || (self && !self.gender)) && (
        <section className="card setup">
          <h2>{self ? TEXT.genderTitle[L] : TEXT.setupTitle[L]}</h2>
          <p className="sub">{self ? TEXT.genderBody[L] : TEXT.setupBody[L]}</p>
          {/* ?setup=1 sends them back here once the chart is cast. */}
          <Link href="/chart?setup=1" className="btn">{self ? TEXT.genderCta[L] : TEXT.setupCta[L]}</Link>
        </section>
      )}

      {error && (
        <div className="err err-retry" role="alert">
          <span>{error}</span>
          {self && date && (
            <button type="button" className="soft" onClick={() => { setError(null); void load(self, L, date); }}>
              {TEXT.retry[L]}
            </button>
          )}
        </div>
      )}

      {/* A placeholder in the real layout's shape, so the screen fills in
          rather than appearing all at once under a line of text. */}
      {self?.gender && !data && !error && (
        <div className="skeleton" aria-busy="true" aria-label={TEXT.loading[L]}>
          <div className="sk sk-hero" />
          <div className="areas">
            <div className="sk sk-area" /><div className="sk sk-area" />
            <div className="sk sk-area" /><div className="sk sk-area" />
          </div>
          <div className="sk sk-hours" />
        </div>
      )}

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
            {views.map((v) => (
              <AreaCard key={v.key} view={v} empty={TEXT.nothing[L]} onOpen={() => setSheet(v.key)} />
            ))}
          </div>
          <AreaSheet view={views.find((v) => v.key === sheet) ?? null} locale={L} onClose={() => setSheet(null)} />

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
            {/* Every hour's notes are laid in the same grid cell and only the
                picked one is visible, so the box is always as tall as the
                longest. It used to resize on each tap and move the page below. */}
            <div className="hour-picks" aria-live="polite">
              {data.hours.map((h) => (
                <div key={h.index} className="hour-pick"
                  data-shown={hour === h.index} aria-hidden={hour !== h.index}>
                  <div className="hour-pick-head">
                    {h.branch}{L === 'zh' ? '时' : ''} · {h.range}
                  </div>
                  <ul>{h.notes.map((n) => <li key={n}>{n}</li>)}</ul>
                </div>
              ))}
            </div>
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
            {/* The same three buttons in both states; the chosen one stays
                pressed and a second tap clears it. Swapping the buttons for a
                "Logged" line changed the card's height and moved the link below. */}
            <div className="checkin-row" role="group" aria-labelledby="checkin-h">
              {(['smooth', 'mixed', 'rough'] as const).map((v) => (
                <button key={v} type="button" className="soft" aria-pressed={checkIn === v}
                  onClick={() => log(checkIn === v ? null : v)}>{TEXT[v][L]}</button>
              ))}
            </div>
            <div className="checkin-notes note">
              <span data-shown={checkIn === null} aria-hidden={checkIn !== null}>{TEXT.checkInNote[L]}</span>
              <span data-shown={checkIn !== null} aria-hidden={checkIn === null}>
                {checkInAt ? TEXT.loggedAt[L].replace('{time}', loggedTime(checkInAt, L) ?? '') : TEXT.loggedAs[L]}
              </span>
            </div>
          </section>

          <Link href="/days" className="more-link">{TEXT.month[L]} →</Link>
        </>
      )}

      <Nav locale={L} />
    </main>
  );
}
