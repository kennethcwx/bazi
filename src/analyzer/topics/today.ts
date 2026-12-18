/**
 * One day, read for the Today screen.
 *
 * Nothing here is a new judgement. It gathers what the analyzer already
 * decides about a single date and puts it in one place:
 *
 *   - the day pillar, and its 十神 to this person's 日主;
 *   - the relationship read (dayread.ts), with the form note left out so the
 *     two are shown separately;
 *   - the form: whether the day's elements are the person's 用神 or 忌神;
 *   - the twelve 时辰 (joint.ts, solo), with their clock ranges shifted to
 *     solar time when the person charts on solar time;
 *   - the favourable elements, with the classical 五行 colour and direction
 *     for each. Those pairings are fixed tables, not an inference.
 *
 *   - the work read (workday.ts) and the money read (moneyday.ts), which
 *     follow the same rule as the relationship read: only structure scores.
 */

import { SolarDay } from 'tyme4ts';
import type { Chart, Element } from '../../engine/types';
import { transitPillars } from '../../engine/chart';
import { resolveMoment } from '../../engine/moment';
import { elementOfStem, elementOfBranch } from '../elements';
import { t, type LocalizedText } from '../../i18n/text';
import { ELEMENT, TEN_GOD } from '../../i18n/glossary';
import {
  readPersonDay, dayTenGod, type Band, type Form, type Mode, type Layer,
} from './dayread';
import { favourOf, layersOf, scoreDay } from './forecast';
import { hourBreakdown, type HourOutlook } from './joint';
import { readWorkDay, type WorkMode } from './workday';
import { readMoneyDay, type MoneyMode } from './moneyday';

/** Classical 五行 colours. */
export const ELEMENT_COLOUR: Record<Element, LocalizedText> = {
  木: t('青、绿', 'green'),
  火: t('红、紫', 'red and purple'),
  土: t('黄、棕', 'yellow and brown'),
  金: t('白、金', 'white and gold'),
  水: t('黑、蓝', 'black and blue'),
};

/** Classical 五行 directions. */
export const ELEMENT_DIRECTION: Record<Element, LocalizedText> = {
  木: t('东', 'east'),
  火: t('南', 'south'),
  土: t('中', 'centre'),
  金: t('西', 'west'),
  水: t('北', 'north'),
};

/** The 24 节气, for the date line. */
export const SOLAR_TERM: Record<string, string> = {
  立春: 'Start of Spring', 雨水: 'Rain Water', 惊蛰: 'Awakening of Insects',
  春分: 'Spring Equinox', 清明: 'Clear and Bright', 谷雨: 'Grain Rain',
  立夏: 'Start of Summer', 小满: 'Grain Buds', 芒种: 'Grain in Ear',
  夏至: 'Summer Solstice', 小暑: 'Minor Heat', 大暑: 'Major Heat',
  立秋: 'Start of Autumn', 处暑: 'End of Heat', 白露: 'White Dew',
  秋分: 'Autumn Equinox', 寒露: 'Cold Dew', 霜降: 'Frost Descent',
  立冬: 'Start of Winter', 小雪: 'Minor Snow', 大雪: 'Major Snow',
  冬至: 'Winter Solstice', 小寒: 'Minor Cold', 大寒: 'Major Cold',
};

const FORM_LINE: Record<'steady' | 'low' | 'none', LocalizedText> = {
  steady: t('今日五行是你的用神，底气足', 'The day runs on your favourable element; you have reserves'),
  low: t('今日五行是你的忌神，量力而行', 'The day runs on an element you do without; pace yourself'),
  none: t('今日五行于你不偏不倚', 'The day neither feeds nor drains you'),
};

export interface TodayRead {
  /** ISO date, YYYY-MM-DD. */
  readonly date: string;
  readonly ganZhi: string;
  readonly stem: string;
  readonly branch: string;
  /** The day stem's element: it colours the screen. */
  readonly element: Element;
  readonly branchElement: Element;
  /** The day stem's 十神 to this person's 日主. */
  readonly tenGod: string;
  /** Lunar month and day, e.g. 十一月初七. */
  readonly lunar: string;
  /** The 节气 the date sits in. */
  readonly term: LocalizedText;
  readonly headline: LocalizedText;
  readonly relationship: {
    readonly mode: Mode;
    readonly band: Band;
    readonly tone: 'easy' | 'friction' | null;
    readonly stacked: readonly Layer[];
    readonly notes: readonly LocalizedText[];
  };
  readonly work: { readonly mode: WorkMode; readonly band: Band; readonly notes: readonly LocalizedText[] };
  readonly money: { readonly mode: MoneyMode; readonly band: Band; readonly notes: readonly LocalizedText[] };
  readonly form: Form;
  readonly formLine: LocalizedText;
  readonly favourable: readonly Element[];
  readonly lean: readonly {
    readonly element: Element;
    readonly colour: LocalizedText;
    readonly direction: LocalizedText;
  }[];
  readonly hours: readonly HourOutlook[];
  /**
   * Minutes from clock time to solar time where the hours are read; 0 when
   * true solar time is off. The 时辰 ranges in `hours` are already shifted:
   * 子 runs 23:00–01:00 by the sun, which is 00:05–02:05 on a Singapore clock.
   */
  readonly hoursCorrection: number;
}

/** Where, and on which clock, the day's hours are read. */
export interface HoursPlace {
  readonly timeZone: string;
  readonly longitude?: number;
  readonly useTrueSolarTime?: boolean;
}

const hhmm = (minutes: number): string => {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/**
 * The twelve 时辰 as clock ranges at a place on a date. By the sun, 时辰 k
 * runs from (2k−1):00 to (2k+1):00; the clock reads that minus the correction.
 */
export function solarHourRanges(isoDate: string, where: HoursPlace): { ranges: string[]; correction: number } {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number];
  const correction = where.useTrueSolarTime === false || where.longitude === undefined
    ? 0
    : resolveMoment(
      { year: y, month: m, day: d, hour: 12, minute: 0 },
      { timeZone: where.timeZone, longitude: where.longitude, useTrueSolarTime: true },
    ).trueSolarCorrectionMinutes;
  const ranges = Array.from({ length: 12 }, (_, k) =>
    `${hhmm((2 * k - 1) * 60 - correction)}–${hhmm((2 * k + 1) * 60 - correction)}`);
  return { ranges, correction };
}

/**
 * Read one date (YYYY-MM-DD) for this chart. The hours are read where
 * `where` says; by default where the person was born, on the clock rule
 * their chart uses.
 */
export function readToday(chart: Chart, isoDate: string, where?: HoursPlace): TodayRead {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  const cycle = transitPillars(y, m, d).day;
  const stem = cycle.getHeavenStem().getName();
  const branch = cycle.getEarthBranch().getName();

  const favour = favourOf(chart);
  const day = scoreDay(chart, date, favour, layersOf(chart, date));
  // The same read with no favourable elements: identical mode and notes,
  // minus the form line, which the screen shows on its own card.
  const rel = readPersonDay(chart, { favourable: [], unfavourable: [] }, { stem, branch });

  const element = elementOfStem(stem);
  const tenGod = dayTenGod(chart, stem);
  const formLine = FORM_LINE[day.form ?? 'none'];

  const solar = SolarDay.fromYmd(y, m, d);
  const lunarDay = solar.getLunarDay();
  const termName = solar.getTerm().getName();

  return {
    date: isoDate,
    ganZhi: cycle.getName(),
    stem,
    branch,
    element,
    branchElement: elementOfBranch(branch),
    tenGod,
    lunar: `${lunarDay.getLunarMonth().getName()}${lunarDay.getName()}`,
    term: t(termName, SOLAR_TERM[termName] ?? termName),
    headline: t(
      `${ELEMENT[element]!.zh}日，于你是${TEN_GOD[tenGod]!.zh}。${formLine.zh}。`,
      `A ${ELEMENT[element]!.en} day, ${TEN_GOD[tenGod]!.en} for you. ${formLine.en}.`,
    ),
    relationship: {
      mode: day.mode,
      band: day.band,
      tone: day.tone,
      stacked: day.stacked,
      notes: rel.notes,
    },
    work: (({ mode, band, notes }) => ({ mode, band, notes }))(readWorkDay(chart, { stem, branch })),
    money: (({ mode, band, notes }) => ({ mode, band, notes }))(readMoneyDay(chart, favour, { stem, branch })),
    form: day.form,
    formLine,
    favourable: favour.favourable,
    lean: favour.favourable.map((e) => ({
      element: e, colour: ELEMENT_COLOUR[e], direction: ELEMENT_DIRECTION[e],
    })),
    ...(() => {
      const { ranges, correction } = solarHourRanges(isoDate, where ?? {
        timeZone: chart.input.timeZone,
        longitude: chart.input.longitude,
        useTrueSolarTime: chart.input.useTrueSolarTime,
      });
      return {
        hours: hourBreakdown(isoDate, chart, null, favour.favourable)
          .map((h) => ({ ...h, range: ranges[h.index]! })),
        hoursCorrection: correction,
      };
    })(),
  };
}

/** A day reduced to what a calendar cell needs: no hours, no notes. */
export interface DaySummary {
  readonly date: string;
  readonly ganZhi: string;
  readonly element: Element;
  readonly form: Form;
  readonly relationship: { readonly mode: Mode; readonly band: Band };
  readonly work: { readonly mode: WorkMode; readonly band: Band };
  readonly money: { readonly mode: MoneyMode; readonly band: Band };
  /** How many of love, work and money register (are not quiet) that day. */
  readonly inPlay: number;
}

/**
 * The same judgements as readToday, for one date, without the hours and the
 * notes. The history calendar asks for a month of these at once.
 */
export function readDaySummary(chart: Chart, isoDate: string, favour = favourOf(chart)): DaySummary {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  const cycle = transitPillars(y, m, d).day;
  const stem = cycle.getHeavenStem().getName();
  const branch = cycle.getEarthBranch().getName();
  const day = scoreDay(chart, date, favour, layersOf(chart, date));
  const work = readWorkDay(chart, { stem, branch });
  const money = readMoneyDay(chart, favour, { stem, branch });
  const relationship = { mode: day.mode, band: day.band };
  return {
    date: isoDate,
    ganZhi: cycle.getName(),
    element: elementOfStem(stem),
    form: day.form,
    relationship,
    work: { mode: work.mode, band: work.band },
    money: { mode: money.mode, band: money.band },
    inPlay: [relationship.band, work.band, money.band].filter((b) => b !== 'quiet').length,
  };
}

/** Every date of a "YYYY-MM" month. */
export function datesOfMonth(month: string): string[] {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
}
