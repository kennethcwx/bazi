import '@fontsource-variable/space-grotesk';
import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: '八字 · 星盘 · 塔罗',
  description: '可核对的八字排盘与姻缘、事业推断，加上西洋星盘与塔罗。',
  // Opened from the home screen, it runs full-screen under this name; the
  // manifest (app/manifest.ts) and icons (app/icon.png, app/apple-icon.png,
  // public/icons) carry the rest.
  appleWebApp: { title: '八字', capable: true, statusBarStyle: 'default' as const },
};

/**
 * `viewportFit: 'cover'` lets the layout reach under the iPhone notch and home
 * indicator; the padding that keeps content clear of them is in globals.css
 * via env(safe-area-inset-*). `themeColor` paints the browser chrome to match
 * the page in each theme, following the same system setting as the CSS.
 */
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover' as const,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f4f1' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1012' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hans">
      <body>{children}</body>
    </html>
  );
}
