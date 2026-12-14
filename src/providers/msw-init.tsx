'use client';

import { useEffect } from 'react';
import { worker } from '@/mocks/browser';

// 모듈 레벨 플래그 — React Strict Mode 이중 실행 방지
let started = false;

// MSW 브라우저 worker 초기화 — next/dynamic ssr:false 로만 로드됨
export default function MSWInit({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    if (started) {
      onReady();
      return;
    }
    started = true;
    worker
      .start({
        onUnhandledFrame({ frame, defaults }) {
          // 같은 오리진의 /api/v1/* 경로만 경고 — 외부 요청(telemetry 등)은 무시
          if ('request' in frame) {
            const url = new URL((frame.request as Request).url);
            if (url.origin === location.origin && url.pathname.startsWith('/api/v1/')) {
              defaults.warn();
            }
          }
        },
      })
      .then(onReady)
      .catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
