/**
 * POST a birth, get back a 星盘: placements, angles, aspects and a reading,
 * flattened to one locale like /api/chart.
 */

import { NextResponse } from 'next/server';
import { PLANETS, SIGNS, SIGN_GLYPHS } from '../../../src/astro/natal';
import type { DailyReading, Between } from '../../../src/astro/transits';
import { castBirth, type BirthInput } from '../../../src/astro/cast';
import { readNatal } from '../../../src/astro/readings';
import { leadOf, readLeadDay, readProfile, readSeason, risingSign, type LeadDay } from '../../../src/astro/rising';
import { computeTransits, readBetween, readDaily, LENS_NAME, WORD } from '../../../src/astro/transits';
import { isLocale, type Locale } from '../../../src/i18n/text';

export async function POST(req: Request) {
  let body: {
    date?: unknown; time?: unknown; timeKnown?: unknown; placeIndex?: unknown; locale?: unknown; now?: unknown;
    days?: unknown; partner?: unknown; as?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: '请求格式不正确。 / Malformed request.' }, { status: 400 });
  }
  const locale: Locale = isLocale(body.locale) ? body.locale : 'zh';

  const cast = castBirth(body);
  if (!cast) {
    return NextResponse.json(
      { error: locale === 'zh' ? '缺少出生日期或地点。' : 'Missing birth date or place.' },
      { status: 400 },
    );
  }
  const { chart, timeKnown } = cast;
  const reading = readNatal(chart);
  // The client's clock, so "today" is the reader's day, not the server's.
  const nowMs = typeof body.now === 'number' && Number.isFinite(body.now) ? body.now : Date.now();
  // The calendar: the client names each day and its local-noon instant, so
  // the labels are the reader's dates and the sky is read at the same hour
  // every day. Capped so a stray request cannot ask for a year of ephemeris.
  const days = (Array.isArray(body.days) ? body.days : [])
    .filter((d): d is { date: string; at: number } =>
      !!d && typeof d === 'object' && typeof (d as { date?: unknown }).date === 'string'
      && /^\d{4}-\d{2}-\d{2}$/.test((d as { date: string }).date)
      && typeof (d as { at?: unknown }).at === 'number' && Number.isFinite((d as { at: number }).at))
    .slice(0, 62);
  // A partner turns each day into three readings: mine, theirs, and between.
  const partner = body.partner && typeof body.partner === 'object' ? castBirth(body.partner as BirthInput) : null;
  // Which sign to read from: the rising sign unless the person picks another.
  // A partner is always read from their own rising sign (or Sun, untimed).
  const lead = leadOf(chart, body.as);
  const theirLead = partner && leadOf(partner.chart);
  const flatBetween = (b: Between) => ({ mode: b.mode, text: b.text[locale], sources: b.sources.map((x) => x[locale]) });
  const dayAt = (at: number) => {
    const mine = computeTransits(chart, at);
    const rising = flatLead(readLeadDay(chart, at, lead));
    if (!partner || !theirLead) return { ...flat(readDaily(mine)), rising };
    const theirs = computeTransits(partner.chart, at);
    return {
      ...flat(readDaily(mine)), rising,
      theirs: { ...flat(readDaily(theirs)), rising: flatLead(readLeadDay(partner.chart, at, theirLead)) }, between: flatBetween(readBetween(mine, theirs)),
    };
  };
  const flatLead = (r: LeadDay) => ({
    house: r.house, word: r.word[locale], text: r.text[locale], source: r.source[locale],
    touch: r.touch && { text: r.touch.text[locale], source: r.touch.source[locale] },
  });
  const flat = (r: DailyReading) => ({
    moon: r.moon[locale],
    moonGlyph: SIGN_GLYPHS[r.moonSign]!,
    word: r.word,
    wordText: WORD[r.word][locale],
    lenses: r.lenses.map((l) => ({
      lens: l.lens, name: LENS_NAME[l.lens][locale], stars: l.stars,
      source: l.source?.[locale] ?? null, text: l.text[locale],
    })),
  });

  // Round before splitting into sign and degree, or 29.96° prints as "30.0°"
  // of the sign it has, to one decimal, already left.
  const signOf = (lon: number) => {
    const r = (Math.round(lon * 10) / 10) % 360;
    const s = Math.floor(r / 30);
    return { lon, sign: SIGNS[s]![locale], signGlyph: SIGN_GLYPHS[s]!, degree: +(r - s * 30).toFixed(1) };
  };
  const profile = readProfile(chart, lead);
  const signAs = (s: number) => ({ index: s, sign: SIGNS[s]![locale], signGlyph: SIGN_GLYPHS[s]! });
  const placed = (key: string) => signAs(chart.planets.find((p) => p.key === key)!.sign);
  const asc = risingSign(chart);
  const seasonFrom = days[0]?.at ?? nowMs;
  return NextResponse.json({
    timeKnown,
    bigThree: { rising: asc === null ? null : signAs(asc), sun: placed('Sun'), moon: placed('Moon') },
    lead: {
      kind: lead.kind, ...signAs(lead.sign),
      way: profile.way[locale], impression: profile.impression?.[locale] ?? null,
      watch: profile.watch?.[locale] ?? null, ruler: profile.ruler?.[locale] ?? null,
      season: readSeason(seasonFrom, lead).map((s) => ({
        key: s.key,
        name: PLANETS.find((x) => x.key === s.key)!.name[locale],
        glyph: PLANETS.find((x) => x.key === s.key)!.glyph,
        sign: SIGNS[s.sign]![locale], house: s.house, text: s.text[locale],
        // The last local noon it is still in this sign.
        until: s.daysLeft === null ? null : seasonFrom + (s.daysLeft - 1) * 86_400_000,
      })),
    },
    planets: chart.planets.map((p) => ({
      key: p.key,
      name: PLANETS.find((x) => x.key === p.key)!.name[locale],
      glyph: PLANETS.find((x) => x.key === p.key)!.glyph,
      ...signOf(p.lon),
      retrograde: p.retrograde,
      house: p.house,
    })),
    ascendant: chart.ascendant === null ? null : signOf(chart.ascendant),
    midheaven: chart.midheaven === null ? null : signOf(chart.midheaven),
    aspects: chart.aspects.map((a) => ({ ...a, orb: +a.orb.toFixed(1) })),
    reading: {
      sun: reading.sun[locale],
      moon: reading.moon[locale],
      ascendant: reading.ascendant?.[locale] ?? null,
      placements: reading.placements.map((r) => r[locale]),
      aspects: reading.aspects.map((r) => r[locale]),
    },
    daily: dayAt(nowMs),
    calendar: days.map((d) => ({ date: d.date, ...dayAt(d.at) })),
  });
}
