'use client';

import { isServer, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import dynamic from 'next/dynamic';
import { useState, type ReactNode } from 'react';
import { makeQueryClient } from '@/lib/query-client';
import type { QueryClient } from '@tanstack/react-query';

// ssr:false → SSR 번들에서 완전 제외, msw/browser가 서버에서 로드되지 않음
const MSWInit =
  process.env.NODE_ENV === 'development'
    ? dynamic(() => import('./msw-init'), { ssr: false })
    : null;

// 클라이언트: 모듈 레벨 싱글톤 (SSR에선 각 요청마다 새 인스턴스)
let browserClient: QueryClient | undefined;

function getQueryClient() {
  if (isServer) return makeQueryClient();
  return (browserClient ??= makeQueryClient());
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const client = getQueryClient();
  // 개발: MSW가 준비된 뒤에만 children 렌더링 / 운영: 즉시 true
  const [mswReady, setMswReady] = useState(MSWInit === null);

  return (
    <QueryClientProvider client={client}>
      {MSWInit && <MSWInit onReady={() => setMswReady(true)} />}
      {mswReady ? children : null}
      {process.env.NODE_ENV === 'development' && <ReactQueryDevtools />}
    </QueryClientProvider>
  );
}
