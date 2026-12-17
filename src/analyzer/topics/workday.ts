/**
 * 流日 through the work lens — one person, one day.
 *
 * Built on the same rule as the relationship reader (dayread.ts): only
 * structure scores. A day registers when it forms a relation with the career
 * palace or mirrors it; the ten god and the stars never lift a day out of
 * quiet, they only vote on WHAT a registering day is like. So most days stay
 * quiet, and a day that says something has a structural reason to.
 *
 *   palace    the 月柱 is read as the career palace. This is a school choice:
 *             the month pillar is the adult's working environment in most
 *             modern 八字 teaching (年祖上、月事业/父母、日配偶、时子女), and
 *             the code says so in the notes rather than hiding it.
 *   relation  六合/三合/半合/三会 with the month branch: things fit (backed).
 *             六冲: the day shakes the work up (shifting). 刑/害/破: friction.
 *   mirror    伏吟 (the day IS the month pillar): the same task comes back.
 *             天克地冲 on the month pillar: a heavy work day.
 *   ten god   正官 order and recognition, 七杀 pressure from above, 印 backing
 *             and approvals, 食神 work that shows, 伤官 restless with rules
 *             (伤官见官 when the chart has a visible 正官), 劫财 competition.
 *   stars     天乙贵人 help from someone senior, 文昌 writing and exams,
 *             驿马 travel and moves.
 */

import type { Chart, TenGod } from '../../engine/types';
import { t, type LocalizedText } from '../../i18n/text';
import { TEN_GOD } from '../../i18n/glossary';
import { controls, elementOfStem } from '../elements';
import {
  findRelations, isBranchRelation, natalPillars, RELATION_WEIGHT,
  type PositionedPillar, type RelationKind,
} from '../relations';
import { NOBLE, TRAVEL, WEN_CHANG } from '../shensha';
import { bandOf, dayTenGod, type Band, type TransitDay } from './dayread';

export type WorkMode = 'backed' | 'pressed' | 'shifting' | 'friction' | 'quiet';

export const WORK_MODE_LABEL: Record<WorkMode, LocalizedText> = {
  backed: t('顺', 'backed'),
  pressed: t('有压', 'pressed'),
  shifting: t('变动', 'shifting'),
  friction: t('摩擦', 'friction'),
  quiet: t('平', 'quiet'),
};

export interface WorkDay {
  readonly score: number;
  readonly band: Band;
  readonly mode: WorkMode;
  readonly notes: readonly LocalizedText[];
}

const PALACE: Partial<Record<RelationKind, { mode: WorkMode; text: (v: string) => LocalizedText }>> = {
  六合: { mode: 'backed', text: (v) => t(
    `流日${v}六合事业宫（月柱）——事情对得上，身边的人肯帮手，安排站得住`,
    `Six Harmony with your career palace, the month pillar (${v}) — things fit: the people you work with help, and arrangements hold`) },
  三合: { mode: 'backed', text: (v) => t(
    `流日与事业宫三合（${v}）——大家往一个方向用力，适合推进合作的事`,
    `Triple Harmony with your career palace (${v}) — everyone pulls the same way; good for pushing joint work forward`) },
  半合: { mode: 'backed', text: (v) => t(
    `流日${v}半合事业宫——比平日好配合，求人办事容易些`,
    `Half Harmony with your career palace (${v}) — easier to work with than usual; asking for things goes better`) },
  三会: { mode: 'backed', text: (v) => t(
    `流日与事业宫三会（${v}）——力量聚在一处，适合集中做一件大事`,
    `Directional Meeting with your career palace (${v}) — force gathers in one place; good for one big piece of work`) },
  六冲: { mode: 'shifting', text: (v) => t(
    `流日${v}冲事业宫——工作被打乱：计划改、有人调动、定好的事被重提`,
    `Clash on your career palace (${v}) — the working day gets shaken up: plans change, people move, a settled decision is reopened`) },
  相刑: { mode: 'friction', text: (v) => t(
    `流日${v}刑事业宫——规矩、责任和旧争议找上门；核对文件与条款`,
    `Punishment on your career palace (${v}) — rules, duties and old disputes come back; check the paperwork and the terms`) },
  自刑: { mode: 'friction', text: (v) => t(
    `事业宫自刑（${v}）——对自己比工作要求的更苛刻`,
    `Self-Punishment on your career palace (${v}) — harder on yourself than the work needs`) },
  相害: { mode: 'friction', text: (v) => t(
    `流日${v}害事业宫——暗里的阻力：交接漏掉、背后有话`,
    `Harm on your career palace (${v}) — quiet resistance: a dropped handover, something said behind backs`) },
  相破: { mode: 'friction', text: (v) => t(
    `流日${v}破事业宫——小事出岔：日程、交接、文件`,
    `Break on your career palace (${v}) — small things go wrong: a schedule, a handover, a file`) },
};

function tenGodNote(chart: Chart, god: TenGod): { mode: WorkMode | null; note: LocalizedText } {
  const name = TEN_GOD[god]!;
  const visibleOfficer = [chart.pillars.year, chart.pillars.month, chart.pillars.hour]
    .some((p) => p?.tenGod === '正官');
  switch (god) {
    case '正官': return { mode: 'backed', note: t(
      '流日透正官——讲规矩、讲名分，按程序做事会被看见',
      `${name.en} today — order and standing: doing things properly gets noticed`) };
    case '七杀': return { mode: 'pressed', note: t(
      '流日透七杀——上面压下来，期限咬人；接难事，别跟上司硬碰',
      `${name.en} today — pressure from above and deadlines that bite; take on the hard task, don't fight the boss`) };
    case '正印': return { mode: 'backed', note: t(
      '流日透正印——有人撑你：批文、审批、求助、学习都顺',
      `${name.en} today — backing: approvals, sign-offs, asking for help and learning go well`) };
    case '偏印': return { mode: null, note: t(
      '流日透偏印——适合独自钻研、想方案，不太适合团队配合',
      `${name.en} today — good for research and thinking alone, less so for teamwork`) };
    case '食神': return { mode: 'backed', note: t(
      '流日透食神——想法顺、做出来的东西好看：适合写、做、讲',
      `${name.en} today — ideas flow and work shows well: good for making, writing and presenting`) };
    case '伤官': return visibleOfficer
      ? { mode: 'friction', note: t(
          '流日透伤官，伤官见官——容易顶撞规矩或上司；话软一点说',
          `${name.en} today, against the Direct Officer in your chart (伤官见官) — quick to challenge rules or a superior; say it more gently`) }
      : { mode: 'shifting', note: t(
          '流日透伤官——不耐烦按部就班：适合出新点子，不适合听命令',
          `${name.en} today — restless with routine: good for new ideas, poor for taking orders`) };
    case '劫财': return { mode: 'pressed', note: t(
      '流日透劫财——有人跟你抢同一份功劳或预算',
      `${name.en} today — someone competes for the same credit or budget`) };
    case '比肩': return { mode: null, note: t(
      '流日透比肩——同事并肩，分工比单干顺',
      `${name.en} today — colleagues alongside you; splitting the work beats going alone`) };
    case '正财':
    case '偏财': return { mode: null, note: t(
      `流日透${god}——讲结果的一天：适合收尾、交付、开单`,
      `${name.en} today — results-minded: a day to close, deliver and invoice`) };
  }
}

function topMode(votes: Record<WorkMode, number>): WorkMode {
  let best: WorkMode = 'backed';
  for (const m of ['backed', 'pressed', 'shifting', 'friction'] as const) {
    if (votes[m] >= votes[best]) best = m;
  }
  return best;
}

/** Read one day for one person, through work. */
export function readWorkDay(chart: Chart, day: TransitDay): WorkDay {
  const notes: LocalizedText[] = [];
  const votes: Record<WorkMode, number> = { backed: 0, pressed: 0, shifting: 0, friction: 0, quiet: 0 };
  let score = 0;
  let clashesPalace = false;
  const month = chart.pillars.month;

  // 1. Relations to the career palace (月支), by kind. Scores.
  const withDay: PositionedPillar[] = [...natalPillars(chart), { position: '流日', stem: day.stem, branch: day.branch }];
  for (const r of findRelations(withDay)) {
    if (!r.positions.includes('流日') || !r.positions.includes('月柱') || !isBranchRelation(r)) continue;
    const weight = RELATION_WEIGHT[r.kind];
    const read = PALACE[r.kind];
    if (weight === 0 || !read) continue;
    score += weight;
    votes[read.mode] += weight;
    if (r.kind === '六冲') clashesPalace = true;
    notes.push(read.text(r.values.join('–')));
  }

  // 2. Mirror days on the month pillar. Score.
  if (day.stem === month.stem && day.branch === month.branch) {
    score += 2;
    votes.pressed += 2;
    notes.push(t(
      `流日${day.stem}${day.branch}与月柱伏吟——同一件事又回来，推不太动；耐心收尾`,
      `The day repeats your month pillar (伏吟, ${day.stem}${day.branch}) — the same task comes back and barely moves; finish rather than start`));
  } else if (clashesPalace) {
    const a = elementOfStem(day.stem);
    const b = month.stemElement;
    if (controls(a) === b || controls(b) === a) {
      score += 2;
      votes.shifting += 2;
      notes.push(t(
        `流日${day.stem}${day.branch}与月柱天克地冲——工作上的重日；别在这天辞职或签大约`,
        `Stem and branch both strike your month pillar (天克地冲, ${day.stem}${day.branch}) — a heavy work day; don't resign or sign anything large on it`));
    }
  }

  // 3. Ten god: colour, votes only.
  const tg = tenGodNote(chart, dayTenGod(chart, day.stem));
  if (tg.mode) votes[tg.mode] += 1;
  notes.push(tg.note);

  // 4. Work stars landing on the day: colour, votes only.
  const b = day.branch;
  if (NOBLE[chart.dayMaster]?.includes(b)) {
    votes.backed += 1;
    notes.push(t('流日逢天乙贵人——有位置高的人肯帮你，开口求助',
      'Nobleman star (天乙贵人) today — someone well placed is willing to help; ask'));
  }
  if (WEN_CHANG[chart.dayMaster] === b) {
    votes.backed += 1;
    notes.push(t('流日逢文昌——适合写作、考试、学新东西',
      'Academic star (文昌) today — good for writing, exams and learning'));
  }
  if (b === TRAVEL[chart.pillars.year.branch] || b === TRAVEL[chart.pillars.day.branch]) {
    votes.shifting += 1;
    notes.push(t('流日逢驿马——出差、外勤、换位置或改计划',
      'Travelling Horse (驿马) today — travel, field work, a change of desk or plan'));
  }

  const band = bandOf(score);
  return { score, band, mode: band === 'quiet' ? 'quiet' : topMode(votes), notes };
}
