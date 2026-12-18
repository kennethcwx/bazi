import type { MetadataRoute } from 'next';

/**
 * Lets the app be added to a home screen and open full-screen, like an
 * installed app. Served without the PIN (see proxy.ts): a phone fetches it
 * without the session cookie, and it reveals nothing about anyone.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '八字 · BaZi',
    short_name: '八字',
    description: 'Your BaZi chart and a daily read, worked out from the chart itself.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f4f4f1',
    theme_color: '#111111',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
