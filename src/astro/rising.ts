/**
 * 上升星座 — the chart read from the rising sign.
 *
 * This is how a horoscope column is written: the rising sign is the first
 * house, the next sign the second, and a planet speaks about whichever house
 * it is crossing. The Moon changes house every two or three days, so it gives
 * the day its theme; the Sun, Mercury, Venus and Mars stay for weeks and give
 * the month its background. A planet aspecting the rising degree itself is
 * noted as well.
 *
 * Rulers are the traditional seven, which go with whole-sign houses: Scorpio
 * is Mars, Aquarius Saturn, Pisces Jupiter.
 *
 * The rising sign is the main reading, but the same count can start from the
 * Sun, the Moon or any other sign, so every reading takes a `Lead`. Without a
 * birth time there is no rising sign, and the Sun sign stands in.
 */

import { t, type LocalizedText } from '../i18n/text';
import { longitude, PLANETS, SIGNS, type AspectKind, type NatalChart, type PlanetKey } from './natal';
import { ASC, HOUSE, MOON, ordinal, SUN } from './readings';
import { ANGLES, ASPECT_NAME, BRINGS, ORB, TONE, type Tone } from './transits';

const DAY = 86_400_000;
const signAt = (key: PlanetKey, ms: number) => Math.floor((((longitude(key, new Date(ms)) % 360) + 360) % 360) / 30);
const pname = (k: PlanetKey) => PLANETS.find((p) => p.key === k)!.name;

export const risingSign = (c: NatalChart): number | null => (c.ascendant === null ? null : Math.floor(c.ascendant / 30));

/** Which sign counts as the first house, and why. */
export interface Lead { readonly kind: 'rising' | 'sun' | 'moon' | 'other'; readonly sign: number }

/** Resolve a request ('rising', 'sun', 'moon' or a sign 0–11); anything else means rising. */
export function leadOf(c: NatalChart, as?: unknown): Lead {
  const sun = c.planets.find((p) => p.key === 'Sun')!.sign;
  if (as === 'sun') return { kind: 'sun', sign: sun };
  if (as === 'moon') return { kind: 'moon', sign: c.planets.find((p) => p.key === 'Moon')!.sign };
  if (typeof as === 'number' && Number.isInteger(as) && as >= 0 && as < 12) return { kind: 'other', sign: as };
  const rising = risingSign(c);
  return rising === null ? { kind: 'sun', sign: sun } : { kind: 'rising', sign: rising };
}

const houseFrom = (rising: number, sign: number) => ((sign - rising + 12) % 12) + 1;

/* ---------- who you are, from the rising sign ---------- */

const RULER: readonly PlanetKey[] = [
  'Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter',
];

const WAY: readonly LocalizedText[] = [
  t('遇事先动，再边做边改。你在有挑战、能自己作主的时候最有精神。', 'You act first and adjust on the way. A challenge you can own brings out your best.'),
  t('你按自己的步子来，看得见、摸得着的东西才算数。定下来之后很难被带偏。', 'You go at your own pace and trust what you can see and touch. Once settled, you are hard to pull off course.'),
  t('你靠问、靠聊来认识世界，几件事同时进行反而舒服。', 'You learn the world by asking and talking, and are happiest with a few things going at once.'),
  t('你先感觉气氛，再决定要不要走近。熟了之后，你会把人照顾得很好。', 'You sense the mood before you step in. Once people are close, you look after them well.'),
  t('你带着热度进场，喜欢把事情做得漂亮，也愿意替别人撑场面。', 'You bring warmth into a room, like doing things with style, and will stand up for others.'),
  t('你先看哪里可以改进。把事情理顺、帮上忙，会让你安心。', 'You notice what could work better. Putting things in order and being useful settles you.'),
  t('你先看对方，再找一个大家都过得去的做法。与人搭档时你最顺。', 'You look at the other person first and find a way that suits both. You do best with a partner.'),
  t('你不急着表态，先把底细看清楚。一旦认定，就投入到底。', 'You hold back until you have seen what is underneath. Once decided, you commit fully.'),
  t('你往远处看，相信总有办法。换个地方、学点新的，马上有精神。', 'You look to the horizon and assume there is a way. A new place or subject revives you.'),
  t('你先掂量清楚再承担，答应了就会做到。越往后越从容。', 'You weigh things up, then carry them through. Life tends to get easier as you go.'),
  t('你习惯退一步看全局，不爱照旧例。你需要自己的空间和一群聊得来的人。', 'You step back to see the whole and dislike doing things because they were always done. You need space, and a few like minds.'),
  t('你凭感觉走，容易体会别人的处境。想象力是你的长处。', 'You go by feel and pick up what others are going through. Imagination is your strength.'),
];

const WATCH: readonly LocalizedText[] = [
  t('急着开始，容易漏听别人的话。', 'Rushing in, and missing what others said.'),
  t('因为熟悉而留太久。', 'Staying too long because it is familiar.'),
  t('分心，把话说在想清楚之前。', 'Scattering, or speaking before the thought is finished.'),
  t('缩回壳里，等别人来猜。', 'Pulling into the shell and waiting to be asked.'),
  t('把没有掌声当成被否定。', 'Taking a lack of applause as a no.'),
  t('挑剔自己，做到完美才肯交出去。', 'Picking at yourself, and holding work back until it is perfect.'),
  t('为了和气，把自己的意思咽下去。', 'Swallowing your own view to keep the peace.'),
  t('藏得太深，别人不知道你需要什么。', 'Hiding so well that nobody knows what you need.'),
  t('答应太多，细节没人收尾。', 'Promising too much and leaving the details.'),
  t('把所有责任都揽在身上。', 'Taking every responsibility on yourself.'),
  t('用道理隔开感受，显得疏远。', 'Reasoning feelings away, and seeming distant.'),
  t('界线不清，替别人扛了情绪。', 'Loose boundaries, and carrying moods that are not yours.'),
];

export interface Profile {
  readonly lead: Lead;
  readonly way: LocalizedText;
  /** Only a rising sign has a first impression and a pitfall of its own here. */
  readonly impression: LocalizedText | null;
  readonly watch: LocalizedText | null;
  /** The ruling planet's own place; only for the person's real rising sign. */
  readonly ruler: LocalizedText | null;
}

export function readProfile(c: NatalChart, lead: Lead): Profile {
  const { kind, sign } = lead;
  const none = { impression: null, watch: null, ruler: null };
  if (kind === 'sun') return { lead, way: SUN[sign]!, ...none };
  if (kind === 'moon') return { lead, way: MOON[sign]!, ...none };
  const own = { lead, way: WAY[sign]!, impression: ASC[sign]!, watch: WATCH[sign]! };
  if (kind === 'other') return { ...own, ruler: null };
  const ruler = RULER[sign]!;
  const p = c.planets.find((x) => x.key === ruler)!;
  const house = p.house!;
  const [n, s, h] = [pname(ruler), SIGNS[p.sign]!, HOUSE[house - 1]!];
  return {
    ...own,
    ruler: t(
      `上升${SIGNS[sign]!.zh.replace('座', '')}由${n.zh}主管，它落在你的第${house}宫（${s.zh}）：你的精力常常绕着${h.zh}走。`,
      `${SIGNS[sign]!.en} rising is ruled by the ${n.en}, which sits in your ${ordinal(house)} house (${s.en}): much of your energy goes towards ${h.en}.`
        .replace(/the (Mercury|Venus|Mars|Jupiter|Saturn)/, '$1'),
    ),
  };
}

/* ---------- the day, from the Moon's house ---------- */

/** One word per house, short enough for a calendar cell. */
export const HOUSE_WORD: readonly LocalizedText[] = [
  t('自己', 'Self'), t('钱', 'Money'), t('沟通', 'Talk'), t('家', 'Home'), t('玩乐', 'Play'), t('日常', 'Tasks'),
  t('伴侣', 'Pair'), t('深交', 'Trust'), t('远方', 'Travel'), t('事业', 'Career'), t('朋友', 'Social'), t('休息', 'Rest'),
];

const MOON_DAY: readonly LocalizedText[] = [
  t('月亮走到你自己的宫位：情绪写在脸上，别人也更注意你。先做一件为自己的事。', 'The Moon is in your own house: your mood shows and people notice you. Do one thing for yourself first.'),
  t('心思在钱和踏实感上。适合对账、整理，买东西先放一晚。', 'Your mind is on money and feeling secure. Good for checking accounts; sleep on any purchase.'),
  t('消息多、话多、短程走动多。适合把拖着的那通电话打了。', 'Messages, chat and short trips. A day to make the call you have been putting off.'),
  t('想待在家里，或惦记家人。留一个安静的晚上。', 'Home and family pull at you. Keep the evening quiet.'),
  t('心情较轻，适合约会、创作和玩。把想做的排进来，不只排该做的。', 'A lighter mood that suits dates, making things and play. Plan something you want to do, not only what you should.'),
  t('适合处理琐事、理顺流程。一次清一件，也别忘了吃饭休息。', 'A day for chores and sorting out how things run. Clear one at a time, and take your breaks.'),
  t('重点在一对一：伴侣、搭档、客户。先听完再给意见。', 'It is about one other person: a partner, a colleague, a client. Hear them out before you answer.'),
  t('情绪较深，也容易碰到共同的钱或信任的话题。小事不必追到底。', 'Feelings run deeper, and trust or shared money may come up. Not every small thing needs digging into.'),
  t('想出去走走，或学点新的。换个环境，看法会跟着变。', 'You want to go somewhere or learn something. A change of scene changes the view.'),
  t('做的事会被看见。适合交成果、谈工作，说话留点分寸。', 'What you do gets seen. Good for showing work and talking shop; choose your words.'),
  t('适合见朋友、参加群体活动，也适合聊接下来想做什么。', 'A day for friends and groups, and for talking about what you want next.'),
  t('需要退一步。少排事、早点睡，决定过两三天再做。', 'Time to step back. Plan less, sleep early, and leave decisions for a couple of days.'),
];

const TOUCH: Record<Tone, (b: LocalizedText) => LocalizedText> = {
  flow: (b) => t(`${b.zh}顺着你的样子走，别人容易接受你。`, `You carry ${b.en} easily; people respond well.`),
  strain: (b) => t(`${b.zh}与你给人的感觉有点拧，回应前先慢一拍。`, `You may wear ${b.en} awkwardly; take a beat before you respond.`),
  fuse: (b) => t(`${b.zh}直接写在你身上，别人一眼就看到。`, `People see ${b.en} in you before anything else.`),
};

const WHOSE: Record<Lead['kind'], LocalizedText> = {
  rising: t('上升', 'your rising sign, '), sun: t('太阳', 'your Sun sign, '), moon: t('月亮', 'your Moon sign, '), other: t('', ''),
};

export interface LeadDay {
  readonly house: number;
  readonly word: LocalizedText;
  readonly text: LocalizedText;
  readonly source: LocalizedText;
  /** The tightest planet aspecting the rising degree that day, if any. */
  readonly touch: { readonly text: LocalizedText; readonly source: LocalizedText } | null;
}

export function readLeadDay(c: NatalChart, ms: number, lead: Lead): LeadDay {
  const moon = signAt('Moon', ms);
  const house = houseFrom(lead.sign, moon);

  let best: { key: PlanetKey; kind: AspectKind; tightness: number } | null = null;
  // Only the real rising degree can be aspected; a sign on its own has none.
  if (lead.kind === 'rising') for (const { key } of PLANETS) {
    const sep = Math.abs(((longitude(key, new Date(ms)) - c.ascendant! + 540) % 360) - 180);
    for (const kind of Object.keys(ANGLES) as AspectKind[]) {
      const tightness = Math.abs(sep - ANGLES[kind]) / ORB[key];
      if (tightness <= 1 && (!best || tightness < best.tightness)) best = { key, kind, tightness };
    }
  }
  const [r, m] = [SIGNS[lead.sign]!, SIGNS[moon]!];
  return {
    house, word: HOUSE_WORD[house - 1]!, text: MOON_DAY[house - 1]!,
    source: t(`月亮在${m.zh}，从${WHOSE[lead.kind].zh}${r.zh}数起是第${house}宫`, `Moon in ${m.en}, your ${ordinal(house)} house counting from ${WHOSE[lead.kind].en}${r.en}`),
    touch: best && {
      text: TOUCH[TONE[best.kind]](BRINGS[best.key]),
      source: t(`${pname(best.key).zh}${ASPECT_NAME[best.kind].zh}上升点`, `${pname(best.key).en} ${ASPECT_NAME[best.kind].en} your rising degree`),
    },
  };
}

/* ---------- the weeks around it ---------- */

const SEASON: readonly { key: PlanetKey; does: LocalizedText }[] = [
  { key: 'Sun', does: t('重心在', 'Your attention goes to') },
  { key: 'Venus', does: t('顺心和好感多在', 'Ease and affection show up in') },
  { key: 'Mars', does: t('力气和摩擦都在', 'Your energy, and any friction, goes into') },
  { key: 'Mercury', does: t('谈的、想的多半是', 'Talk and plans centre on') },
];

export interface SeasonLine {
  readonly key: PlanetKey;
  readonly sign: number;
  readonly house: number;
  readonly text: LocalizedText;
  /** Days from `ms` until it changes sign; null if beyond the search. */
  readonly daysLeft: number | null;
}

export function readSeason(ms: number, lead: Lead): SeasonLine[] {
  return SEASON.map(({ key, does }) => {
    const sign = signAt(key, ms);
    const house = houseFrom(lead.sign, sign);
    let daysLeft: number | null = null;
    // Mars can stay in one sign for over half a year when it turns retrograde.
    for (let d = 1; d <= 260; d++) if (signAt(key, ms + d * DAY) !== sign) { daysLeft = d; break; }
    const h = HOUSE[house - 1]!;
    return { key, sign, house, daysLeft, text: t(`${does.zh}${h.zh}。`, `${does.en} ${h.en}.`) };
  });
}
