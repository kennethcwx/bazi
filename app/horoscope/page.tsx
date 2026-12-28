'use client';

/**
 * 星盘 — the Western natal chart for the same birth the 八字 page remembers.
 *
 * The form is the 八字 one minus gender and true-solar time, which the
 * chart does not use. A remembered birth casts on load, so the second
 * visit is one tap fewer.
 *
 * The rising sign leads: who you are, the day and the month are all read from
 * it. The same reading can be taken from the Sun, the Moon or any other sign;
 * wheel, planets and aspects are the detail, folded underneath.
 */

import { useEffect, useState, type FormEvent } from 'react';
import Nav from '../Nav';
import Wheel from './Wheel';
import { Sheet } from '../Sheet';
import { PlacePicker } from '../PlacePicker';
import { LangSwitch, savedLocale, useLocale } from '../useLocale';
import { useAbort } from '../useAbort';
import { DEFAULT_PLACE, PLACES } from '../../src/places';
import { activeSlot, loadPartnerAt, loadSelf, saveSelf, setActiveSlot, SLOTS, type SavedBirth, type Slot } from '../../src/storage';
import { SIGNS } from '../../src/astro/signs';
import { UI } from '../../src/i18n/ui';
import { t } from '../../src/i18n/text';

const S = {
  title: t('星盘', 'Horoscope'),
  readFrom: t('以哪个星座来看', 'Read from'),
  leadRising: t('上升', 'Rising'), leadSun: t('太阳', 'Sun'), leadMoon: t('月亮', 'Moon'),
  main: t('主要', 'Main'),
  close: t('关闭', 'Close'),
  otherSign: t('看其他星座…', 'Another sign…'),
  otherNote: t('这是给上升此星座的人看的，不是你的。', 'This is for people with this sign rising, not for you.'),
  sunNote: t('太阳星座：你想成为的样子，也是一般星座专栏的看法。', 'Your Sun sign: who you are growing into, and what most horoscope columns use.'),
  moonNote: t('月亮星座：你的情绪和需要。', 'Your Moon sign: feelings, and what settles you.'),
  watch: t('留意', 'Watch for'),
  month: t('这段时间', 'This month'),
  monthNote: t('行星现在走过的宫位，从这个星座数起。', 'Where the planets are now, counted from this sign.'),
  until: t('至', 'until '),
  needTime: t('没有出生时间就算不出上升星座，先用太阳星座来看。', 'Without a birth time there is no rising sign, so this reads from your Sun sign.'),
  addTime: t('填写出生时间', 'Add birth time'),
  birthPlanets: t('对本命行星的影响', 'What it touches in your birth chart'),
  risingLegend: t('每日一词：从所选星座数起，月亮当天落在哪一宫。颜色是当天的松紧。', 'The word is the house the Moon is in, counted from the sign you chose. Its colour is how easy or tense the day is.'),
  risingLegendPair: t('词是你的主题；', 'The word is your theme. '),
  tagline: t('回归黄道、整宫制。行星、宫位与相位都可核对。',
    'Tropical zodiac, whole-sign houses. Every placement and aspect is shown, not summarised away.'),
  cast: t('排星盘', 'Cast the chart'),
  casting: t('计算中…', 'Casting…'),
  placements: t('星盘图', 'Chart wheel'),
  angles: t('上升与天顶', 'Angles'),
  asc: t('上升', 'Ascendant'),
  mc: t('天顶', 'Midheaven'),
  house: t('宫', 'H'),
  retro: t('逆', 'R'),
  reading: t('太阳、月亮与行星', 'Sun, Moon and planets'),
  daily: t('运势', 'Outlook'),
  dailySource: t('依据', 'From'),
  aspects: t('主要相位', 'Major aspects'),
  noTime: t('未填出生时间：以正午计算。上升与宫位无法判定，月亮可能偏差半个星座。',
    'No birth time: cast for noon. The Ascendant and houses cannot be found, and the Moon may be off by half a sign.'),
  noAspects: t('没有主要相位在容许度内。', 'No major aspects within orb.'),
  synastry: t('合盘', 'Synastry'),
  compare: t('对照伴侣的星盘', "Compare with your partner's chart"),
  comparing: t('对照中…', 'Comparing…'),
  noPartner: t('这一格还没有记住生辰：在「八字」页的「合婚」里填好对方的生辰，这里就能合盘。',
    "Nothing remembered in this slot yet: add their birth under 合婚 on the BaZi page and the comparison appears here."),
  overallOf: t('契合度', 'Match'),
  overlays: t('宫位落点', 'House overlays'),
  allAspects: t('全部跨盘相位', 'All cross-aspects'),
  noOverlays: t('有一方未填出生时间，无法判断宫位落点。', 'One birth time is unknown, so house overlays cannot be placed.'),
  partnerDefault: t('伴侣', 'Partner'),
};

interface Placed { key: string; name: string; glyph: string; lon: number; sign: string; signGlyph: string; degree: number; retrograde: boolean; house: number | null }
/** Which sign the page reads from; a number is any of the twelve. */
type As = 'rising' | 'sun' | 'moon' | number;
interface SignOf { index: number; sign: string; signGlyph: string }
interface RisingDay { house: number; word: string; text: string; source: string; touch: { text: string; source: string } | null }
interface Result {
  timeKnown: boolean;
  bigThree: { rising: SignOf | null; sun: SignOf; moon: SignOf };
  lead: SignOf & {
    kind: 'rising' | 'sun' | 'moon' | 'other';
    way: string; impression: string | null; watch: string | null; ruler: string | null;
    season: { key: string; name: string; glyph: string; sign: string; house: number; text: string; until: number | null }[];
  };
  planets: Placed[];
  ascendant: { lon: number; sign: string; signGlyph: string; degree: number } | null;
  midheaven: { lon: number; sign: string; signGlyph: string; degree: number } | null;
  aspects: { a: string; b: string; kind: string; orb: number }[];
  reading: { sun: string; moon: string; ascendant: string | null; placements: string[]; aspects: string[] };
  daily: Day;
  calendar: (Day & { date: string })[];
}
type Word = 'flow' | 'strain' | 'fuse' | 'quiet';
interface Solo {
  moon: string; moonGlyph: string; word: Word; wordText: string;
  /** The day read from the chosen sign (the partner's from their rising). */
  rising: RisingDay;
  lenses: { lens: string; name: string; stars: number; source: string | null; text: string }[];
}
/** With a partner remembered, each day also carries their reading and the one between. */
interface Day extends Solo {
  theirs?: Solo;
  between?: { mode: 'close' | 'stirred' | 'friction' | 'quiet'; text: string; sources: string[] };
}
interface Syn {
  overall: number;
  factors: { factor: string; name: string; score: number; source: string | null; text: string }[];
  overlays: { of: 'a' | 'b'; text: string }[];
  aspects: { text: string; orb: number }[];
}

const SPAN = 30;
const isoOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Today and the next 29 days, each at local noon, in the reader's own clock. */
function calendarDays() {
  const out = [];
  for (let i = 0; i < SPAN; i++) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
    out.push({ date: isoOf(d), at: d.getTime() });
  }
  return out;
}
function weekday(isoDate: string, L: 'zh' | 'en'): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  const zh = ['日', '一', '二', '三', '四', '五', '六'];
  const en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (L === 'zh' ? zh : en)[d.getUTCDay()] ?? '';
}
const WORD_CLASS = { flow: 'm-close', strain: 'm-friction', fuse: 'm-stirred', quiet: 'f-steady' } as const;
const MODE_CLASS = { close: 'm-close', stirred: 'm-stirred', friction: 'm-friction', quiet: 'f-steady' } as const;
const MODE_WORD = { close: UI.modeClose, stirred: UI.modeStirred, friction: UI.modeFriction, quiet: UI.modeQuiet } as const;
const asBirth = (b: SavedBirth) => ({ date: b.date, time: b.time, timeKnown: b.timeKnown, placeIndex: b.placeIndex });

function leadTitle(lead: Result['lead'], L: 'zh' | 'en'): string {
  const name = lead.kind === 'sun' ? S.leadSun : lead.kind === 'moon' ? S.leadMoon : S.leadRising;
  return L === 'zh' ? `${name.zh}${lead.sign}` : lead.kind === 'sun' || lead.kind === 'moon' ? `${lead.sign} ${name.en}` : `${lead.sign} rising`;
}

const dayLabel = (iso: string, L: 'zh' | 'en') => {
  const [, m, d] = iso.split('-').map(Number);
  return L === 'zh' ? `${m}月${d}日 周${weekday(iso, L)}` : `${weekday(iso, L)} ${d} ${MONTHS[m! - 1]}`;
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The day's theme from the chosen sign, above everything else about the day. */
function RisingLead({ day, L }: { day: RisingDay; L: 'zh' | 'en' }) {
  return (
    <>
      <p className="verdict">{day.text}</p>
      <p className="lens-src">{S.dailySource[L]}{L === 'zh' ? '：' : ': '}{day.source}</p>
      {day.touch && (
        <>
          <p className="lens-text">{day.touch.text}</p>
          <p className="lens-src">{S.dailySource[L]}{L === 'zh' ? '：' : ': '}{day.touch.source}</p>
        </>
      )}
    </>
  );
}

function Lenses({ lenses, L }: { lenses: Solo['lenses']; L: 'zh' | 'en' }) {
  return (
    <details className="why">
      <summary>{S.birthPlanets[L]}</summary>
      {lenses.map((l) => (
        <div className="lens" key={l.lens}>
          <div className="lens-head">
            <span className="lens-name">{l.name}</span>
            <span className="lens-stars" aria-label={`${l.stars}/5`}>{'★'.repeat(l.stars)}<span className="lens-stars-off">{'★'.repeat(5 - l.stars)}</span></span>
          </div>
          <p className="lens-text">{l.text}</p>
          {l.source && <p className="lens-src">{S.dailySource[L]}{L === 'zh' ? '：' : ': '}{l.source}</p>}
        </div>
      ))}
    </details>
  );
}

/** Everything about one day: on the page for today, in a sheet for the rest. */
function DayBody({ sel, L }: { sel: Day; L: 'zh' | 'en' }) {
  return (
    <>
                  {/* With a partner, each theme sits under its own heading below. */}
                  {!sel.between && <RisingLead day={sel.rising} L={L} />}
                  {sel.between && sel.theirs ? (
                    <div className="tracks">
                      {([[UI.trackYours[L], sel], [UI.trackTheirs[L], sel.theirs]] as const).map(([label, side]) => (
                        <div className="track" key={label}>
                          <div className="track-head">{label}<span className={`chip ${WORD_CLASS[side.word]}`}>{side.wordText}</span></div>
                          <RisingLead day={side.rising} L={L} />
                          <Lenses lenses={side.lenses} L={L} />
                        </div>
                      ))}
                      <div className="track">
                        <div className="track-head">{UI.trackBetween[L]}<span className={`chip ${MODE_CLASS[sel.between.mode]}`}>{MODE_WORD[sel.between.mode][L]}</span></div>
                        <p className="lens-text" style={{ marginTop: 0 }}>{sel.between.text}</p>
                        {sel.between.sources.length > 0 && <p className="lens-src">{S.dailySource[L]}{L === 'zh' ? '：' : ': '}{sel.between.sources.join('；')}</p>}
                      </div>
                    </div>
                  ) : (
                    <Lenses lenses={sel.lenses} L={L} />
                  )}
    </>
  );
}

export default function Horoscope() {
  const [L, setLocale] = useLocale();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [timeKnown, setTimeKnown] = useState(true);
  const [place, setPlace] = useState(DEFAULT_PLACE);
  const [result, setResult] = useState<Result | null>(null);
  const [as, setAs] = useState<As>('rising');
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // A remembered birth shows as one line, not the form it already filled.
  const [remembered, setRemembered] = useState(false);
  const [editing, setEditing] = useState(false);
  /** The two partners 合婚 remembers; the active one is what the comparison is against. */
  const [slot, setSlot] = useState<Slot>(0);
  const [partners, setPartners] = useState<(SavedBirth | null)[]>([null, null]);
  const partner = partners[slot] ?? null;
  const [syn, setSyn] = useState<Syn | null>(null);
  const [synBusy, setSynBusy] = useState(false);
  const nextCast = useAbort();
  const nextSyn = useAbort();

  async function cast(p: { date: string; time: string; timeKnown: boolean; placeIndex: number }, locale = L, with_ = partner, from: As = as) {
    const signal = nextCast();
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/natal', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...p, as: from, locale, now: Date.now(), days: calendarDays(),
          ...(with_ ? { partner: asBirth(with_) } : {}),
        }),
        signal,
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error ?? UI.errCast[locale]); setResult(null); }
      else setResult(json as Result);
      setSyn(null);
    } catch { if (!signal.aborted) setError(UI.errConnect[locale]); }
    finally { if (!signal.aborted) setBusy(false); }
  }

  /** The birth in the form, in the shape the API takes. */
  const formBirth = () => ({ date, time, timeKnown, placeIndex: place });

  async function compare(locale = L, p = partner) {
    if (!p) return;
    const signal = nextSyn();
    setSynBusy(true);
    try {
      const res = await fetch('/api/synastry', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          a: formBirth(),
          b: asBirth(p),
          locale,
        }),
        signal,
      });
      const json = await res.json();
      if (!res.ok) setError(json.error ?? UI.errCast[locale]);
      else setSyn(json as Syn);
    } catch { if (!signal.aborted) setError(UI.errConnect[locale]); }
    finally { if (!signal.aborted) setSynBusy(false); }
  }

  useEffect(() => {
    const all = SLOTS.map((i) => loadPartnerAt(i)); const active = activeSlot();
    setPartners(all);
    setSlot(active);
    const mine = loadSelf();
    if (!mine) return;
    setRemembered(true);
    setDate(mine.date); setTime(mine.time || '12:00'); setTimeKnown(mine.timeKnown); setPlace(mine.placeIndex);
    void cast({ date: mine.date, time: mine.time, timeKnown: mine.timeKnown, placeIndex: mine.placeIndex }, savedLocale(), all[active] ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    const mine = loadSelf();
    saveSelf({
      date, time: timeKnown ? time : '', ...(mine?.gender ? { gender: mine.gender } : {}), placeIndex: place, timeKnown,
      useTrueSolarTime: mine?.useTrueSolarTime ?? true,
    });
    setRemembered(true); setEditing(false);
    void cast({ date, time, timeKnown, placeIndex: place });
  }

  /** Pick a partner: a remembered one compares at once, and 合婚 follows the choice. */
  function switchSlot(next: Slot) {
    if (next === slot) return;
    setSlot(next);
    setActiveSlot(next);
    setSyn(null);
    setOpenDay(null);
    const p = partners[next] ?? null;
    // The calendar's partner layer follows the slot too, so recast with them.
    if (result) void cast(formBirth(), L, p).then(() => { if (p) void compare(L, p); });
  }

  /** Read the page from another sign. The birth is the same; only the count moves. */
  function readFrom(next: As) {
    if (next === as) return;
    setAs(next);
    void cast(formBirth(), L, partner, next).then(() => { if (syn) void compare(); });
  }

  function changeLocale(next: typeof L) {
    setLocale(next);
    if (result) void cast({ date, time, timeKnown, placeIndex: place }, next).then(() => { if (syn) void compare(next); });
  }

  const angle = (a: NonNullable<Result['ascendant']>) => `${a.signGlyph} ${a.sign} ${a.degree.toFixed(1)}°`;

  return (
    <main className="wrap">
      <div className="head">
        <div>
          <h1>{S.title[L]}</h1>
        </div>
        <LangSwitch locale={L} onChange={changeLocale} />
      </div>
      <Nav locale={L} />

      {remembered && !editing ? (
        <p className="remembered">
          {date} · {timeKnown ? time : UI.timeUnknown[L]} · {PLACES[place]?.[L]}
          <button type="button" className="linkish" onClick={() => setEditing(true)}>{UI.change[L]}</button>
        </p>
      ) : (
      <form onSubmit={submit}>
        <div>
          <label htmlFor="date">{UI.birthDate[L]}</label>
          <input id="date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label htmlFor="time">{UI.birthTime[L]}</label>
          <input id="time" type="time" disabled={!timeKnown} required={timeKnown} value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <PlacePicker id="place" value={place} onChange={setPlace} locale={L} />
        <div className="checks">
          <span className="checkline">
            <input id="tk" type="checkbox" checked={timeKnown} onChange={(e) => setTimeKnown(e.target.checked)} />
            <label htmlFor="tk">{UI.knowTime[L]}</label>
          </span>
        </div>
        <div className="field-wide">
          <button type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? S.casting[L] : S.cast[L]}</button>
        </div>
      </form>
      )}

      {/* The remembered-birth path replaces the form, and with it the submit
          button that was the only sign a cast was running — so an auto-cast
          left the page empty until the answer landed. */}
      {busy && !result && <p className="note" role="status">{S.casting[L]}</p>}

      {error && <p className="err" role="alert">{error}</p>}

      {result && (
        <>
          <section className="rise">
            <p className="tarot-ask-label" id="read-from">{S.readFrom[L]}</p>
            <div className="lead-tabs" role="group" aria-labelledby="read-from">
              {([['rising', S.leadRising, result.bigThree.rising], ['sun', S.leadSun, result.bigThree.sun], ['moon', S.leadMoon, result.bigThree.moon]] as const)
                .map(([key, name, sg]) => sg && (
                  <button key={key} type="button" aria-pressed={result.lead.kind === key} onClick={() => readFrom(key)}>
                    <span className="lead-k">{name[L]}{key === 'rising' && ` · ${S.main[L]}`}</span>
                    <span><span aria-hidden="true">{sg.signGlyph} </span>{sg.sign}</span>
                  </button>
                ))}
            </div>
            <select aria-label={S.otherSign[L]} value={result.lead.kind === 'other' ? result.lead.index : ''}
              onChange={(e) => readFrom(e.target.value === '' ? 'rising' : Number(e.target.value))}>
              <option value="">{S.otherSign[L]}</option>
              {SIGNS.map((x, i) => <option key={i} value={i}>{x[L]}</option>)}
            </select>
            <div className="card" aria-live="polite">
              <div className="rise-hero">
                <span className="rise-glyph" aria-hidden="true">{result.lead.signGlyph}</span>
                <h2>{leadTitle(result.lead, L)}</h2>
              </div>
              <p className="rise-lead">{result.lead.way}</p>
              {result.lead.impression && <p>{result.lead.impression}</p>}
              {result.lead.watch && <p><b>{S.watch[L]}{L === 'zh' ? '：' : ': '}</b>{result.lead.watch}</p>}
              {result.lead.ruler && <p className="lens-src">{result.lead.ruler}</p>}
              {result.lead.kind === 'other' && <p className="note">{S.otherNote[L]}</p>}
              {result.lead.kind === 'moon' && <p className="note">{S.moonNote[L]}</p>}
              {result.lead.kind === 'sun' && <p className="note">{(result.timeKnown ? S.sunNote : S.needTime)[L]}</p>}
              {!result.timeKnown && remembered && !editing && (
                <button type="button" className="linkish" onClick={() => { setTimeKnown(true); setEditing(true); }}>{S.addTime[L]}</button>
              )}
            </div>
          </section>

          <details className="acc" open>
            <summary><h2>{S.daily[L]}</h2></summary>
            <div className="card day-detail">
              <div className="day-detail-head">{UI.today[L]} · {dayLabel(result.calendar[0]!.date, L)}</div>
              <DayBody sel={result.calendar[0]!} L={L} />
            </div>
            <div className="days">
              {result.calendar.map((d, i) => (
                <button key={d.date} type="button"
                  className={`day${openDay === d.date ? ' open' : ''}${i === 0 ? ' today' : ''}`}
                  aria-haspopup="dialog"
                  aria-current={i === 0 ? 'date' : undefined}
                  onClick={() => setOpenDay(d.date)}>
                  <span className="day-date">{i === 0 ? UI.today[L] : L === 'zh' ? d.date.slice(5).replace('-', '/') : `${d.date.slice(8)}/${d.date.slice(5, 7)}`}</span>
                  <span className="day-wd">{weekday(d.date, L)}</span>
                  <span className="day-gz" aria-hidden="true">{d.moonGlyph}</span>
                  <span className={`day-word${d.between ? '' : ` ${WORD_CLASS[d.word]}`}`}>{d.rising.word}</span>
                  {d.between && d.theirs ? (
                    <span className="dot-row">
                      <span className={`d-dot ${WORD_CLASS[d.word]}`} />
                      <span className={`d-dot ${WORD_CLASS[d.theirs.word]}`} />
                      <span className={`d-dot ${MODE_CLASS[d.between.mode]}`} />
                      <span className="sr-only">{UI.trackYours[L]}: {d.wordText}, {UI.trackTheirs[L]}: {d.theirs.wordText}, {UI.trackBetween[L]}: {MODE_WORD[d.between.mode][L]}</span>
                    </span>
                  ) : <span className="sr-only">{d.wordText}</span>}
                </button>
              ))}
            </div>
            <p className="note legend-note">{result.calendar[0]?.between
              ? `${S.risingLegendPair[L]}${UI.dotOrder[L]}`
              : S.risingLegend[L]}</p>
          </details>

            <section>
              <h2>{S.month[L]}</h2>
              <div className="card">
                <p className="note" style={{ marginTop: 0 }}>{S.monthNote[L]}</p>
                {result.lead.season.map((m) => (
                  <div className="lens" key={m.key}>
                    <div className="lens-head">
                      <span className="lens-name"><span aria-hidden="true">{m.glyph} </span>{m.name} · {L === 'zh' ? `第${m.house}宫` : `house ${m.house}`}</span>
                      {m.until !== null && <span className="lens-src">{S.until[L]}{new Date(m.until).toLocaleDateString(L === 'zh' ? 'zh-CN' : 'en-SG', { day: 'numeric', month: 'short' })}</span>}
                    </div>
                    <p className="lens-text">{m.text}</p>
                  </div>
                ))}
              </div>
            </section>

          {/* Open only when there is someone to compare with; an empty-state box
              should not be the first thing under the form. */}
          <details className="acc" open={partners.some(Boolean)}>
            <summary><h2>{S.synastry[L]}</h2></summary>
            <div className="tabs" role="group" aria-label={UI.partnerSlot[L]}>
              {SLOTS.map((i) => (
                <button key={i} type="button" aria-pressed={slot === i} onClick={() => switchSlot(i)}>
                  {UI.partnerSlot[L]} {i + 1} · {partners[i]?.label || (partners[i] ? partners[i]!.date : UI.partnerEmptySlot[L])}
                </button>
              ))}
            </div>
            <div className="card">
              {!partner ? (
                <p className="note" style={{ marginTop: 0 }}>{S.noPartner[L]}</p>
              ) : !syn ? (
                <button type="button" className="q-btn" style={{ width: '100%' }} disabled={synBusy} onClick={() => compare()}>
                  {synBusy ? S.comparing[L] : `${S.compare[L]} · ${partner.label || S.partnerDefault[L]}`}
                </button>
              ) : (
                <>
                  <div className="syn-overall">
                    <span className="syn-score">{syn.overall}</span>
                    <span className="syn-of">/100 · {S.overallOf[L]} · {partner.label || S.partnerDefault[L]}</span>
                  </div>
                  {syn.factors.map((f) => (
                    <div className="lens" key={f.factor}>
                      <div className="lens-head">
                        <span className="lens-name">{f.name}</span>
                        <span className="syn-num">{f.score}</span>
                      </div>
                      <div className="syn-bar" aria-hidden="true"><i style={{ width: `${f.score}%` }} /></div>
                      <p className="lens-text">{f.text}</p>
                      {f.source && <p className="lens-src">{S.dailySource[L]}{L === 'zh' ? '：' : ': '}{f.source}</p>}
                    </div>
                  ))}
                  <div className="lens">
                    <span className="lens-name">{S.overlays[L]}</span>
                    {syn.overlays.length === 0
                      ? <p className="lens-src">{S.noOverlays[L]}</p>
                      : <ul className="reasoning">{syn.overlays.map((o, i) => <li key={i}>{o.text}</li>)}</ul>}
                  </div>
                  <details className="why">
                    <summary>{S.allAspects[L]} ({syn.aspects.length})</summary>
                    <ul className="reasoning">{syn.aspects.map((x, i) => <li key={i}>{x.text} ({x.orb}°)</li>)}</ul>
                  </details>
                </>
              )}
            </div>
          </details>

          <details className="acc">
            <summary><h2>{S.placements[L]}</h2></summary>
            <div className="card">
              {!result.timeKnown && <p className="note" style={{ marginTop: 0 }}>{S.noTime[L]}</p>}
              <Wheel
                planets={result.planets}
                ascendant={result.ascendant?.lon ?? null}
                midheaven={result.midheaven?.lon ?? null}
                aspects={result.aspects}
              />
              <table className="planets">
                <tbody>
                  {result.planets.map((p) => (
                    <tr key={p.key}>
                      <td className="pl-glyph" aria-hidden="true">{p.glyph}</td>
                      <td>{p.name}{p.retrograde && <span className="pl-retro"> {S.retro[L]}</span>}</td>
                      <td><span aria-hidden="true">{p.signGlyph} </span>{p.sign} {p.degree.toFixed(1)}°</td>
                      <td className="pl-house">{p.house !== null && `${S.house[L]}${p.house}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {result.ascendant && result.midheaven && (
                <div className="glance" style={{ marginTop: 12 }}>
                  <div className="glance-row"><span className="glance-k">{S.asc[L]}</span><span className="glance-v">{angle(result.ascendant)}</span></div>
                  <div className="glance-row"><span className="glance-k">{S.mc[L]}</span><span className="glance-v">{angle(result.midheaven)}</span></div>
                </div>
              )}
            </div>
          </details>

          <details className="acc">
            <summary><h2>{S.reading[L]}</h2></summary>
            <div className="card">
              <p className="verdict">{result.reading.sun}</p>
              <p>{result.reading.moon}</p>
              <ul className="reasoning">
                {result.reading.placements.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          </details>

          <details className="acc">
            <summary><h2>{S.aspects[L]}</h2></summary>
            <div className="card">
              {result.reading.aspects.length === 0
                ? <p className="note" style={{ marginTop: 0 }}>{S.noAspects[L]}</p>
                : <ul className="reasoning" style={{ marginTop: 0 }}>{result.reading.aspects.map((r, i) => <li key={i}>{r}</li>)}</ul>}
            </div>
          </details>
        </>
      )}
      <Sheet<Day & { date: string }> item={result?.calendar.find((d) => d.date === openDay) ?? null}
        onClose={() => setOpenDay(null)} closeLabel={S.close[L]} title={(d) => dayLabel(d.date, L)}>
        {(d) => <DayBody sel={d} L={L} />}
      </Sheet>
    </main>
  );
}
