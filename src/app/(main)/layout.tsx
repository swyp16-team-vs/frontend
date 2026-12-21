import type { ReactNode } from 'react';
import { GnbHeader } from '@/components/ui/gnb-header';

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <GnbHeader />
      {/* 카드가 화면 밖으로 나가면 안드로이드가 fixed 기준 폭을 넓혀 모달이 밀리므로 가로로 넘친 부분을 자른다. */}
      <div
        style={{
          paddingTop: 'calc(var(--size-nav) + var(--space-2) + env(safe-area-inset-top))',
          overflowX: 'clip',
        }}
      >
        {children}
      </div>
    </>
  );
}
