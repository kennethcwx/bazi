/**
 * Interface chrome.
 *
 * Only the strings the page frame needs. Everything with 命理 content in it
 * lives in the glossary or is authored alongside the finding that makes the
 * claim — a UI catalogue is the wrong place for domain language, because the
 * wording has to sit next to the reasoning it describes.
 */

import { t, type LocalizedText } from './text';

export const UI = {
  title: t('八字排盘', 'BaZi Chart'),
  tagline: t(
    '排盘可以核对，姻缘与事业两个主题的解读都附上推导依据。',
    'A chart you can check, and readings on relationships and career that show ' +
      'their working.',
  ),

  // form
  birthDate: t('出生日期（公历）', 'Date of birth'),
  birthTime: t('出生时间', 'Time of birth'),
  gender: t('性别', 'Gender'),
  male: t('男', 'Male'),
  female: t('女', 'Female'),
  chooseGender: t('请选择', 'Choose…'),
  birthPlace: t('出生地', 'Place of birth'),
  placeSearch: t('搜索城市／地区…', 'Search city or region…'),
  placeNoMatch: t('没有相符的城市。试试国家名，或邻近的大城市。',
    'No match. Try the country, or the nearest large city.'),
  knowTime: t('知道出生时辰', 'I know my birth time'),
  useTrueSolar: t('使用真太阳时（各派做法不同）', 'Use true solar time (schools differ)'),
  lateZiSameDay: t('夜子时：23 点后日柱不换日', 'Late 子 hour: keep the birth date\'s day pillar'),
  lateZiNote: t('23:00 至 24:00 出生，各派对日柱取当日还是次日说法不一。默认取次日；勾选则按夜子时取当日。只影响 23 点后（按真太阳时）出生的盘。',
    'For births from 23:00 to midnight, schools disagree on whether the day pillar is the birth date\'s or the next day\'s. The default is the next day; tick this for the 夜子时 rule. It only changes a chart born after 23:00 by solar time.'),
  cast: t('排盘', 'Cast chart'),
  casting: t('排盘中…', 'Casting…'),

  // sections
  pillars: t('四柱', 'The Four Pillars'),
  fetalOrigin: t('胎元', 'Conception pillar'),
  ownSign: t('命宫', 'Life Palace'),
  bodySign: t('身宫', 'Body Palace'),
  selfSeat: t('自坐', 'Self-seat'),
  basis: t('排盘依据', 'How this was cast'),
  balance: t('五行强弱', 'Element balance'),
  luck: t('大运', 'Luck pillars'),
  // 起运 is an elapsed span from birth; the age on a pillar is 虚岁 in the
  // year it is entered. Two scales, so the one shown here is named.
  luckAgeScale: t(
    '每步标示交运虚岁与年份；与「起运」的年月日不同尺度。',
    'Each pillar shows the 虚岁 age and calendar year it is entered — a '
      + 'different scale from the elapsed 起运 span above.',
  ),
  annual: t('流年', 'Annual pillars'),
  // The 流年 band shows the years of the 大运 currently in force (or the coming
  // decade if 起运 has not yet begun), so it reads as "this luck period, year
  // by year", the way a practitioner scans it.
  annualNote: t(
    '当前大运内逐年流年，每年标示虚岁、干支与十神；本年高亮。',
    'Each year of the luck pillar currently in force — 虚岁 age, 干支 and '
      + 'the Ten God it brings; the present year is highlighted.',
  ),
  annualNow: t('今年', 'this year'),
  monthly: t('流月', 'Monthly pillars'),
  monthlyNote: t(
    '本流年十二个月，自立春起按节令换月；与大运同一把尺：用神、忌神与合冲。本月高亮。',
    'The twelve months of the present 流年, each opening at its 节 (solar term), '
      + 'read on the same scale as the luck pillars — favourable elements and 合冲. '
      + 'The present month is highlighted.',
  ),
  monthlyNow: t('本月', 'this month'),
  reading: t('解读', 'Reading'),
  findings: t('已算出的结论', 'Computed findings'),

  // pillar labels
  yearPillar: t('年柱', 'Year'),
  monthPillar: t('月柱', 'Month'),
  dayPillar: t('日柱', 'Day'),
  hourPillar: t('时柱', 'Hour'),
  dayMaster: t('日主', 'Day Master'),
  timeUnknown: t('时辰未知', 'hour unknown'),
  void: t('空', 'void'),

  // basis card
  chartedAt: t('实际起盘时刻', 'Charted at'),

  // yongshen card
  favourable: t('用神', 'Favourable'),
  avoidLabel: t('忌', 'Against'),
  foeLabel: t('仇', 'Feeds it'),
  neutralLabel: t('闲', 'Neutral'),
  supporting: t('喜神', 'Supporting'),
  structureLens: t('格局法', 'Structure method'),
  lensNurtured: t('顺用', 'nurtured'),
  lensControlled: t('逆用', 'controlled'),
  lensWants: t('喜', 'wants'),
  lensFears: t('忌', 'fears'),
  lensAgree: t('与扶抑一致', 'agrees with the strength method'),
  lensPartial: t('与扶抑部分一致', 'partly agrees with the strength method'),
  lensDiffer: t('与扶抑不同 — 流派之别', 'differs from the strength method — a difference of school'),
  methodUsed: t('取用流派', 'Method'),
  whyThis: t('看推导过程', 'Show the working'),
  showEvidence: t('依据', 'Evidence'),
  basedOn: t('依据', 'Based on'),
  termsUsed: t('用语说明', 'Terms used here'),

  // tabs
  relationships: t('姻缘 · 婚姻', 'Relationships'),
  career: t('事业 · 财运', 'Career'),

  // reading
  generating: t('生成中', 'writing'),
  groundedOk: t('处引用均对应到已算出的结论', 'citations all resolve to computed findings'),
  groundedBadPrefix: t('处引用不在结论清单中：', 'citations are not in the findings list: '),
  noFindings: t('没有可报告的结论。', 'No findings to report.'),

  // confidence chips
  confHigh: t('确', 'firm'),
  confMedium: t('中', 'likely'),
  confLow: t('存疑', 'contested'),

  // forecast
  forecast: t('近期运势 · 感情', 'Short-range outlook'),
  headlineLabel: t('概要', 'At a glance'),
  trackYours: t('你', 'You'),
  trackTheirs: t('对方', 'Them'),
  trackBetween: t('两人之间', 'Between you'),
  jointHint: t('已记住对方生辰，重新排一次即可看两人对照。',
    "Partner details are remembered — run this again to see both of you side by side."),
  nothingInPlay: t('这一天没有牵动。', 'Nothing in play on this day.'),
  modeQuiet: t('平静', 'quiet'),
  modeClose: t('亲近', 'close'),
  modeStirred: t('牵动', 'stirred'),
  modeFriction: t('摩擦', 'friction'),
  modeApart: t('各自', 'apart'),
  formSteady: t('稳', 'steady'),
  formLow: t('低', 'low'),
  formSteadyLong: t('状态稳', 'on steady ground'),
  formLowLong: t('气短', 'running on less'),
  layerYear: t('流年', 'Year'),
  layerMonth: t('流月', 'Month'),
  stackedMark: t('叠', '+'),
  stackedHint: t('“叠”：这一天与流年或流月同向，比单看当天更重。', '“+”: the day runs the same way as the year or month it sits in — heavier than the day alone.'),
  dotOrder: t('每天三点依次为：你 · 对方 · 两人之间', 'The three dots on each day are: you · them · between you'),
  today: t('今', 'today'),
  hoursTitle: t('时辰', 'Hours of the day'),
  hourHarmony: t('合', 'harmony'),
  hourClash: t('冲', 'clash'),
  hoursGood: t('黄道吉时', 'Good hours (黄道)'),
  hoursAvoid: t('容易起冲突', 'Most abrasive'),
  hoursNone: t('这天没有特别顺的时辰', 'no hour stands out today'),

  // compatibility
  compatibility: t('合婚 · 两人对照', 'Compatibility'),
  // Shown under Career, where the two relationship-only sections are absent.
  underRelationships: t('近期运势与合婚在「姻缘 · 婚姻」下。', 'The short-range outlook and compatibility are under Relationships.'),
  goRelationships: t('查看', 'Show them'),
  addPartner: t('加入对方的生辰', "Add your partner's birth details"),
  addPartnerHint: t('两盘对照，看彼此补益与夫妻宫相合', 'Reads both charts against each other'),
  partnerName: t('称呼（可留空）', 'Name (optional)'),
  partnerNamePlaceholder: t('例如：阿明', 'e.g. Karin'),
  compare: t('对照', 'Compare'),
  comparePartner: t('对照对方的盘', "Compare with your partner's chart"),
  rememberedShort: t('已记住，仅存本机', 'remembered on this device'),
  theyGiveYou: t('对方补你', 'They supply you'),
  youGiveThem: t('你补对方', 'You supply them'),
  supplyExplainer: t(
    '这两个数字，是对方命局里你所需五行的占比，以及反过来的占比。' +
      '两人的补益少有对等，所以分开列。压成一个「匹配度」，就看不出补益往哪边走了。',
    'Each figure is how much of one chart is made of the elements the other ' +
      'needs. We keep them apart because the benefit is rarely equal, and one ' +
      'blended score would hide which direction it runs.',
  ),
  you: t('你', 'You'),
  them: t('对方', 'Them'),

  askPlaceholder: t('用自己的话问，例如：我适合去国外发展吗？', 'Ask in your own words, e.g. Should I move abroad for work?'),
  askButton: t('问', 'Ask'),

  // partner slots under 合婚
  partnerSlot: t('伴侣', 'Partner'),
  partnerEmptySlot: t('未填', 'empty'),

  // remembered data
  remembered: t('已记住这份生辰（仅存在本机）', 'Birth details remembered on this device only'),
  forget: t('清除', 'Forget'),
  change: t('更改', 'Change'),

  // narrator provenance
  writtenBy: t('本文由', 'Written by'),
  composedLabel: t('程序据结论直接组稿，未使用模型', 'composed from the findings in code, with no model'),
  modelHint: t('Gemini 与 Groq 都有免费额度。设定任一金钥，行文会更流畅。',
    'Gemini and Groq both have free tiers. Add either key for more fluent prose.'),

  // errors
  errConnect: t('无法连线，请稍后再试。', 'Could not connect. Try again shortly.'),
  errCast: t('排盘失败，请检查出生日期后再试。', 'Could not cast the chart. Check the date and try again.'),
  errReading: t('生成解读失败，请再点一次问题。', 'Could not generate the reading. Tap the question again.'),
  errStreamCut: t('连线中断，解读未完成。', 'The connection dropped; the reading is incomplete.'),

  // gate
  enterPin: t('请输入通行码', 'Enter passcode'),
  clear: t('清除', 'Clear'),
  verifying: t('验证中…', 'Checking…'),
  pinWrong: t('通行码不对。', 'Wrong passcode.'),
} as const satisfies Record<string, LocalizedText>;

export type UiKey = keyof typeof UI;
