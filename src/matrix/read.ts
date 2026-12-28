/**
 * From numbers to something readable: which points answer which question.
 *
 * The same sections drive the cards on the page and the facts handed to the
 * model, so a written reading cannot speak about a number the page does not
 * show. Schools name some positions differently; the ones here are those the
 * published guides agree on. The health table some charts add is left out:
 * a birth date is no basis for telling anyone about their body.
 */

import { t, type Locale, type LocalizedText } from '../i18n/text';
import { arcanum } from './arcana';
import { ageRing, ringIndex, type Matrix, type NodeKey, type Point } from './chart';

export type SectionKey = 'centre' | 'self' | 'talent' | 'love' | 'money' | 'tail' | 'purpose' | 'now';
export type MatrixTopic = 'overview' | 'love' | 'work' | 'purpose' | 'now';
export const TOPICS: readonly MatrixTopic[] = ['overview', 'love', 'work', 'purpose', 'now'];
export const TOPIC_LABEL: Record<MatrixTopic, LocalizedText> = {
  overview: t('整体', 'Overall'), love: t('感情', 'Love'), work: t('事业财运', 'Work'),
  purpose: t('方向', 'Direction'), now: t('这个年纪', 'This age'),
};

/** Which line of an arcanum fits the position. */
export type Lens = 'self' | 'love' | 'money';

export interface Item { readonly label: LocalizedText; readonly point: Point }
export interface Section {
  readonly key: SectionKey;
  readonly title: LocalizedText;
  readonly about: LocalizedText;
  readonly items: readonly Item[];
  /** Index of the number the card leads with. */
  readonly lead: number;
  readonly lens: Lens;
  readonly topics: readonly MatrixTopic[];
}

export interface Subject {
  readonly matrix: Matrix;
  /** Two people's charts added together. */
  readonly pair: boolean;
  /** Full years; null for a pair or a date still ahead. */
  readonly age: number | null;
}

export function sectionsOf({ matrix: { nodes: n, purposes: p }, pair, age }: Subject): Section[] {
  const matrix = { nodes: n, purposes: p };
  const you = (zh: string, en: string, pairZh: string, pairEn: string) => (pair ? t(pairZh, pairEn) : t(zh, en));
  const out: Section[] = [
    {
      key: 'centre', title: t('中心', 'Centre'), lead: 0, lens: 'self', topics: ['overview', 'purpose'],
      about: you('四个主点之和：最自在时的样子。', 'The four main points added together: who you are when most at ease.',
        '两人中心之和：这段关系围绕什么而成。', 'Both centres added together: what the relationship is built around.'),
      items: [{ label: t('中心', 'Centre'), point: n.centre }],
    },
    {
      key: 'self', title: you('第一印象', 'First impression', '相遇', 'How you meet'), lead: 0, lens: 'self', topics: ['overview'],
      about: you('出生日：别人先看到的你。', 'From the day: what people meet first.',
        '两人的日点之和：在一起时给人的感觉。', 'Both day points: how the two of you come across together.'),
      items: [{ label: t('日', 'Day'), point: n.day }],
    },
    {
      key: 'talent', title: you('天赋', 'Talents', '共同的长处', 'Shared strengths'), lead: 0, lens: 'self', topics: ['overview', 'work'],
      about: you('出生月起的一线：天生顺手的事。', 'The line down from the month: what comes naturally.',
        '两人月线之和：一起做会顺手的事。', 'Both month lines: what goes well when you do it together.'),
      items: [
        { label: t('月', 'Month'), point: n.month },
        { label: t('中段', 'Middle'), point: n.monthMid },
        { label: t('近中心', 'Near the centre'), point: n.monthIn },
      ],
    },
    {
      key: 'love', title: t('感情', 'Love'), lead: 1, lens: 'love', topics: ['love'],
      about: t('下方通往右侧的虚线，心形一段。起点是如何进入关系，中点是相处的主题，交点与财线共用。',
        'The heart end of the dotted line. The start is how a relationship begins, the middle is its theme, and the meeting point is shared with money.'),
      items: [
        { label: t('起点', 'Start'), point: n.rootIn },
        { label: t('中点', 'Middle'), point: n.love },
        { label: t('交点', 'Meeting point'), point: n.channel },
      ],
    },
    {
      key: 'money', title: t('事业与钱', 'Work'), lead: 1, lens: 'money', topics: ['work'],
      about: t('同一条虚线，$ 一段。起点是钱从哪里来，中点是适合的做法，交点与感情线共用。',
        'The $ end of the same line. The start is where money comes in, the middle is the way of working that suits, and the meeting point is shared with love.'),
      items: [
        { label: t('起点', 'Start'), point: n.yearIn },
        { label: t('中点', 'Middle'), point: n.money },
        { label: t('交点', 'Meeting point'), point: n.channel },
      ],
    },
    {
      key: 'tail', title: t('功课', 'Lessons'), lead: 2, lens: 'self', topics: ['overview', 'purpose'],
      about: t('下方一线，这套方法称为「业力尾」：容易重复的模式，多看失衡的一面。',
        'The line at the bottom, which the method calls the karmic tail: a pattern that tends to repeat, so read the out-of-balance side first.'),
      items: [
        { label: t('近中心', 'Near the centre'), point: n.rootIn },
        { label: t('中段', 'Middle'), point: n.rootMid },
        { label: t('底点', 'Bottom'), point: n.root },
      ],
    },
    {
      key: 'purpose', title: t('方向', 'Direction'), lead: age !== null && age >= 60 ? 2 : age !== null && age >= 40 ? 1 : 0,
      lens: 'self', topics: ['purpose'],
      about: you('人生三段各有主题：四十岁前为自己，四十到六十为他人，之后合二为一。',
        'A theme for each stretch of life: your own path until about 40, what you do for others from 40 to 60, then the two together.',
        '两人一起的三个主题：各自成长、对外的角色、两者合一。',
        'Three themes for the two of you: growing side by side, your role towards others, and the two together.'),
      items: [
        { label: t('个人（约至 40 岁）', 'Personal (to about 40)'), point: p.personal },
        { label: t('社会（约 40–60 岁）', 'Social (about 40–60)'), point: p.social },
        { label: t('精神（60 岁后）', 'Spiritual (after 60)'), point: p.spiritual },
      ].map((i, k) => (pair ? { ...i, label: [t('个人', 'Personal'), t('社会', 'Social'), t('精神', 'Spiritual')][k]! } : i)),
    },
  ];
  if (!pair && age !== null) {
    const ring = ageRing(matrix);
    const i = ringIndex(age);
    const now = ring[i]!;
    const next = ring[(i + 1) % ring.length]!;
    const at = (from: number) => from + Math.floor(age / 80) * 80;
    const nextFrom = at(next.from) + (i + 1 === ring.length ? 80 : 0);
    out.splice(1, 0, {
      key: 'now', title: t('这个年纪', 'This age'), lead: 0, lens: 'self', topics: ['now', 'overview'],
      about: t('外圈每一点对应一段年纪，走到哪一点，那一点就是眼下的主题。',
        'Each dot on the outer ring stands for an age; the one you have reached is the theme for now.'),
      items: [
        { label: t(`${at(now.from)} 岁起`, `From ${at(now.from)}`), point: { value: now.value, parts: [now.value] } },
        { label: t(`${nextFrom} 岁起`, `From ${nextFrom}`), point: { value: next.value, parts: [next.value] } },
      ],
    });
  }
  return out;
}

/* ---------- single points, for a tap on the chart ---------- */

const NODE_LABEL: Record<NodeKey, LocalizedText> = {
  day: t('日点', 'Day point'), month: t('月点', 'Month point'), year: t('年点', 'Year point'),
  root: t('底点', 'Bottom point'), centre: t('中心', 'Centre'),
  fatherTop: t('父系线 · 上', "Father's line, upper"), fatherLow: t('父系线 · 下', "Father's line, lower"),
  motherTop: t('母系线 · 上', "Mother's line, upper"), motherLow: t('母系线 · 下', "Mother's line, lower"),
  dayMid: t('日线 · 中段', 'Day line, middle'), dayIn: t('日线 · 近中心', 'Day line, near the centre'),
  dayHeart: t('日线 · 中心旁', 'Day line, beside the centre'),
  monthMid: t('月线 · 中段', 'Month line, middle'), monthIn: t('月线 · 近中心', 'Month line, near the centre'),
  monthHeart: t('月线 · 中心旁', 'Month line, beside the centre'),
  yearMid: t('年线 · 中段', 'Year line, middle'), yearIn: t('钱的起点', 'Where money starts'),
  rootMid: t('底线 · 中段', 'Bottom line, middle'), rootIn: t('感情的起点', 'Where love starts'),
  fatherTopMid: t('父系线 · 上，中段', "Father's line, upper middle"), fatherTopIn: t('父系线 · 上，近中心', "Father's line, upper inner"),
  motherTopMid: t('母系线 · 上，中段', "Mother's line, upper middle"), motherTopIn: t('母系线 · 上，近中心', "Mother's line, upper inner"),
  fatherLowMid: t('父系线 · 下，中段', "Father's line, lower middle"), fatherLowIn: t('父系线 · 下，近中心', "Father's line, lower inner"),
  motherLowMid: t('母系线 · 下，中段', "Mother's line, lower middle"), motherLowIn: t('母系线 · 下，近中心', "Mother's line, lower inner"),
  channel: t('感情与钱的交点', 'Where love and money meet'), money: t('财线中点', 'Middle of the money line'),
  love: t('感情线中点', 'Middle of the love line'),
};

const NODE_ABOUT: Partial<Record<NodeKey, LocalizedText>> = {
  day: t('出生日：性格，和别人先看到的一面。', 'From the day of birth: character, and what people meet first.'),
  month: t('出生月：天赋与直觉。', 'From the month: talents and intuition.'),
  year: t('出生年：与物质世界打交道的方式。', 'From the year: how you deal with the material world.'),
  root: t('日、月、年之和：这辈子主要的功课。', 'Day, month and year added together: the main lesson.'),
  centre: t('四个主点之和：最自在时的样子。', 'The four main points added together: who you are when most at ease.'),
  love: t('相处的主题。', 'The theme of being together.'),
  money: t('适合的工作方式。', 'The way of working that suits.'),
  channel: t('感情与钱互相影响的地方。', 'Where love and money affect each other.'),
  rootIn: t('如何进入一段关系；也是功课线的一部分。', 'How a relationship begins; also part of the lessons line.'),
  yearIn: t('钱从哪里来。', 'Where money comes in.'),
};
const LINE_ABOUT: readonly [RegExp, LocalizedText][] = [
  [/^father/, t('左上到右下的一线：从父亲那边的家人带来的。', "The line from top left to bottom right: what comes from your father's side.")],
  [/^mother/, t('右上到左下的一线：从母亲那边的家人带来的。', "The line from top right to bottom left: what comes from your mother's side.")],
  [/^day/, t('从日点走向中心：你怎样待自己，也怎样待孩子与父母。', 'From the day point to the centre: how you treat yourself, and children and parents.')],
  [/^month/, t('从月点走向中心：天赋怎样用出来。', 'From the month point to the centre: how talent gets used.')],
  [/^year/, t('从年点走向中心：物质生活怎样展开。', 'From the year point to the centre: how material life unfolds.')],
  [/^root/, t('底部的功课线：容易重复的模式。', 'The lessons line at the bottom: a pattern that tends to repeat.')],
];

export function nodeSection(m: Matrix, key: NodeKey, pair = false): Section {
  const lens: Lens = key === 'love' || key === 'rootIn' ? 'love' : key === 'money' || key === 'yearIn' ? 'money' : 'self';
  const own = NODE_ABOUT[key] ?? LINE_ABOUT.find(([re]) => re.test(key))![1];
  return {
    key: 'centre', title: NODE_LABEL[key], lead: 0, lens, topics: [],
    about: pair ? t(`${own.zh}此处为两人同一点相加。`, `${own.en} Here it is both people's point added together.`) : own,
    items: [{ label: NODE_LABEL[key], point: m.nodes[key] }],
  };
}
export const nodeLabel = (key: NodeKey) => NODE_LABEL[key];

/** "12 + 9 + 4 = 25 → 7", or null when the number was read straight off. */
export function working({ value, parts }: Point): string | null {
  const sum = parts.reduce((a, b) => a + b, 0);
  if (parts.length === 1 && sum === value) return null;
  const left = parts.length > 1 ? `${parts.join(' + ')} = ${sum}` : `${sum}`;
  return sum === value ? left : `${left} → ${value}`;
}

/* ---------- the narrator's brief ---------- */

/** The facts for one topic. The birth date itself is never included. */
export function matrixUserMessage(s: Subject, topic: MatrixTopic, question: string, locale: Locale): string {
  const zh = locale === 'zh';
  const blocks = sectionsOf(s).filter((x) => x.topics.includes(topic)).map((sec) => {
    const lines = sec.items.map((i) => {
      const a = arcanum(i.point.value);
      const extra = sec.lens === 'self' ? '' : zh ? `；此处：${a[sec.lens].zh}` : `; here: ${a[sec.lens].en}`;
      return zh
        ? `- ${i.label.zh}：${a.n} ${a.name.zh}——发挥时：${a.gift.zh}；失衡时：${a.shadow.zh}${extra}`
        : `- ${i.label.en}: ${a.n} ${a.name.en} — at its best: ${a.gift.en}; out of balance: ${a.shadow.en}${extra}`;
    });
    return `${zh ? '【' : '['}${sec.title[locale]}${zh ? '】' : ']'} ${sec.about[locale]}\n${lines.join('\n')}`;
  }).join('\n\n');
  const who = s.pair ? (zh ? '两人合盘' : 'two people together') : (zh ? '一个人' : 'one person');
  return zh
    ? `对象：${who}\n主题：${TOPIC_LABEL[topic].zh}\n问题：${question || '（未写，按主题解读）'}\n\n${blocks}`
    : `Subject: ${who}\nTopic: ${TOPIC_LABEL[topic].en}\nQuestion: ${question || '(none given; read the topic)'}\n\n${blocks}`;
}
