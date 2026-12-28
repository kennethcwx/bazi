/**
 * POST one or two birth dates and a topic; get a reading streamed back.
 * The chart is worked out here again rather than taken from the page, so the
 * model only ever sees numbers that follow from the date. Same SSE shape as
 * /api/tarot: meta, delta…, done | failed.
 */

import { ageOn, buildMatrix, pairMatrix, parseDate } from '../../../src/matrix/chart';
import { narrateMatrix } from '../../../src/matrix/narrate';
import { TOPICS, type MatrixTopic, type Subject } from '../../../src/matrix/read';
import { providerStatus } from '../../../src/narrator/providers';
import { isLocale, type Locale } from '../../../src/i18n/text';

export const maxDuration = 60;

const sse = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

export async function POST(req: Request) {
  let body: { date?: unknown; partner?: unknown; today?: unknown; topic?: unknown; question?: unknown; locale?: unknown } | null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  if (!body || typeof body !== 'object') {
    return Response.json({ error: '请求格式不正确。 / Malformed request.' }, { status: 400 });
  }
  const locale: Locale = isLocale(body.locale) ? body.locale : 'zh';
  const date = parseDate(body.date);
  const partner = body.partner == null ? null : parseDate(body.partner);
  if (!date || (body.partner != null && !partner)) {
    return Response.json({ error: locale === 'zh' ? '出生日期不正确。' : 'That birth date is not valid.' }, { status: 400 });
  }
  const pair = partner !== null;
  // The person's own calendar date; the server's is a day behind Singapore until 08:00.
  const today = parseDate(body.today);
  const age = !pair && today ? ageOn(date, today) : null;
  const subject: Subject = {
    matrix: partner ? pairMatrix(buildMatrix(date), buildMatrix(partner)) : buildMatrix(date),
    pair, age: age !== null && age >= 0 ? age : null,
  };
  const wanted = (TOPICS as readonly unknown[]).includes(body.topic) ? (body.topic as MatrixTopic) : 'overview';
  const topic: MatrixTopic = wanted === 'now' && subject.age === null ? 'overview' : wanted;
  const question = typeof body.question === 'string' ? body.question.trim().slice(0, 200) : '';
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        try { controller.enqueue(encoder.encode(sse(event, data))); } catch { /* client gone */ }
      };
      send('meta', { source: providerStatus().id });
      try {
        const r = await narrateMatrix(subject, topic, question, locale, (text) => send('delta', { text }));
        send('done', { source: r?.source ?? 'composed', text: r?.text ?? null });
      } catch (e) {
        send('failed', { error: e instanceof Error ? e.message : 'narrator failed' });
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });
  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform' },
  });
}
