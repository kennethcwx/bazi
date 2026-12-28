'use client';

/**
 * Everything that is not today or the 八字 chart: the western natal chart,
 * tarot and the destiny matrix. One tap to each, so keeping them out of the
 * tab bar costs a single step and buys a bar organised around the daily habit.
 */

import Link from 'next/link';
import Nav from '../Nav';
import { useLocale, LangSwitch } from '../useLocale';

const ITEMS = [
  {
    href: '/horoscope',
    title: { zh: '星盘', en: 'Horoscope' },
    body: { zh: '以上升星座看每日与这个月，也有星盘图与合盘。', en: 'Daily and monthly readings by your rising sign, plus your natal chart.' },
  },
  {
    href: '/tarot',
    title: { zh: '塔罗', en: 'Tarot' },
    body: { zh: '抽牌问一件事。', en: 'Draw cards on one question.' },
  },
  {
    href: '/matrix',
    title: { zh: '命运矩阵', en: 'Destiny Matrix' },
    body: { zh: '出生日期算出的 22 张牌，也可两人合看。', en: 'A 22-card chart from a birth date, for one or two people.' },
  },
] as const;

export default function Explore() {
  const [locale, setLocale] = useLocale();
  return (
    <main className="wrap">
      <div className="head">
        <div>
          <h1>{locale === 'zh' ? '探索' : 'Explore'}</h1>
          <p className="sub">{locale === 'zh' ? '八字之外的三种看法。' : 'Three other ways of looking, beside BaZi.'}</p>
        </div>
        <LangSwitch locale={locale} onChange={setLocale} />
      </div>
      <div className="explore">
        {ITEMS.map((it) => (
          <Link key={it.href} href={it.href} className="area explore-item">
            <span className="area-name">{it.title[locale]}</span>
            <span className="area-line">{it.body[locale]}</span>
          </Link>
        ))}
      </div>
      <Nav locale={locale} />
    </main>
  );
}
