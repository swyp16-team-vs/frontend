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
    worker.start().then(onReady).catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
