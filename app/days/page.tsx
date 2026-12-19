'use client';

/**
 * Your days: a month of the app's reads beside how the person said each day
 * went. Two jobs. It makes the daily check-in worth doing, and it is the
 * start of an honest test of the readings: the tally puts logged outcomes
 * next to what the app said, as plain counts, with the sample size in view.
 *
 * Every read comes from /api/days (readDaySummary), the same judgements the
 * Today screen shows. Check-ins stay on the device.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Nav from '../Nav';
import { Sheet } from '../Sheet';
import { useLocale, LangSwitch, savedLocale } from '../useLocale';
import { birthPayload, localIso } from '../birth';
import { readCheckIns, readCheckInTimes, writeCheckIn, loggedTime, type CheckIn } from '../checkins';
import { loadSelf, type SavedBirth } from '../../src/storage';
import { t, type Locale } from '../../src/i18n/text';
import type { Element } from '../../src/engine/types';

interface AreaMark { mode: string; band: string; label: string }
interface Day {
  date: string;
  ganZhi: string;
  element: Element;
  elementName: string;
  form: 'steady' | 'low' | null;
  inPlay: number;
  relationship: AreaMark;
  work: AreaMark;
  money: AreaMark;
}

const TEXT = {
  title: t('我的日子', 'Your days'),
  prev: t('上个月', 'Previous month'),
  next: t('下个月', 'Next month'),
  thisMonth: t('本月', 'This month'),
  love: t('感情', 'Love'),
  work: t('事业', 'Work'),
  money: t('财运', 'Money'),
  energy: t('状态', 'Energy'),
  steady: t('稳', 'steady'),
  low: t('低', 'low'),
  even: t('平', 'in between'),
  smooth: t('顺', 'Smooth'),
  mixed: t('一般', 'Mixed'),
  rough: t('不顺', 'Rough'),
  howWent: t('这天过得怎样？', 'How did it go?'),
  loggedAt: t('{time} 记下', 'Logged at {time}'),
  notYet: t('还没到这天，到时再记。', 'This day hasn\'t happened yet.'),
  tapAgain: t('再点一次可取消。', 'Tap it again to clear.'),
  legendLogged: t('你记下的', 'You logged'),
  legendRead: t('推算', 'The read'),
  legendSteady: t('▲ 状态稳', '▲ energy steady'),
  legendLow: t('▼ 状态低', '▼ energy low'),
  legendNone: t('无标记 = 平', 'no mark = in between'),
  legendInPlay: t('• 有动静的方面（感情、事业、财运）', '• areas with something going on (love, work, money)'),
  tallyTitle: t('对照', 'Logs against reads'),
  tallyNone: t('还没有记录。在今日页记下每天过得怎样，这里就会开始对照。',
    'Nothing logged yet. Log how each day went on Today and this fills in.'),
  tallyCaveat: t('只是计数，不是结论：几周的记录说明不了什么，记得越久越有参考价值。',
    'Counts, not conclusions: a few weeks of logs say very little. The longer you log, the more this means.'),
  byEnergy: t('按状态', 'By energy'),
  byInPlay: t('按动静', 'By what was going on'),
  quietDays: t('平静的日子', 'Quiet days'),
  busyDays: t('有动静的日子', 'Days with something going on'),
  days: t('天', 'days'),
  close: t('关闭', 'Close'),
  setup: t('先在命盘页填好生辰（含性别），这里才能对照。', 'Set up your chart, gender included, and your days will show here.'),
  setupCta: t('去填写', 'Set up my chart'),
  errConnect: t('连接失败，请稍后再试。', 'Could not connect. Try again shortly.'),
  retry: t('重试', 'Try again'),
};

const WEEKDAYS = {
  zh: ['一', '二', '三', '四', '五', '六', '日'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

const monthOf = (iso: string) => iso.slice(0, 7);
function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
function monthTitle(month: string, locale: Locale): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return new Date(y, m - 1, 1).toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en-GB', { year: 'numeric', month: 'long' });
}
function dayTitle(iso: string, locale: Locale): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d).toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en-GB',
    locale === 'zh' ? { month: 'long', day: 'numeric', weekday: 'short' } : { weekday: 'short', day: 'numeric', month: 'short' });
}
/** Monday-first column of the 1st of a month (0–6). */
function leadingBlanks(month: string): number {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
}

export default function Days() {
  const [locale, setLocale] = useLocale();
  const L = locale;
  const [self, setSelf] = useState<SavedBirth | null | undefined>(undefined);
  const [today, setToday] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [cache, setCache] = useState<Record<string, Day>>({});
  const [logs, setLogs] = useState<Record<string, CheckIn>>({});
  const [times, setTimes] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchDays = useCallback(async (b: SavedBirth, req: { calendarMonth?: string; dates?: string[] }, loc: Locale) => {
    setError(null);
    try {
      const res = await fetch('/api/days', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...birthPayload(b), locale: loc, ...req }),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error ?? TEXT.errConnect[loc]); return; }
      setCache((c) => {
        const next = { ...c };
        for (const d of json.days as Day[]) next[d.date] = d;
        return next;
      });
    } catch {
      setError(TEXT.errConnect[loc]);
    }
  }, []);

  useEffect(() => {
    const mine = loadSelf();
    const now = localIso();
    const logged = readCheckIns();
    setSelf(mine);
    setToday(now);
    setMonth(monthOf(now));
    setLogs(logged);
    setTimes(readCheckInTimes());
    if (mine?.gender) {
      const loc = savedLocale();
      void fetchDays(mine, { calendarMonth: monthOf(now) }, loc);
      const elsewhere = Object.keys(logged).filter((d) => monthOf(d) !== monthOf(now));
      if (elsewhere.length) void fetchDays(mine, { dates: elsewhere.slice(-400) }, loc);
    }
  }, [fetchDays]);

  function goTo(next: string) {
    setMonth(next);
    if (self?.gender && !(`${next}-01` in cache)) void fetchDays(self, { calendarMonth: next }, L);
  }

  function changeLocale(next: Locale) {
    setLocale(next);
    // Labels come back in the chosen language: refetch what is on screen and what is logged.
    setCache({});
    if (self?.gender && month) {
      void fetchDays(self, { calendarMonth: month }, next);
      const elsewhere = Object.keys(logs).filter((d) => monthOf(d) !== month);
      if (elsewhere.length) void fetchDays(self, { dates: elsewhere.slice(-400) }, next);
    }
  }

  function log(date: string, v: CheckIn | null) {
    writeCheckIn(date, v);
    setLogs(readCheckIns());
    setTimes(readCheckInTimes());
  }

  // The tally: logged days that have a read, grouped two ways.
  const tally = useMemo(() => {
    const blank = () => ({ smooth: 0, mixed: 0, rough: 0, n: 0 });
    const byForm = { steady: blank(), even: blank(), low: blank() };
    const byPlay = { quiet: blank(), busy: blank() };
    let n = 0;
    for (const [date, v] of Object.entries(logs)) {
      const d = cache[date];
      if (!d) continue;
      n++;
      const f = byForm[d.form ?? 'even']; f[v]++; f.n++;
      const p = byPlay[d.inPlay > 0 ? 'busy' : 'quiet']; p[v]++; p.n++;
    }
    return { n, byForm, byPlay };
  }, [logs, cache]);

  if (self === undefined || !month || !today) {
    return <main className="wrap"><Nav locale={L} /></main>;
  }

  const dates = (() => {
    const [y, m] = month.split('-').map(Number) as [number, number];
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  })();
  const opened = open ? cache[open] ?? null : null;
  const formWord = (f: Day['form']) => (f === 'steady' ? TEXT.steady[L] : f === 'low' ? TEXT.low[L] : TEXT.even[L]);

  return (
    <main className="wrap days-page">
      <div className="head">
        <div>
          <h1>{TEXT.title[L]}</h1>
          <p className="sub">{monthTitle(month, L)}</p>
        </div>
        <LangSwitch locale={L} onChange={changeLocale} />
      </div>

      {!self?.gender ? (
        <section className="card setup">
          <p className="sub">{TEXT.setup[L]}</p>
          <Link href="/chart?setup=1" className="btn">{TEXT.setupCta[L]}</Link>
        </section>
      ) : (
        <>
          <div className="month-nav">
            <button type="button" className="soft" aria-label={TEXT.prev[L]} onClick={() => goTo(shiftMonth(month, -1))}>‹</button>
            <button type="button" className="soft" onClick={() => goTo(monthOf(today))} disabled={month === monthOf(today)}>
              {TEXT.thisMonth[L]}
            </button>
            <button type="button" className="soft" aria-label={TEXT.next[L]} onClick={() => goTo(shiftMonth(month, 1))}>›</button>
          </div>

          {error && (
            <div className="err err-retry" role="alert">
              <span>{error}</span>
              <button type="button" className="soft" onClick={() => void fetchDays(self, { calendarMonth: month }, L)}>{TEXT.retry[L]}</button>
            </div>
          )}

          <section className="card cal-card">
            <div className="cal" role="grid" aria-label={monthTitle(month, L)}>
              {WEEKDAYS[L].map((w) => <span key={w} className="cal-wd" aria-hidden="true">{w}</span>)}
              {Array.from({ length: leadingBlanks(month) }, (_, i) => <span key={`b${i}`} aria-hidden="true" />)}
              {dates.map((iso) => {
                const d = cache[iso];
                const v = logs[iso];
                const future = iso > today;
                const label = [
                  dayTitle(iso, L),
                  d ? `${TEXT.energy[L]} ${formWord(d.form)}` : '',
                  d && d.inPlay ? `${d.inPlay}` : '',
                  v ? `${TEXT.legendLogged[L]} ${TEXT[v][L]}` : '',
                ].filter(Boolean).join(', ');
                return (
                  <button
                    key={iso}
                    type="button"
                    className={`cal-day${v ? ` log-${v}` : ''}${iso === today ? ' is-today' : ''}${future ? ' is-future' : ''}`}
                    aria-label={label}
                    onClick={() => setOpen(iso)}
                  >
                    <span className="cal-num">{Number(iso.slice(8))}</span>
                    {d?.form && <span className={`cal-form f-${d.form}`} aria-hidden="true">{d.form === 'steady' ? '▲' : '▼'}</span>}
                    <span className="cal-dots" aria-hidden="true">
                      {Array.from({ length: d?.inPlay ?? 0 }, (_, i) => <i key={i} />)}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="cal-legend">
              <span>{TEXT.legendLogged[L]}:</span>
              <span className="lg"><i className="log-smooth" />{TEXT.smooth[L]}</span>
              <span className="lg"><i className="log-mixed" />{TEXT.mixed[L]}</span>
              <span className="lg"><i className="log-rough" />{TEXT.rough[L]}</span>
              <span className="lg-break" aria-hidden="true" />
              <span>{TEXT.legendRead[L]}:</span>
              <span className="lg">{TEXT.legendSteady[L]}</span>
              <span className="lg">{TEXT.legendLow[L]}</span>
              <span className="lg">{TEXT.legendNone[L]}</span>
              <span className="lg-line">{TEXT.legendInPlay[L]}</span>
            </div>
          </section>

          <section className="card tally" aria-labelledby="tally-h">
            <h2 id="tally-h">{TEXT.tallyTitle[L]}</h2>
            {tally.n === 0 ? (
              <p className="note">{TEXT.tallyNone[L]}</p>
            ) : (
              <>
                <p className="note">{tally.n} {TEXT.days[L]}. {TEXT.tallyCaveat[L]}</p>
                <TallyTable
                  caption={TEXT.byEnergy[L]}
                  rows={[
                    [TEXT.steady[L], tally.byForm.steady],
                    [TEXT.even[L], tally.byForm.even],
                    [TEXT.low[L], tally.byForm.low],
                  ]}
                  locale={L}
                />
                <TallyTable
                  caption={TEXT.byInPlay[L]}
                  rows={[
                    [TEXT.quietDays[L], tally.byPlay.quiet],
                    [TEXT.busyDays[L], tally.byPlay.busy],
                  ]}
                  locale={L}
                />
              </>
            )}
          </section>
        </>
      )}

      <Sheet
        item={opened}
        onClose={() => setOpen(null)}
        closeLabel={TEXT.close[L]}
        title={(d) => dayTitle(d.date, L)}
        aside={(d) => <span className={`pill fill-${d.element}`}>{d.ganZhi}</span>}
      >
        {(d) => {
          const v = logs[d.date];
          const future = d.date > today;
          return (
            <>
              <dl className="day-reads">
                <dt>{TEXT.love[L]}</dt><dd><span className={`pill m-${d.relationship.mode}`}>{d.relationship.label}</span></dd>
                <dt>{TEXT.work[L]}</dt><dd><span className={`pill m-${d.work.mode}`}>{d.work.label}</span></dd>
                <dt>{TEXT.money[L]}</dt><dd><span className={`pill m-${d.money.mode}`}>{d.money.label}</span></dd>
                <dt>{TEXT.energy[L]}</dt><dd><span className={`pill${d.form ? ` f-${d.form}` : ''}`}>{formWord(d.form)}</span></dd>
              </dl>
              <h3 className="day-log-h">{TEXT.howWent[L]}</h3>
              {future ? (
                <p className="note">{TEXT.notYet[L]}</p>
              ) : (
                <>
                  <div className="checkin-row" role="group" aria-label={TEXT.howWent[L]}>
                    {(['smooth', 'mixed', 'rough'] as const).map((o) => (
                      <button key={o} type="button" className="soft" aria-pressed={v === o}
                        onClick={() => log(d.date, v === o ? null : o)}>{TEXT[o][L]}</button>
                    ))}
                  </div>
                  <p className="note">
                    {v && loggedTime(times[d.date], L) ? `${TEXT.loggedAt[L].replace('{time}', loggedTime(times[d.date], L)!)}${L === 'zh' ? '，' : '. '}` : ''}
                    {TEXT.tapAgain[L]}
                  </p>
                </>
              )}
            </>
          );
        }}
      </Sheet>

      <Nav locale={L} />
    </main>
  );
}

function TallyTable({ caption, rows, locale }: {
  caption: string;
  rows: [string, { smooth: number; mixed: number; rough: number; n: number }][];
  locale: Locale;
}) {
  return (
    <table className="tally-table">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col"><span className="sr-only">{caption}</span></th>
          <th scope="col">{TEXT.smooth[locale]}</th>
          <th scope="col">{TEXT.mixed[locale]}</th>
          <th scope="col">{TEXT.rough[locale]}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, c]) => (
          <tr key={name}>
            <th scope="row">{name} <span className="tally-n">({c.n})</span></th>
            <td>{c.smooth}</td><td>{c.mixed}</td><td>{c.rough}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
