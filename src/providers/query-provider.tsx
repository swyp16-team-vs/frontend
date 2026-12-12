'use client';

import { isServer, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useEffect, type ReactNode } from 'react';
import { makeQueryClient } from '@/lib/query-client';
import type { QueryClient } from '@tanstack/react-query';

// 클라이언트: 모듈 레벨 싱글톤 (SSR에선 각 요청마다 새 인스턴스)
let browserClient: QueryClient | undefined;

function getQueryClient() {
  if (isServer) return makeQueryClient();
  return (browserClient ??= makeQueryClient());
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const client = getQueryClient();

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    // 브라우저 MSW worker 시작 (개발 모드에서만)
    import('@/mocks/browser').then(({ worker }) => worker.start());
  }, []);

  return (
    <QueryClientProvider client={client}>
      {children}
      {process.env.NODE_ENV === 'development' && <ReactQueryDevtools />}
    </QueryClientProvider>
  );
}
