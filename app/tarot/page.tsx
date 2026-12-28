'use client';

/**
 * 塔罗 — a card for the day and a three-card spread.
 *
 * The daily card is seeded from the date and the remembered birth date (or a
 * per-device key when nothing is remembered), so it stays the same all day
 * and changes at midnight — drawing it twice must not give a second answer.
 * The spread is genuinely random, because a spread is a question asked now.
 */

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Nav from '../Nav';
import { LangSwitch, useLocale } from '../useLocale';
import { useAbort } from '../useAbort';
import { dailyCard, draw, type Draw } from '../../src/tarot/cards';
import { readSpread, SIZES, TOPIC_NAME, TOPICS, type Size, type SpreadReading, type Topic } from '../../src/tarot/spreads';
import { loadSelf } from '../../src/storage';
import { t } from '../../src/i18n/text';
import { UI } from '../../src/i18n/ui';

const S = {
  title: t('塔罗', 'Tarot'),
  tagline: t('每日一牌；再带着一个问题抽一、三或五张。', 'A card for the day, then one, three or five cards for a question.'),
  daily: t('今日牌', 'Card of the day'),
  spread: t('问牌', 'Ask the cards'),
  topicLabel: t('问什么', 'About'),
  sizeLabel: t('抽几张', 'How many'),
  question: t('你的问题（可留空）', 'Your question (optional)'),
  questionPh: t('例如：这份工作该不该接？', 'e.g. Should I take the job?'),
  drawBtn: t('抽牌', 'Draw'),
  redraw: t('重抽', 'Draw again'),
  youAsked: t('你问', 'You asked'),
  overall: t('整体', 'Overall'),
  answer: t('解读', 'Reading'),
  thinking: t('解读中…', 'Reading…'),
  noModel: t('未配置解读模型，以上为按牌义与位置组合的解读；设置 GEMINI_API_KEY 后，会针对你的问题作答。',
    'No reading model is configured, so the above is composed from card meanings and positions; set GEMINI_API_KEY and it will answer your question.'),
  writtenBy: t('由模型撰写，牌义为依据；作为参考，不作定论。', 'Written by a model from the card meanings; a reference, not a verdict.'),
  cardWord: t('张', ''),
  reversed: t('逆位', 'Reversed'),
  upright: t('正位', 'Upright'),
  hint: t('抽牌前先在心里定一个问题。', 'Hold one question in mind before you draw.'),
  retry: t('重新解读', 'Read again'),
};

function personKey(): string {
  const mine = loadSelf();
  if (mine) return mine.date;
  try {
    let k = window.localStorage.getItem('tarot_key');
    if (!k) { k = String(Math.random()); window.localStorage.setItem('tarot_key', k); }
    return k;
  } catch { return 'anon'; }
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function CardFace({ d, L, position, meaning: m, delay = 0 }: { d: Draw; L: 'zh' | 'en'; position?: string; meaning?: string; delay?: number }) {
  const meaning = m ?? (d.reversed ? d.card.reversed : d.card.upright)[L];
  // The card shows its back until the face has arrived, then turns. Turning
  // first meant that on a slow connection the last cards flipped to a blank.
  const [ready, setReady] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // A cached image can finish before React attaches onLoad.
    if (img.current?.complete && img.current.naturalWidth > 0) setReady(true);
    // Never leave a card face-down: after 4 s it turns with whatever it has.
    const t = setTimeout(() => setReady(true), 4000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className={`tarot-card${d.reversed ? ' is-reversed' : ''}${ready ? ' is-ready' : ''}`} style={{ '--d': `${delay}ms` } as CSSProperties}>
      {position && <div className="tarot-pos">{position}</div>}
      <div className="tarot-flip">
        <div className="tarot-back" aria-hidden />
        <picture>
          <source srcSet={`/tarot/${d.card.id}.avif`} type="image/avif" />
          <img ref={img} className="tarot-img" src={`/tarot/${d.card.id}.jpg`} alt="" width={360} height={620}
            decoding="async" onLoad={() => setReady(true)} onError={() => setReady(true)} />
        </picture>
      </div>
      <div className="tarot-name">{d.card.name[L]}</div>
      <div className="tarot-orient">{d.reversed ? S.reversed[L] : S.upright[L]}{d.card.suit && ` · ${d.card.suit[L]}`}</div>
      <p className="tarot-meaning">{meaning}</p>
    </div>
  );
}

export default function Tarot() {
  const [L, setLocale] = useLocale();
  const [daily, setDaily] = useState<Draw | null>(null);
  const [topic, setTopic] = useState<Topic>('general');
  const [size, setSize] = useState<Size>(3);
  const [question, setQuestion] = useState('');
  const [asked, setAsked] = useState<{ topic: Topic; question: string } | null>(null);
  const [spread, setSpread] = useState<SpreadReading | null>(null);
  const [answer, setAnswer] = useState('');
  const [answerBusy, setAnswerBusy] = useState(false);
  const next = useAbort();
  const [answerSource, setAnswerSource] = useState<string | null>(null);
  const [answerError, setAnswerError] = useState<string | null>(null);

  function pull() {
    const q = question.trim();
    const sp = readSpread(draw(size), topic);
    setAsked({ topic, question: q });
    setSpread(sp);
    void narrate(q, topic, sp, L);
  }

  /** Stream the model's answer; with no model, the composed table stands and says so. */
  async function narrate(q: string, tp: Topic, sp: SpreadReading, locale: 'zh' | 'en') {
    const signal = next();
    setAnswer(''); setAnswerSource(null); setAnswerError(null); setAnswerBusy(true);
    try {
      const res = await fetch('/api/tarot', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q, topic: tp, locale,
          cards: sp.cards.map((c) => ({ id: c.draw.card.id, reversed: c.draw.reversed })),
        }),
        signal,
      });
      if (!res.ok || !res.body) { setAnswerError((await res.json().catch(() => ({}))).error ?? 'error'); return; }
      const reader = res.body.getReader(); const dec = new TextDecoder();
      let buf = ''; let acc = ''; let ended = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const frames = buf.split('\n\n'); buf = frames.pop() ?? '';
        for (const f of frames) {
          const ev = f.split('\n').find((l) => l.startsWith('event: '))?.slice(7).trim();
          const dl = f.split('\n').find((l) => l.startsWith('data: '))?.slice(6);
          if (!ev || !dl) continue;
          let d: Record<string, unknown>; try { d = JSON.parse(dl); } catch { continue; }
          if (ev === 'meta') setAnswerSource(String(d['source'] ?? ''));
          else if (ev === 'delta') { acc += String(d['text'] ?? ''); setAnswer(acc); }
          else if (ev === 'done') {
            ended = true;
            setAnswerSource(String(d['source'] ?? ''));
            const full = typeof d['text'] === 'string' ? d['text'] : '';
            if (full.length > acc.length) { acc = full; setAnswer(full); }
          } else if (ev === 'failed') { ended = true; setAnswerError(String(d['error'] ?? 'error')); }
        }
      }
      // The socket closed with no done/failed: the phone locked, or the
      // function timed out. What is on screen is only part of the reading.
      if (!ended) setAnswerError(UI.errStreamCut[locale]);
    } catch { if (!signal.aborted) setAnswerError(UI.errStreamCut[locale]); }
    finally { if (!signal.aborted) setAnswerBusy(false); }
  }

  // Client-only: the seed and the local date both come from the device.
  useEffect(() => { setDaily(dailyCard(personKey(), today())); }, []);

  return (
    <main className="wrap">
      <div className="head">
        <div>
          <h1>{S.title[L]}</h1>
          <p className="sub">{S.tagline[L]}</p>
        </div>
        <LangSwitch locale={L} onChange={setLocale} />
      </div>
      <Nav locale={L} />

      <section>
        <h2>{S.daily[L]}</h2>
        {daily && <div className="tarot-daily"><CardFace d={daily} L={L} /></div>}
      </section>

      <section>
        <h2>{S.spread[L]}</h2>
        <div className="card">
          <div className="tarot-ask-label">{S.topicLabel[L]}</div>
          <div className="tabs wrap-tabs" role="group" aria-label={S.topicLabel[L]}>
            {TOPICS.map((k) => (
              <button key={k} type="button" aria-pressed={topic === k} onClick={() => setTopic(k)}>{TOPIC_NAME[k][L]}</button>
            ))}
          </div>
          <div className="tarot-ask-label">{S.sizeLabel[L]}</div>
          <div className="tabs" role="group" aria-label={S.sizeLabel[L]}>
            {SIZES.map((n) => (
              <button key={n} type="button" aria-pressed={size === n} onClick={() => setSize(n)}>{n}{S.cardWord[L]}</button>
            ))}
          </div>
          <div className="field-wide">
            <label htmlFor="tq">{S.question[L]}</label>
            <input id="tq" type="text" value={question} onChange={(e) => setQuestion(e.target.value)}
              placeholder={S.questionPh[L]} enterKeyHint="go"
              onKeyDown={(e) => { if (e.key === 'Enter') pull(); }} />
          </div>
          <p className="note" style={{ marginTop: 8 }}>{S.hint[L]}</p>
          <button type="button" style={{ width: '100%', marginTop: 12 }} onClick={pull}>
            {spread ? S.redraw[L] : S.drawBtn[L]}
          </button>
        </div>

        {spread && asked && (
          <>
            <p className="tarot-asked">
              {S.youAsked[L]}{L === 'zh' ? '：' : ': '}{asked.question || TOPIC_NAME[asked.topic][L]}
              {asked.question && <span className="tarot-topic"> · {TOPIC_NAME[asked.topic][L]}</span>}
            </p>
            <div className={`tarot-spread n${spread.cards.length}`}>
              {spread.cards.map((c, i) => (
                <CardFace key={`${i}-${c.draw.card.id}-${c.draw.reversed}`} d={c.draw} L={L} position={c.position[L]} meaning={c.meaning[L]} delay={i * 220} />
              ))}
            </div>
            <div className="card" style={{ marginTop: 10 }}>
              <div className="tarot-ask-label">{S.answer[L]}</div>
              {answerError && (
                <p className="err" role="alert">
                  {answerError}{' '}
                  <button type="button" className="linkish" onClick={() => narrate(asked.question, asked.topic, spread, L)}>{S.retry[L]}</button>
                </p>
              )}
              {answer
                ? answer.split(/\n{2,}/).map((para, i) => <p key={i} className="tarot-answer">{para}</p>)
                : answerBusy && <p className="note" style={{ marginTop: 0 }} role="status">{S.thinking[L]}</p>}
              {answerSource === 'composed' && !answerBusy && <p className="note" style={{ marginTop: 0 }}>{S.noModel[L]}</p>}
              {answer && !answerBusy && answerSource && answerSource !== 'composed' && <p className="caveat">{S.writtenBy[L]}</p>}
              <div className="tarot-ask-label">{S.overall[L]}</div>
              {spread.summary.map((line, i) => <p key={i} className="tarot-meaning" style={{ marginTop: i ? 6 : 0 }}>{line[L]}</p>)}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
