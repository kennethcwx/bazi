'use client';

/**
 * Everything that is not today or the 八字 chart: the western natal chart
 * and tarot. One tap to either, so moving them out of the tab bar costs a
 * single extra step and buys a bar organised around the daily habit.
 */

import Link from 'next/link';
import Nav from '../Nav';
import { useLocale, LangSwitch } from '../useLocale';

const ITEMS = [
  {
    href: '/horoscope',
    title: { zh: '星盘', en: 'Natal chart' },
    body: { zh: '西洋星盘、行运与合盘。', en: 'Western natal chart, transits and synastry.' },
  },
  {
    href: '/tarot',
    title: { zh: '塔罗', en: 'Tarot' },
    body: { zh: '抽牌问一件事。', en: 'Draw cards on one question.' },
  },
] as const;

export default function Explore() {
  const [locale, setLocale] = useLocale();
  return (
    <main className="wrap">
      <div className="head">
        <div>
          <h1>{locale === 'zh' ? '探索' : 'Explore'}</h1>
          <p className="sub">{locale === 'zh' ? '八字之外的两种看法。' : 'Two other ways of looking, beside BaZi.'}</p>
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
