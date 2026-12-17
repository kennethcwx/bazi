/**
 * POST /api/today — one date read for the Today screen.
 *
 * The client sends its own local date, so "today" is the person's today and
 * not the server's. Everything returned is decided in
 * src/analyzer/topics/today.ts; this only checks input and picks a language.
 */

import { NextResponse } from 'next/server';
import { buildChart } from '../../../src/engine/chart';
import { readToday } from '../../../src/analyzer/topics/today';
import { TEN_GOD, TEN_GOD_GLOSS, ELEMENT } from '../../../src/i18n/glossary';
import { MODE_LABEL } from '../../../src/analyzer/topics/dayread';
import { WORK_MODE_LABEL } from '../../../src/analyzer/topics/workday';
import { MONEY_MODE_LABEL } from '../../../src/analyzer/topics/moneyday';
import { isLocale, type Locale } from '../../../src/i18n/text';
import type { BirthInput } from '../../../src/engine/types';

interface Body extends Partial<BirthInput> {
  locale?: unknown;
  date?: unknown;
}

const complete = (b: Partial<BirthInput>): b is BirthInput =>
  !!b.year && !!b.month && !!b.day && !!b.timeZone && !!b.gender;

const isDate = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Malformed request.' }, { status: 400 });
  }

  const locale: Locale = isLocale(body.locale) ? body.locale : 'zh';
  const zh = locale === 'zh';
  const date = isDate(body.date) ? body.date : new Date().toISOString().slice(0, 10);

  if (!complete(body)) {
    return NextResponse.json(
      { error: zh ? '缺少必要资料。' : 'Missing required details.' },
      { status: 400 },
    );
  }

  try {
    const r = readToday(buildChart(body), date);
    return NextResponse.json({
      locale,
      date: r.date,
      ganZhi: r.ganZhi,
      element: r.element,
      elementName: ELEMENT[r.element]![locale],
      tenGod: TEN_GOD[r.tenGod]![locale],
      tenGodGloss: TEN_GOD_GLOSS[r.tenGod]?.[locale] ?? null,
      lunar: r.lunar,
      term: r.term[locale],
      headline: r.headline[locale],
      relationship: {
        mode: r.relationship.mode,
        modeLabel: MODE_LABEL[r.relationship.mode][locale],
        band: r.relationship.band,
        tone: r.relationship.tone,
        stacked: r.relationship.stacked,
        notes: r.relationship.notes.map((n) => n[locale]),
      },
      work: {
        mode: r.work.mode,
        modeLabel: WORK_MODE_LABEL[r.work.mode][locale],
        band: r.work.band,
        notes: r.work.notes.map((n) => n[locale]),
      },
      money: {
        mode: r.money.mode,
        modeLabel: MONEY_MODE_LABEL[r.money.mode][locale],
        band: r.money.band,
        notes: r.money.notes.map((n) => n[locale]),
      },
      form: r.form,
      formLine: r.formLine[locale],
      lean: r.lean.map((l) => ({
        element: l.element,
        name: ELEMENT[l.element]![locale],
        colour: l.colour[locale],
        direction: l.direction[locale],
      })),
      hoursCorrection: r.hoursCorrection,
      hours: r.hours.map((h) => ({
        index: h.index, branch: h.branch, ganZhi: h.ganZhi, range: h.range,
        band: h.band, yellow: h.yellow,
        notes: h.notes.map((n) => n[locale]),
      })),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : (zh ? '推算失败。' : 'Could not compute.') },
      { status: 400 },
    );
  }
}
