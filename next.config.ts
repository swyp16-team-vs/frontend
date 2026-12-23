import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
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
  // 서비스워커는 배포해도 주소가 같다. 브라우저와 CDN이 예전 파일을 보관하지 않게 한다.
  async headers() {
    return ['/_next/static/service-worker/:path*', '/offline.html'].map((source) => ({
      source,
      headers: [{ key: 'Cache-Control', value: 'no-store' }],
    }));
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
