/**
 * 流年: each year, read on the decade scale.
 *
 * The same reading as a decade and a month: the year's stem and branch
 * against 用神 / 忌神 / 闲神, then 合冲 with the natal chart. Using one scorer
 * for all three layers keeps a year from disagreeing with the months inside
 * it, or with the decade around it, for a reason a reader couldn't follow.
 * Only the label in the notes ('流年') differs.
 */

import { annualLuck } from '../../engine/chart';
import type { AnnualLuck, Chart } from '../../engine/types';
import type { LocalizedText } from '../../i18n/text';
import type { YongShenAnalysis } from '../yongshen';
import { scoreElementBase, scoreLuckRelations, verdictOf, type DecadeVerdict } from './career';

export interface YearOutlook extends AnnualLuck {
  readonly score: number;
  readonly verdict: DecadeVerdict;
  readonly notes: readonly LocalizedText[];
}

/** Score one 流年 that annualLuck has already produced. */
export function scoreYear(
  chart: Chart,
  yongShen: Pick<YongShenAnalysis, 'favourable' | 'unfavourable'>,
  year: AnnualLuck,
): YearOutlook {
  const fav = new Set(yongShen.favourable);
  const base = scoreElementBase(year.stem, year.branch, yongShen, '');
  const rel = scoreLuckRelations(chart, year.stem, year.branch, fav, '流年');
  const score = base.score + rel.delta;
  return {
    ...year,
    score,
    verdict: verdictOf(score),
    notes: [...base.notes, ...rel.notes],
  };
}

/** Score every 流年 from `fromYear` to `toYear` inclusive (立春-based years). */
export function scoreYears(
  chart: Chart,
  yongShen: Pick<YongShenAnalysis, 'favourable' | 'unfavourable'>,
  fromYear: number,
  toYear: number,
): YearOutlook[] {
  return annualLuck(chart, fromYear, toYear).map((y) => scoreYear(chart, yongShen, y));
}
