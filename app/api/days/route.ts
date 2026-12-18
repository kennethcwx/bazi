/**
 * POST /api/days — a calendar's worth of day summaries.
 *
 * Either a month (`calendarMonth: "YYYY-MM"`; `month` is the birth month) or a list of dates (`dates`, up to 400:
 * every day the person has logged a check-in). Each summary is decided by
 * readDaySummary in src/analyzer/topics/today.ts, the same judgements the
 * Today screen shows.
 */

import { NextResponse } from 'next/server';
import { buildChart } from '../../../src/engine/chart';
import { readDaySummary, datesOfMonth } from '../../../src/analyzer/topics/today';
import { favourOf } from '../../../src/analyzer/topics/forecast';
import { MODE_LABEL } from '../../../src/analyzer/topics/dayread';
import { WORK_MODE_LABEL } from '../../../src/analyzer/topics/workday';
import { MONEY_MODE_LABEL } from '../../../src/analyzer/topics/moneyday';
import { ELEMENT } from '../../../src/i18n/glossary';
import { isLocale, type Locale } from '../../../src/i18n/text';
import type { BirthInput } from '../../../src/engine/types';

interface Body extends Partial<BirthInput> {
  // Not `month`: that is the birth month.
  locale?: unknown;
  calendarMonth?: unknown;
  dates?: unknown;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const complete = (b: Partial<BirthInput>): b is BirthInput =>
  !!b.year && !!b.month && !!b.day && !!b.timeZone && !!b.gender;

export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Malformed request.' }, { status: 400 });
  }
  const locale: Locale = isLocale(body.locale) ? body.locale : 'zh';
  const zh = locale === 'zh';
  const { calendarMonth: _m, dates: requested, ...birth } = body;
  if (!complete(birth)) {
    return NextResponse.json({ error: zh ? '缺少必要资料。' : 'Missing required details.' }, { status: 400 });
  }

  let dates: string[];
  if (typeof body.calendarMonth === 'string' && /^\d{4}-\d{2}$/.test(body.calendarMonth)) {
    dates = datesOfMonth(body.calendarMonth);
  } else if (Array.isArray(requested) && requested.length <= 400
    && requested.every((d: unknown) => typeof d === 'string' && ISO.test(d))) {
    dates = [...new Set(requested as string[])].sort();
  } else {
    return NextResponse.json({ error: zh ? '日期格式不对。' : 'Send a month or a list of dates.' }, { status: 400 });
  }

  try {
    const chart = buildChart(birth);
    const favour = favourOf(chart);
    return NextResponse.json({
      locale,
      days: dates.map((d) => {
        const s = readDaySummary(chart, d, favour);
        return {
          date: s.date,
          ganZhi: s.ganZhi,
          element: s.element,
          elementName: ELEMENT[s.element]![locale],
          form: s.form,
          inPlay: s.inPlay,
          relationship: { ...s.relationship, label: MODE_LABEL[s.relationship.mode][locale] },
          work: { ...s.work, label: WORK_MODE_LABEL[s.work.mode][locale] },
          money: { ...s.money, label: MONEY_MODE_LABEL[s.money.mode][locale] },
        };
      }),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : (zh ? '推算失败。' : 'Could not compute.') },
      { status: 400 },
    );
  }
}
