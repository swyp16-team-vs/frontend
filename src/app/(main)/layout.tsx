import type { ReactNode } from 'react';
import { GnbHeader } from '@/components/ui/gnb-header';

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <GnbHeader />
      <div
        style={{ paddingTop: 'calc(var(--size-nav) + var(--space-2) + env(safe-area-inset-top))' }}
      >
        {children}
      </div>
    </>
  );
}
