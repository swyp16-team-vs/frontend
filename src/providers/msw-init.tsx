'use client';

import { useEffect } from 'react';
import { worker } from '@/mocks/browser';

// 모듈 레벨 플래그 — React Strict Mode 이중 실행 방지
let started = false;

// MSW 브라우저 worker 초기화 — next/dynamic ssr:false 로만 로드됨
export default function MSWInit() {
  useEffect(() => {
    if (started) return;
    started = true;
    worker.start().catch(console.error);
  }, []);
  return null;
}
