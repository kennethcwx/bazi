/**
 * 流日 through the money lens — one person, one day.
 *
 * Money has no palace of its own in 八字, so what scores here is structure
 * around the wealth star (财, the element the 日主 controls) rather than a
 * relation to one pillar. Three things lift a day out of quiet:
 *
 *   财透通根   the wealth element stands in BOTH the day's stem and branch:
 *              money is genuinely in play, not just named.
 *   群劫争财   the 日主's own element in both stem and branch: others draw on
 *              your money (shared costs, lending, splitting bills).
 *   冲开财库   the day clashes a natal branch that is the wealth element's
 *              storehouse (墓库): larger sums move. Schools disagree on which
 *              way, and the note says so.
 *
 * Whether money in play is within reach or a strain depends on whether
 * wealth is a favourable element for this chart (财旺身弱 when it is not).
 * The ten god and 禄神 are colour: they vote on the mode, never score.
 */

import type { Chart, Element, TenGod } from '../../engine/types';
import { t, type LocalizedText } from '../../i18n/text';
import { ELEMENT, TEN_GOD } from '../../i18n/glossary';
import { controls, elementOfBranch, elementOfStem } from '../elements';
import { PROSPERITY } from '../shensha';
import { bandOf, dayTenGod, type Band, type Favour, type TransitDay } from './dayread';

export type MoneyMode = 'within-reach' | 'earned' | 'spending' | 'moving' | 'quiet';

export const MONEY_MODE_LABEL: Record<MoneyMode, LocalizedText> = {
  'within-reach': t('可进', 'within reach'),
  earned: t('靠做', 'earned'),
  spending: t('出', 'spending'),
  moving: t('大动', 'moving'),
  quiet: t('平', 'quiet'),
};

export interface MoneyDay {
  readonly score: number;
  readonly band: Band;
  readonly mode: MoneyMode;
  readonly notes: readonly LocalizedText[];
  /** Whether wealth is one of this chart's favourable elements. */
  readonly wealthFavourable: boolean;
}

/** The 墓库 of each element. 土 is stored in 辰 with 水, the common rule. */
export const STOREHOUSE: Record<Element, string> = {
  木: '未', 火: '戌', 土: '辰', 金: '丑', 水: '辰',
};

const CLASH: Record<string, string> = {
  子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅',
  卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳',
};

function tenGodNote(god: TenGod, wealthFav: boolean): { mode: MoneyMode | null; note: LocalizedText } {
  const name = TEN_GOD[god]!;
  switch (god) {
    case '正财': return wealthFav
      ? { mode: 'within-reach', note: t('流日透正财——稳当的钱：工资、账款、收回欠款',
          `${name.en} today — steady money: wages, invoices, collecting what is owed`) }
      : { mode: 'spending', note: t('流日透正财，但财于你偏重——钱会过手，守住预算',
          `${name.en} today, but wealth weighs on your chart — money passes through; keep to the budget`) };
    case '偏财': return wealthFav
      ? { mode: 'within-reach', note: t('流日透偏财——副业、生意、意外之财有气，但是小数',
          `${name.en} today — side income, deals and windfalls are in the air, in small amounts`) }
      : { mode: 'spending', note: t('流日透偏财——手松的一天，冲动消费和投机偏多',
          `${name.en} today — an open-handed day; impulse spending and speculative bets run high`) };
    case '食神':
    case '伤官': return wealthFav
      ? { mode: 'earned', note: t(`流日透${god}，食伤生财——出力能换成钱：推销、提案、交付`,
          `${name.en} today, feeding wealth (食伤生财) — effort turns into money: sell, pitch, deliver`) }
      : { mode: null, note: t(`流日透${god}——做得多、赚得少，先把东西做好`,
          `${name.en} today — you produce more than you earn; get the work right first`) };
    case '比肩':
    case '劫财': return { mode: 'spending', note: t(`流日透${god}——为别人或跟别人花钱，容易多付`,
      `${name.en} today — spending with or for other people; easy to overpay`) };
    case '正官':
    case '七杀': return { mode: null, note: t(`流日透${god}——该付的要付：税、费用、到期款`,
      `${name.en} today — obligations: taxes, fees and payments that fall due`) };
    case '正印':
    case '偏印': return { mode: null, note: t(`流日透${god}——心思在计划和文书上，不在钱上`,
      `${name.en} today — your mind is on plans and paperwork, not money`) };
  }
}

function topMode(votes: Record<MoneyMode, number>): MoneyMode {
  let best: MoneyMode = 'within-reach';
  for (const m of ['within-reach', 'earned', 'spending', 'moving'] as const) {
    if (votes[m] >= votes[best]) best = m;
  }
  return best;
}

/** Read one day for one person, through money. */
export function readMoneyDay(chart: Chart, favour: Favour, day: TransitDay): MoneyDay {
  const notes: LocalizedText[] = [];
  const votes: Record<MoneyMode, number> = { 'within-reach': 0, earned: 0, spending: 0, moving: 0, quiet: 0 };
  let score = 0;
  const self = chart.dayMasterElement;
  const wealth = controls(self);
  const wealthFav = favour.favourable.includes(wealth);
  const se = elementOfStem(day.stem);
  const be = elementOfBranch(day.branch);
  const W = ELEMENT[wealth]!;

  // 1. 财透通根. Scores.
  if (se === wealth && be === wealth) {
    score += 2;
    votes[wealthFav ? 'within-reach' : 'spending'] += 2;
    notes.push(wealthFav
      ? t(`财星${W.zh}在流日干支皆透（财透通根）——钱真的在动，出手就够得着`,
          `Wealth (${W.en}) stands in both the day's stem and branch (财透通根) — money is genuinely in play and within reach if you act`)
      : t(`财星${W.zh}干支皆透，但你身弱财重（财旺身弱）——钱会动，接住它要付出更多；别为它硬撑`,
          `Wealth (${W.en}) stands in both stem and branch, but your chart is weak against it (财旺身弱) — money moves, and holding it costs more than usual; don't stretch to catch it`));
  }

  // 2. 群劫争财. Scores.
  if (se === self && be === self) {
    score += 2;
    votes.spending += 2;
    notes.push(t('流日干支皆是比劫（群劫争财）——别人在分你的钱：分摊、借贷、凑份子；今天别借出、别担保',
      'Your own element in both stem and branch (群劫争财) — others draw on your money: shared costs, loans, chipping in; don\'t lend or guarantee anything today'));
  }

  // 3. 冲开财库. Scores.
  const store = STOREHOUSE[wealth];
  const natalBranches = [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour]
    .filter((p) => p !== null).map((p) => p!.branch);
  if (natalBranches.includes(store) && CLASH[store] === day.branch) {
    score += 2;
    votes.moving += 2;
    notes.push(t(`流日${day.branch}冲开你的财库（${store}）——较大的钱会动：大笔开支、一笔进账或一张意外的账单；各派对方向说法不一`,
      `The day clashes open your wealth storehouse (${store}, 冲开财库) — larger sums move: a big purchase, a payout or an unexpected bill. Schools disagree on which way it goes`));
  }

  // 4. Ten god: colour.
  const tg = tenGodNote(dayTenGod(chart, day.stem), wealthFav);
  if (tg.mode) votes[tg.mode] += 1;
  notes.push(tg.note);

  // 5. 禄神: colour.
  if (PROSPERITY[chart.dayMaster] === day.branch) {
    votes['within-reach'] += 1;
    notes.push(t('流日逢禄——靠本事的稳定收入，工资、本职',
      'Prosperity star (禄) today — steady income from your own work: wages, the day job'));
  }

  const band = bandOf(score);
  return { score, band, mode: band === 'quiet' ? 'quiet' : topMode(votes), notes, wealthFavourable: wealthFav };
}
