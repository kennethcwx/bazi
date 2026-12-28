'use client';

/**
 * 星盘 — the Western natal chart for the same birth the 八字 page remembers.
 *
 * The form is the 八字 one minus gender and true-solar time, which the
 * chart does not use. A remembered birth casts on load, so the second
 * visit is one tap fewer.
 *
 * The rising sign leads: who you are, the day and the month are all read from
 * it. Sun, Moon, wheel and aspects are the detail, folded underneath.
 */

import { useEffect, useState, type FormEvent } from 'react';
import Nav from '../Nav';
import Wheel from './Wheel';
import { PlacePicker } from '../PlacePicker';
import { LangSwitch, savedLocale, useLocale } from '../useLocale';
import { useAbort } from '../useAbort';
import { DEFAULT_PLACE, PLACES } from '../../src/places';
import { activeSlot, loadPartnerAt, loadSelf, saveSelf, setActiveSlot, SLOTS, type SavedBirth, type Slot } from '../../src/storage';
import { UI } from '../../src/i18n/ui';
import { t } from '../../src/i18n/text';

const S = {
  title: t('星盘', 'Horoscope'),
  rising: t('上升星座', 'Rising sign'),
  risingOf: t('上升', ' rising'),
  watch: t('留意', 'Watch for'),
  month: t('这段时间', 'This month'),
  monthNote: t('行星现在走过的宫位，从你的上升星座数起。', 'Where the planets are now, counted from your rising sign.'),
  until: t('至', 'until '),
  needTime: t('填上出生时间，就能看上升星座的解读。', 'Add your birth time to read by your rising sign.'),
  addTime: t('填写出生时间', 'Add birth time'),
  birthPlanets: t('对本命行星的影响', 'What it touches in your birth chart'),
  risingLegend: t('每日一词：月亮当天落在你上升星座起的哪一宫。颜色是当天的松紧。', 'The word is the house the Moon is in, counted from your rising sign. Its colour is how easy or tense the day is.'),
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
  legend: t('每日一字：当天最紧的行运相位的性质。', 'One word a day: the nature of that day’s tightest transit.'),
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
interface RisingDay { house: number; word: string; text: string; source: string; touch: { text: string; source: string } | null }
interface Result {
  timeKnown: boolean;
  rising: {
    sign: string; signGlyph: string; impression: string; way: string; watch: string; ruler: string;
    season: { key: string; name: string; glyph: string; sign: string; house: number; text: string; until: number | null }[];
  } | null;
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
  /** The day read from the rising sign; null without a birth time. */
  rising: RisingDay | null;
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

/** The day's theme from the rising sign, above everything else about the day. */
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
    <>
      {lenses.map((l) => (
        <div className="lens" key={l.lens}>
          <div className="lens-head">
            <span className="lens-name">{l.name}</span>
            <span className="lens-stars" aria-label={`${l.stars}/5`}>{'★'.repeat(l.stars)}<span className="lens-stars-off">{'★'.repeat(5 - l.stars)}</span></span>
          </div>
          <p className="lens-text">{l.text}</p>
          {l.source && <p className="lens-src">{S.dailySource[L]}：{l.source}</p>}
        </div>
      ))}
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

  async function cast(p: { date: string; time: string; timeKnown: boolean; placeIndex: number }, locale = L, with_ = partner) {
    const signal = nextCast();
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/natal', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...p, locale, now: Date.now(), days: calendarDays(),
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
          {result.rising ? (
            <section className="rise">
              <div className="rise-hero">
                <span className="rise-glyph" aria-hidden="true">{result.rising.signGlyph}</span>
                <div>
                  <p className="rise-k">{S.rising[L]}</p>
                  <h2>{L === 'zh' ? `${S.risingOf.zh}${result.rising.sign}` : `${result.rising.sign}${S.risingOf.en}`}</h2>
                </div>
              </div>
              <p className="rise-lead">{result.rising.way}</p>
              <p>{result.rising.impression}</p>
              <p><b>{S.watch[L]}{L === 'zh' ? '：' : ': '}</b>{result.rising.watch}</p>
              <p className="lens-src">{result.rising.ruler}</p>
            </section>
          ) : (
            <div className="card">
              <p style={{ marginTop: 0 }}>{S.needTime[L]}</p>
              {remembered && !editing && <button type="button" onClick={() => { setTimeKnown(true); setEditing(true); }}>{S.addTime[L]}</button>}
              <p className="note">{S.noTime[L]}</p>
            </div>
          )}

          <details className="acc" open>
            <summary><h2>{S.daily[L]}</h2></summary>
            <div className="days">
              {result.calendar.map((d, i) => (
                <button key={d.date} type="button"
                  className={`day${(openDay ?? result.calendar[0]!.date) === d.date ? ' open' : ''}${i === 0 ? ' today' : ''}`}
                  aria-expanded={(openDay ?? result.calendar[0]!.date) === d.date}
                  aria-current={i === 0 ? 'date' : undefined}
                  onClick={() => setOpenDay(d.date)}>
                  <span className="day-date">{i === 0 ? UI.today[L] : d.date.slice(5).replace('-', '/')}</span>
                  <span className="day-wd">{weekday(d.date, L)}</span>
                  <span className="day-gz" aria-hidden="true">{d.moonGlyph}</span>
                  {d.rising && <span className={`day-word${d.between ? '' : ` ${WORD_CLASS[d.word]}`}`}>{d.rising.word}</span>}
                  {d.between && d.theirs ? (
                    <span className="dot-row">
                      <span className={`d-dot ${WORD_CLASS[d.word]}`} />
                      <span className={`d-dot ${WORD_CLASS[d.theirs.word]}`} />
                      <span className={`d-dot ${MODE_CLASS[d.between.mode]}`} />
                      <span className="sr-only">{UI.trackYours[L]}: {d.wordText}, {UI.trackTheirs[L]}: {d.theirs.wordText}, {UI.trackBetween[L]}: {MODE_WORD[d.between.mode][L]}</span>
                    </span>
                  ) : d.rising ? <span className="sr-only">{d.wordText}</span> : (
                    <span className={`day-word ${WORD_CLASS[d.word]}`}>{d.wordText}</span>
                  )}
                </button>
              ))}
            </div>
            <p className="note legend-note">{result.calendar[0]?.between
              ? `${result.rising ? S.risingLegendPair[L] : ''}${UI.dotOrder[L]}`
              : result.rising ? S.risingLegend[L] : S.legend[L]}</p>
            {(() => {
              const sel = result.calendar.find((d) => d.date === openDay) ?? result.calendar[0]!;
              return (
                <div className="card day-detail">
                  <div className="day-detail-head">{sel.date} · {weekday(sel.date, L)}</div>
                  {/* With a partner, each theme sits under its own heading below. */}
                  {!sel.rising ? <p className="verdict">{sel.moon}</p> : !sel.between && <RisingLead day={sel.rising} L={L} />}
                  {sel.between && sel.theirs ? (
                    <div className="tracks">
                      {([[UI.trackYours[L], sel], [UI.trackTheirs[L], sel.theirs]] as const).map(([label, side]) => (
                        <div className="track" key={label}>
                          <div className="track-head">{label}<span className={`chip ${WORD_CLASS[side.word]}`}>{side.wordText}</span></div>
                          {side.rising && <RisingLead day={side.rising} L={L} />}
                          <Lenses lenses={side.lenses} L={L} />
                        </div>
                      ))}
                      <div className="track">
                        <div className="track-head">{UI.trackBetween[L]}<span className={`chip ${MODE_CLASS[sel.between.mode]}`}>{MODE_WORD[sel.between.mode][L]}</span></div>
                        <p className="lens-text" style={{ marginTop: 0 }}>{sel.between.text}</p>
                        {sel.between.sources.length > 0 && <p className="lens-src">{S.dailySource[L]}：{sel.between.sources.join('；')}</p>}
                      </div>
                    </div>
                  ) : (
                    <>
                      {sel.rising && <p className="rise-sub">{S.birthPlanets[L]}</p>}
                      <Lenses lenses={sel.lenses} L={L} />
                    </>
                  )}
                </div>
              );
            })()}
          </details>

          {result.rising && (
            <section>
              <h2>{S.month[L]}</h2>
              <div className="card">
                <p className="note" style={{ marginTop: 0 }}>{S.monthNote[L]}</p>
                {result.rising.season.map((m) => (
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
          )}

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
                      {f.source && <p className="lens-src">{S.dailySource[L]}：{f.source}</p>}
                    </div>
                  ))}
                  <div className="lens">
                    <span className="lens-name">{S.overlays[L]}</span>
                    {syn.overlays.length === 0
                      ? <p className="lens-src">{S.noOverlays[L]}</p>
                      : <ul className="reasoning">{syn.overlays.map((o, i) => <li key={i}>{o.text}</li>)}</ul>}
                  </div>
                  <details className="why">
                    <summary>{S.allAspects[L]}（{syn.aspects.length}）</summary>
                    <ul className="reasoning">{syn.aspects.map((x, i) => <li key={i}>{x.text}（{x.orb}°）</li>)}</ul>
                  </details>
                </>
              )}
            </div>
          </details>

          <details className="acc">
            <summary><h2>{S.placements[L]}</h2></summary>
            <div className="card">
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
    </main>
  );
}
