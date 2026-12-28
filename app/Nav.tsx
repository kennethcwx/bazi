'use client';

/**
 * Three destinations, organised by what the person wants rather than by
 * which system answers it: today, their chart, and everything else (星盘,
 * 塔罗). Plain links: each page is its own route with its own state.
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '../src/i18n/text';

const LINKS = [
  { href: '/', zh: '今日', en: 'Today', match: ['/', '/days'] },
  { href: '/chart', zh: '命盘', en: 'Chart', match: ['/chart'] },
  { href: '/explore', zh: '探索', en: 'Explore', match: ['/explore', '/horoscope', '/tarot', '/matrix'] },
] as const;

export default function Nav({ locale }: { locale: Locale }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label={locale === 'zh' ? '主导航' : 'Main'}>
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={(l.match as readonly string[]).includes(path) ? 'page' : undefined}
        >
          {l[locale]}
        </Link>
      ))}
    </nav>
  );
}
