/**
 * The 22 arcana as the Destiny Matrix reads them: a trait at its best and out
 * of balance, plus a line for the love and the work-and-money positions.
 *
 * Numbering differs from the tarot page on purpose. The matrix keeps the older
 * (Marseille) order, 8 Justice and 11 Strength, and counts the Fool as 22; the
 * Rider–Waite deck swaps 8 and 11 and starts the Fool at 0. `card` is the id of
 * the matching picture in that deck.
 */

import { t, type LocalizedText } from '../i18n/text';

export interface Arcanum {
  readonly n: number;
  readonly card: number;
  readonly name: LocalizedText;
  readonly gift: LocalizedText;
  readonly shadow: LocalizedText;
  readonly love: LocalizedText;
  readonly money: LocalizedText;
}

const a = (
  n: number, card: number, zh: string, en: string,
  giftZh: string, giftEn: string, shadowZh: string, shadowEn: string,
  loveZh: string, loveEn: string, moneyZh: string, moneyEn: string,
): Arcanum => ({
  n, card, name: t(zh, en), gift: t(giftZh, giftEn), shadow: t(shadowZh, shadowEn),
  love: t(loveZh, loveEn), money: t(moneyZh, moneyEn),
});

export const ARCANA: readonly Arcanum[] = [
  a(1, 1, '魔术师', 'The Magician',
    '主动、点子多，能把想法变成事', 'initiative and ideas, and the drive to turn them into something',
    '开头多收尾少，或靠嘴皮子带过', 'many starts and few finishes, or talking past the problem',
    '主动示好，喜欢能聊得来的人', 'makes the first move; needs someone to talk with',
    '靠自己开头的事、沟通和创意赚钱', 'earns by starting things, communicating and inventing'),
  a(2, 2, '女祭司', 'The High Priestess',
    '直觉准，听得多，守得住秘密', 'sharp intuition, good listening, discretion',
    '把话藏着，等别人自己猜到', 'holding things back and hoping others will guess',
    '慢热，需要信任才会打开', 'slow to open; trust comes before closeness',
    '适合分析、咨询、幕后的工作', 'suits analysis, advising and work behind the scenes'),
  a(3, 3, '皇后', 'The Empress',
    '会照顾人，能让事物长大，懂得享受', 'care, growth, and an eye for comfort and beauty',
    '管得太细，或用付出换控制', 'over-managing, or giving in order to steer',
    '用照顾和安稳的家表达爱', 'shows love through care and a settled home',
    '善于经营、带团队，把东西养大', 'good at running things and growing them over time'),
  a(4, 4, '皇帝', 'The Emperor',
    '有条理，扛得起责任，能拍板', 'order, responsibility and clear decisions',
    '固执，凡事要按自己的规矩', 'stubbornness; everything by their own rules',
    '可靠，但需要学会示弱', 'dependable, though being vulnerable takes practice',
    '适合管理与长期的结构性工作', 'suits management and building long-term structure'),
  a(5, 5, '教皇', 'The Hierophant',
    '爱学也会教，看重原则和家庭', 'learning, teaching, principles and family',
    '说教，或用对错压人', 'preaching, or using right and wrong as a weapon',
    '看重承诺与共同的价值观', 'wants commitment and shared values',
    '靠知识、专业资格和教人赚钱', 'earns through knowledge, credentials and teaching'),
  a(6, 6, '恋人', 'The Lovers',
    '亲和，懂得维系关系，有审美', 'warmth, connection and good taste',
    '怕被讨厌，难做决定', 'needing to be liked; putting off choices',
    '把感情放在前面，害怕冷淡', 'puts the relationship first and dislikes distance',
    '适合与人打交道、讲究美感的工作', 'suits work with people, or work that needs taste'),
  a(7, 7, '战车', 'The Chariot',
    '目标清楚，行动快，不怕阻力', 'clear goals, fast action, nerve',
    '闲不下来，把人当对手', 'never resting; treating people as rivals',
    '需要一起往前走的伴侣', 'needs a partner who is moving too',
    '有目标就有动力，适合开拓型工作', 'motivated by targets; suits work that breaks new ground'),
  a(8, 11, '正义', 'Justice',
    '公平，讲逻辑，看得出因果', 'fairness, logic, seeing cause and effect',
    '爱评判，对自己和别人都苛刻', 'judging, and being hard on self and others',
    '要平等，账要算得清楚', 'wants an equal footing and clear terms',
    '适合合同、规则、审核类的工作', 'suits contracts, rules, checking and balancing'),
  a(9, 9, '隐士', 'The Hermit',
    '能独处，想得深，肯钻研', 'depth, focus, comfort with being alone',
    '躲起来，不让人帮忙', 'withdrawing and refusing help',
    '需要空间，也要记得说出来', 'needs space, and needs to say so',
    '靠专精赚钱，不靠热闹', 'earns by mastering one thing, not by being seen'),
  a(10, 10, '命运之轮', 'Wheel of Fortune',
    '会抓时机，适应变化快', 'timing, luck and quick adjustment',
    '听天由命，或不停换方向', 'leaving it all to luck, or changing course too often',
    '需要轻松和新鲜感', 'needs lightness and some novelty',
    '收入有起伏，顺势时要留底', 'income comes in waves; keep a reserve from the good ones'),
  a(11, 8, '力量', 'Strength',
    '精力足，扛得久，心里有劲', 'energy, stamina and inner strength',
    '用力过猛，压着火不说', 'pushing too hard, or sitting on anger',
    '热烈，需要学会放轻', 'intense; gentleness is the thing to learn',
    '能做大量的事，要防过劳', 'can carry a big workload; overwork is the risk'),
  a(12, 12, '倒吊人', 'The Hanged Man',
    '会体谅人，看事情角度特别', 'empathy, service, an unusual angle on things',
    '牺牲太多，然后觉得委屈', 'giving too much, then feeling used',
    '付出多，要记得也开口要', 'gives a lot; has to ask for things too',
    '适合帮助人或创作的工作，价钱要讲清楚', 'suits helping or creative work; name the price first'),
  a(13, 13, '死神', 'Death',
    '放得下，能重新来过', 'letting go and starting again',
    '抓着旧的不放，或一下子全推倒', 'clinging to the old, or tearing everything down at once',
    '关系会经历几次更新', 'relationships go through real renewals',
    '适合转型、清理、改造类的工作', 'suits change work: turnarounds, clean-ups, redesigns'),
  a(14, 14, '节制', 'Temperance',
    '平衡，有耐心，能把不同的东西调在一起', 'balance, patience, blending different things',
    '忽冷忽热，或迟迟不表态', 'swinging between extremes, or never taking a side',
    '要平静，也要深度', 'wants calm, and wants it to go deep',
    '慢而稳，适合手艺和调和类的工作', 'slow and steady; suits craft and bringing sides together'),
  a(15, 15, '恶魔', 'The Devil',
    '有魅力，看得穿欲望，有野心', 'magnetism, ambition, seeing what people want',
    '执着、诱惑、想控制', 'fixation, temptation, control',
    '吸引力强，要分清爱与占有', 'strong attraction; love and possession need telling apart',
    '对钱敏感，会谈条件；底线要先定', 'sharp with money and deals; set the limits first'),
  a(16, 16, '高塔', 'The Tower',
    '敢拆掉行不通的，再重建', 'the nerve to take down what fails and rebuild it',
    '不等看清就拆，或怕变所以硬撑', 'breaking things too soon, or propping up what should go',
    '冲突之后能更真实，前提是肯谈', 'conflict can clear the air, if both will talk',
    '适合建造、修复、处理危机', 'suits building, repairing and handling crises'),
  a(17, 17, '星星', 'The Star',
    '有创意，让人看到希望', 'creativity, hope, being seen for a talent',
    '爱面子，或把才华藏起来', 'vanity, or hiding the talent',
    '理想化对方，要看清真人', 'tends to idealise; look at the actual person',
    '靠才华和曝光赚钱', 'earns through talent and visibility'),
  a(18, 18, '月亮', 'The Moon',
    '想象力强，感受细腻', 'imagination and fine-tuned feeling',
    '自己吓自己，往坏处想', 'worry; imagining the worst until it feels real',
    '需要安全感，猜之前先问', 'needs reassurance; ask before guessing',
    '适合需要想象和洞察人心的工作', 'suits work that needs imagination and reading people'),
  a(19, 19, '太阳', 'The Sun',
    '热情，大方，能带动别人', 'warmth, generosity, lifting a room',
    '要当主角，或突然没电', 'needing the spotlight, or burning out',
    '温暖大方，也需要被看见', 'warm and generous; needs to be noticed in return',
    '格局大，适合带头和面向大众', 'thinks big; suits leading and public-facing work'),
  a(20, 20, '审判', 'Judgement',
    '重视家人与根，直觉强，能唤醒别人', 'family ties, intuition, a sense of calling',
    '替家里背着旧账，或爱下定论', 'carrying old family matters, or passing verdicts',
    '家人的影响大，要划清界线', 'family has a strong say; draw the line together',
    '适合家族事业、传媒或帮人转变的工作', 'suits family business, media, or helping people change'),
  a(21, 21, '世界', 'The World',
    '眼界宽，包容，能把事情做完整', 'a wide view, tolerance, finishing the whole',
    '摊得太开，或关起门来', 'spreading too wide, or shutting the world out',
    '需要开放和彼此的自由', 'needs openness and room on both sides',
    '适合跨国、跨文化、大范围的工作', 'suits work across countries, cultures and big systems'),
  a(22, 0, '愚者', 'The Fool',
    '自由，轻松，敢走没人走的路', 'freedom, lightness, taking the untried path',
    '不负责任，或因为怕而不敢动', 'dodging responsibility, or being too scared to move',
    '要自由，也要给对方一个准话', 'needs freedom, and owes the other a clear answer',
    '不适合被管太紧；用简单的规则管钱', 'dislikes being boxed in; simple money rules help'),
];

export const arcanum = (n: number): Arcanum => ARCANA[n - 1]!;
