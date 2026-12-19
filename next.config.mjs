/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  headers() {
    return [
      {
        // The 78 card faces never change, so a phone keeps them for a year
        // instead of asking the server again on every draw. Replacing an
        // image means giving it a new file name.
        source: '/tarot/:file',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};
