import type { MetadataRoute } from 'next';
import { env } from '@/env';
import { APP_BACKGROUND, appName } from '@/lib/pwa';

export default function manifest(): MetadataRoute.Manifest {
  const name = appName(env.NEXT_PUBLIC_SITE_URL);
  return {
    id: '/',
    name,
    short_name: name,
    description: '선택이 필요할 때, 익명의 배심원과 AI의 판결을 비교해 보세요.',
    lang: 'ko',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: APP_BACKGROUND.light,
    theme_color: APP_BACKGROUND.light,
    icons: [
      { src: '/icons/app-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/app-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/app-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
