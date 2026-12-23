'use client';

import { useEffect } from 'react';

// 로컬 개발에서는 MSW의 서비스워커가 같은 범위를 쓰므로 배포 빌드에서만 등록한다.
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    // 등록하지 못해도 오프라인 안내만 없을 뿐 서비스는 그대로 쓸 수 있다.
    navigator.serviceWorker
      .register(new URL('../../lib/service-worker.js', import.meta.url), {
        scope: '/',
        updateViaCache: 'none',
      })
      .catch(() => {});
  }, []);
  return null;
}
