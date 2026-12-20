'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { canMeasure, consented, listenConsent, setConsent, syncTag } from '@/lib/analytics';

const off = () => false;
export function AnalyticsInit() {
  useEffect(() => {
    syncTag();
    return listenConsent(() => syncTag());
  }, []);
  return null;
}

export function AnalyticsChoice() {
  const available = useSyncExternalStore(listenConsent, canMeasure, off);
  const enabled = useSyncExternalStore(listenConsent, consented, off);
  if (!available) return null;
  return (
    <label>
      <input type="checkbox" checked={enabled} onChange={(e) => setConsent(e.target.checked)} />
      Google 애널리틱스에 이용 통계 제공 (선택)
    </label>
  );
}
