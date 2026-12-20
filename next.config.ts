import { existsSync } from 'node:fs';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  env: {
    NEXT_PUBLIC_POLICIES_READY: String(
      ['terms', 'privacy'].every((name) => existsSync('public/legal/' + name + '.pdf')),
    ),
  },
  cacheComponents: true,
  partialPrefetching: true,
  // 백엔드가 로그인 뒤 돌려보낼 수 있는 사연 주소는 /polls/{slug}/result뿐이다.
  async redirects() {
    return [
      {
        source: '/polls/:slug/result',
        destination: '/polls/:slug?view=result',
        permanent: false,
      },
    ];
  },
  cacheLife: {
    feed: { stale: 30, revalidate: 60, expire: 300 },
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
