'use client';

import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { parsePointText } from '@/lib/points';
import './toast.css';

export const SHOW_MS = 2600;

export function ToastContent({ text }: { text: string }) {
  const point = parsePointText(text);
  if (!point) return text;
  return (
    <>
      <Image src="/icons/coin.svg" width={38} height={38} alt="" unoptimized />
      <b>{point.amount}</b> {point.reason && <small>{point.reason}</small>}
    </>
  );
}

// 모달이 열려 있으면 바깥은 inert라 읽히지 않는다. node는 열린 모달 안에 그린다.
export function useToast() {
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const show = useCallback(
    (text: string) => setToast((current) => ({ text, id: (current?.id ?? 0) + 1 })),
    [],
  );
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const node = (
    <div className="ui-toast-region" role="status">
      {toast && (
        <span key={toast.id} className="ui-toast">
          <ToastContent text={toast.text} />
        </span>
      )}
    </div>
  );
  return [show, node] as const;
}
