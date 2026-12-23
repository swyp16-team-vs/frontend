import { AnalyticsInit } from '@/components/ui/analytics-choice';
import type { Metadata, Viewport } from 'next';
import { Archivo_Black } from 'next/font/google';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';
import { env } from '@/env';
import { PointNotifications } from '@/components/member/point-notifications';
import { ServiceWorker } from '@/components/pwa/service-worker';
import { APP_BACKGROUND, appName } from '@/lib/pwa';
import { QueryProvider } from '@/providers/query-provider';

const archivoBlack = Archivo_Black({
  weight: '400',
  subsets: ['latin'],
  variable: '--loaded-archivo-black',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { template: '%s | 몇대몇', default: '몇대몇' },
  description: '선택이 필요할 때, 익명의 배심원과 AI의 판결을 비교해 보세요.',
  openGraph: {
    siteName: '몇대몇',
    description: '선택이 필요할 때, 익명의 배심원과 AI의 판결을 비교해 보세요.',
    images: ['/judgevs.jpg'],
  },
  twitter: { card: 'summary_large_image', images: ['/judgevs.jpg'] },
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  appleWebApp: { title: appName(env.NEXT_PUBLIC_SITE_URL), statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  // 이 값이 있어야 iOS에서 env(safe-area-inset-*)가 0이 아닌 실제 여백이 된다.
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: APP_BACKGROUND.light },
    { media: '(prefers-color-scheme: dark)', color: APP_BACKGROUND.dark },
  ],
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="ko"
      className={`h-full antialiased ${archivoBlack.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("theme");if(t)document.documentElement.setAttribute("data-theme",t);else if(window.matchMedia("(prefers-color-scheme:dark)").matches)document.documentElement.setAttribute("data-theme","dark")}catch(e){}})()`,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col">
        <QueryProvider>
          <div className="status-bar-edge" aria-hidden="true" />
          {children}
          <PointNotifications />
          <AnalyticsInit />
          <ServiceWorker />
        </QueryProvider>
      </body>
    </html>
  );
}
