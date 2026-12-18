'use client';

import { useEffect } from 'react';
import { worker } from '@/mocks/browser';

// Strict Mode에서 effect가 두 번 실행돼도 한 번만 시작하고, 준비가 끝난 뒤에만 화면을 연다.
let starting: Promise<unknown> | undefined;

// MSW 브라우저 worker 초기화 — next/dynamic ssr:false 로만 로드됨
export default function MSWInit({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    starting ??= worker.start({
      onUnhandledFrame({ frame, defaults }) {
        // 같은 오리진의 /api/v1/* 경로만 경고 — 외부 요청(telemetry 등)은 무시
        if ('request' in frame) {
          const url = new URL((frame.request as Request).url);
          if (url.origin === location.origin && url.pathname.startsWith('/api/v1/')) {
            defaults.warn();
          }
        }
      },
    });
    starting.then(onReady).catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
