'use client';

/**
 * 命运矩阵 — a chart of 22 arcana from the birth date alone, for you, for
 * someone saved, and for the two of you together. The sums run on the device;
 * only a written reading goes to the server.
 */

import { useEffect, useMemo, useState } from 'react';
import Nav from '../Nav';
import Star from './Star';
import { Sheet } from '../Sheet';
import { LangSwitch, useLocale } from '../useLocale';
import { useAbort } from '../useAbort';
import { localIso } from '../birth';
import { loadPartnerAt, loadSelf, SLOTS } from '../../src/storage';
import { arcanum } from '../../src/matrix/arcana';
import { ageOn, ageRing, buildMatrix, pairMatrix, parseDate, ringIndex, RING_YEARS } from '../../src/matrix/chart';
import { nodeSection, sectionsOf, TOPIC_LABEL, TOPICS, working, type MatrixTopic, type Section, type Subject } from '../../src/matrix/read';
import { t } from '../../src/i18n/text';
import { UI } from '../../src/i18n/ui';

const S = {
  title: t('命运矩阵', 'Destiny Matrix'),
  tagline: t('由出生日期算出 22 张大阿卡纳的一张图。', 'A chart of the 22 major arcana, worked out from a birth date.'),
  who: t('看谁', 'Whose chart'),
  me: t('我', 'Me'),
  other: t('其他日期', 'Another date'),
  person: t('对方', 'Partner'),
  and: t('我和', 'Me & '),
  date: t('出生日期', 'Date of birth'),
  needDate: t('填一个出生日期就能看。', 'Enter a date of birth to see the chart.'),
  sameDay: t('这一天的人都是同一张图。', 'Everyone born on this day has the same chart.'),
  hint: t('点任一数字看含义。', 'Tap any number for its meaning.'),
  hintNow: t('外圈的红点是现在的年纪。', 'The red dot on the ring is your age now.'),
  pairHint: t('两人同一点的数字相加。这里没有分数：它讲相处的主题，不判断合不合适。',
    'Each point is both people’s number added together. There is no score: it describes themes, not whether you suit each other.'),
  read: t('分项', 'What it says'),
  ages: t('看全部年纪', 'See every age'),
  agesTitle: t('年纪一览', 'Every age'),
  agesNote: t('每行十年，数字从所示的年纪起算。到 80 岁再从头走。', 'One row per decade; each number starts at the age shown. The ring starts again at 80.'),
  best: t('发挥时', 'At its best'),
  off: t('失衡时', 'Out of balance'),
  inLove: t('在感情里', 'In love'),
  inWork: t('在工作与钱上', 'In work and money'),
  basis: t('算法', 'Worked out as'),
  close: t('关闭', 'Close'),
  ask: t('写一段解读', 'Get a reading'),
  topic: t('看哪方面', 'About'),
  question: t('你的问题（可留空）', 'Your question (optional)'),
  questionPh: t('例如：我适合换工作吗？', 'e.g. What kind of work suits me?'),
  go: t('解读', 'Read it'),
  again: t('重新解读', 'Read again'),
  reading: t('解读中…', 'Reading…'),
  noModel: t('未配置解读模型。上面的分项已是完整含义。', 'No reading model is configured. The sections above already hold the full meanings.'),
  writtenBy: t('由模型按上面的数字撰写；作为参考，不作定论。', 'Written by a model from the numbers above; a reference, not a verdict.'),
  aboutTitle: t('这是什么', 'What this is'),
  about: t('命运矩阵由 Natalia Ladini 于 2006 年创立，把出生日期加成 1 至 22 的数字，再借塔罗的 22 张大阿卡纳来解读。它不是古法，也没有科学依据，与八字互不相关；适合拿来想事情，不适合拿来做决定。',
    'Natalia Ladini created the Destiny Matrix in 2006. It adds a birth date up into numbers from 1 to 22 and reads them through the tarot’s major arcana. It is not ancient, has no scientific support and is unrelated to BaZi. Use it to think things over, not to decide them.'),
  numbering: t('编号用较早的马赛顺序：8 正义、11 力量、22 愚者，与塔罗页不同。', 'It uses the older Marseille numbering, 8 Justice, 11 Strength and 22 the Fool, which differs from the tarot page.'),
};

interface Person { readonly id: string; readonly name: string; readonly date: string }
type Open = { kind: 'section'; section: Section } | { kind: 'ages' };

export default function MatrixPage() {
  const [L, setLocale] = useLocale();
  const [me, setMe] = useState<string | null>(null);
  const [saved, setSaved] = useState<Person[]>([]);
  const [today, setToday] = useState<string | null>(null);
  const [who, setWho] = useState('me');
  const [otherDate, setOtherDate] = useState('');
  const [open, setOpen] = useState<Open | null>(null);

  // Client-only: the saved births and the date both come from the device.
  useEffect(() => {
    const mine = loadSelf();
    setMe(mine?.date ?? null);
    setSaved(SLOTS.flatMap((i) => {
      const p = loadPartnerAt(i);
      return p ? [{ id: `p${i}`, name: p.label?.trim() ?? '', date: p.date }] : [];
    }));
    setToday(localIso());
    if (!mine) setWho('other');
  }, []);

  const nameOf = (p: Person, i: number) => p.name || (saved.length > 1 ? `${S.person[L]} ${i + 1}` : S.person[L]);
  const validOther = parseDate(otherDate) !== null;
  const choices = [
    ...(me ? [{ id: 'me', name: S.me[L] }] : []),
    ...saved.flatMap((p, i) => [
      { id: p.id, name: nameOf(p, i) },
      ...(me ? [{ id: `${p.id}+me`, name: `${S.and[L]}${nameOf(p, i)}` }] : []),
    ]),
    { id: 'other', name: S.other[L] },
    ...(me && validOther ? [{ id: 'other+me', name: `${S.and[L]}${L === 'zh' ? '这个日期' : 'this date'}` }] : []),
  ];
  const pair = who.endsWith('+me');
  const base = who.replace('+me', '');
  const theirs = base === 'me' ? me : base === 'other' ? otherDate : saved.find((p) => p.id === base)?.date ?? null;

  const subject = useMemo<Subject | null>(() => {
    const d = parseDate(theirs);
    if (!d) return null;
    if (pair) {
      const mine = parseDate(me);
      return mine ? { matrix: pairMatrix(buildMatrix(mine), buildMatrix(d)), pair: true, age: null } : null;
    }
    const now = parseDate(today);
    const age = now ? ageOn(d, now) : null;
    return { matrix: buildMatrix(d), pair: false, age: age !== null && age >= 0 ? age : null };
  }, [theirs, pair, me, today]);
  const sections = useMemo(() => (subject ? sectionsOf(subject) : []), [subject]);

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

      {choices.length > 1 && (
        <div className="tabs wrap-tabs mx-who" role="group" aria-label={S.who[L]}>
          {choices.map((c) => (
            <button key={c.id} type="button" aria-pressed={who === c.id} onClick={() => setWho(c.id)}>{c.name}</button>
          ))}
        </div>
      )}
      {base === 'other' && (
        <div className="card mx-date">
          <label htmlFor="mxd">{S.date[L]}</label>
          <input id="mxd" type="date" value={otherDate} max="2100-12-31" min="1900-01-01"
            onChange={(e) => { setOtherDate(e.target.value); if (pair && !parseDate(e.target.value)) setWho('other'); }} />
          <p className="note">{validOther ? S.sameDay[L] : S.needDate[L]}</p>
        </div>
      )}

      {subject && (
        <>
          <Star matrix={subject.matrix} now={subject.age === null ? null : ringIndex(subject.age)} locale={L}
            label={S.title[L]} onPick={(k) => setOpen({ kind: 'section', section: nodeSection(subject.matrix, k, subject.pair) })} />
          <p className="note mx-hint">
            {S.hint[L]}{L === 'zh' ? '' : ' '}{pair ? S.pairHint[L] : subject.age !== null && S.hintNow[L]}
          </p>

          <section>
            <h2>{S.read[L]}</h2>
            <div className="areas">
              {sections.map((s) => {
                const lead = arcanum(s.items[s.lead]!.point.value);
                return (
                  <button key={s.key} type="button" className="area" onClick={() => setOpen({ kind: 'section', section: s })}>
                    <span className="area-head">
                      <span className="area-name">{s.title[L]}</span>
                      <span className="pill">{s.items.map((i) => i.point.value).join(' · ')}</span>
                    </span>
                    <span className="mx-lead">{lead.name[L]}</span>
                    <span className="area-line">{(s.key === 'tail' ? lead.shadow : s.lens === 'self' ? lead.gift : lead[s.lens])[L]}</span>
                  </button>
                );
              })}
            </div>
            {subject.age !== null && (
              <button type="button" className="linkish mx-ages-link" onClick={() => setOpen({ kind: 'ages' })}>{S.ages[L]}</button>
            )}
          </section>

          {/* Keyed so that a reading never outlives the chart it was about. */}
          <Reading key={`${who}|${theirs}|${L}`} date={pair ? me! : theirs!} partner={pair ? theirs : null}
            today={today} hasAge={subject.age !== null} L={L} />
        </>
      )}

      <section>
        <h2>{S.aboutTitle[L]}</h2>
        <p className="caveat">{S.about[L]}</p>
        <p className="caveat">{S.numbering[L]}</p>
      </section>

      <Sheet<Open> item={open} onClose={() => setOpen(null)} closeLabel={S.close[L]}
        title={(o) => (o.kind === 'ages' ? S.agesTitle[L] : o.section.title[L])}
        description={(o) => (o.kind === 'ages' ? S.agesNote[L] : o.section.about[L])}>
        {(o) => (o.kind === 'ages'
          ? subject && subject.age !== null && <Ages subject={subject} />
          : (
            <div className="mx-items">
              {o.section.items.map((i, k) => {
                const a = arcanum(i.point.value);
                const how = working(i.point);
                return (
                  <article key={k} className="mx-item">
                    <picture>
                      <source srcSet={`/tarot/${a.card}.avif`} type="image/avif" />
                      <img src={`/tarot/${a.card}.jpg`} alt="" width={72} height={124} decoding="async" />
                    </picture>
                    <div>
                      {o.section.items.length > 1 && <p className="mx-item-label">{i.label[L]}</p>}
                      <h3>{a.n} · {a.name[L]}</h3>
                      {o.section.lens !== 'self' && (
                        <p><b>{(o.section.lens === 'love' ? S.inLove : S.inWork)[L]}</b> {a[o.section.lens][L]}</p>
                      )}
                      <p><b>{S.best[L]}</b> {a.gift[L]}</p>
                      <p><b>{S.off[L]}</b> {a.shadow[L]}</p>
                      {how && <p className="mx-how">{S.basis[L]} {how}</p>}
                    </div>
                  </article>
                );
              })}
            </div>
          ))}
      </Sheet>
    </main>
  );
}

function Ages({ subject }: { subject: Subject }) {
  const ring = ageRing(subject.matrix);
  const here = ringIndex(subject.age!);
  const n = RING_YEARS.length;
  const round = Math.floor(subject.age! / 80) * 80;
  return (
    <div className="mx-ages">
      {ring.map((p, k) => (
        <div key={p.from} className={`${k === here ? 'is-now' : ''}${k % n === 0 ? ' is-corner' : ''}`} aria-current={k === here ? 'true' : undefined}>
          <small>{p.from + round}</small>{p.value}
        </div>
      ))}
    </div>
  );
}

function Reading({ date, partner, today, hasAge, L }: {
  date: string; partner: string | null; today: string | null; hasAge: boolean; L: 'zh' | 'en';
}) {
  const [topic, setTopic] = useState<MatrixTopic>('overview');
  const [question, setQuestion] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [source, setSource] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const next = useAbort();

  async function read() {
    const signal = next();
    setText(''); setSource(null); setError(null); setBusy(true);
    try {
      const res = await fetch('/api/matrix', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
        body: JSON.stringify({ date, partner, today, topic, question: question.trim(), locale: L }),
      });
      if (!res.ok || !res.body) { setError((await res.json().catch(() => ({}))).error ?? UI.errStreamCut[L]); return; }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = ''; let acc = ''; let ended = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const frames = buf.split('\n\n');
        buf = frames.pop() ?? '';
        for (const f of frames) {
          const ev = f.split('\n').find((l) => l.startsWith('event: '))?.slice(7).trim();
          const data = f.split('\n').find((l) => l.startsWith('data: '))?.slice(6);
          if (!ev || !data) continue;
          let d: Record<string, unknown>;
          try { d = JSON.parse(data); } catch { continue; }
          if (ev === 'delta') { acc += String(d['text'] ?? ''); setText(acc); }
          else if (ev === 'done') {
            ended = true;
            setSource(String(d['source'] ?? ''));
            if (typeof d['text'] === 'string' && d['text'].length > acc.length) { acc = d['text']; setText(acc); }
          } else if (ev === 'failed') { ended = true; setError(String(d['error'] ?? 'error')); }
        }
      }
      if (!ended) setError(UI.errStreamCut[L]);
    } catch { if (!signal.aborted) setError(UI.errStreamCut[L]); }
    finally { if (!signal.aborted) setBusy(false); }
  }

  return (
    <section>
      <h2>{S.ask[L]}</h2>
      <div className="card">
        <div className="tarot-ask-label">{S.topic[L]}</div>
        <div className="tabs wrap-tabs" role="group" aria-label={S.topic[L]}>
          {TOPICS.filter((k) => k !== 'now' || hasAge).map((k) => (
            <button key={k} type="button" aria-pressed={topic === k} onClick={() => setTopic(k)}>{TOPIC_LABEL[k][L]}</button>
          ))}
        </div>
        <label htmlFor="mxq">{S.question[L]}</label>
        <input id="mxq" type="text" maxLength={200} value={question} placeholder={S.questionPh[L]} onChange={(e) => setQuestion(e.target.value)} />
        <button type="button" className="mx-go" disabled={busy} onClick={read}>{busy ? S.reading[L] : text || error ? S.again[L] : S.go[L]}</button>
      </div>
      {(text || error || source === 'composed') && (
        <div className="card" aria-live="polite" aria-busy={busy}>
          {error && <p className="err" role="alert" style={{ marginTop: 0 }}>{error}</p>}
          {text.split(/\n{2,}/).filter(Boolean).map((para, i) => <p key={i} className="tarot-answer">{para}</p>)}
          {source === 'composed' && <p className="note" style={{ marginTop: 0 }}>{S.noModel[L]}</p>}
          {text && !busy && <p className="caveat">{S.writtenBy[L]}</p>}
        </div>
      )}
    </section>
  );
}
