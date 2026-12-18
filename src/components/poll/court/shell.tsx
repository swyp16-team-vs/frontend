import type { ReactNode } from 'react';
import { Navigation } from '../navigation';
import '../poll-browse.css';
import '../journey/journey.css';

// 판결 탭(/polls)과 사연 상세(/polls/{slug})의 바깥 틀.
// 상단 GNB 여백은 (main) 레이아웃이 주므로 최소 높이에서 그만큼 뺀다.
export function CourtShell({ children }: { children: ReactNode }) {
  return (
    <main className="poll-browse-shell journey service-journey flex min-h-[calc(100dvh-var(--size-nav)-var(--space-2)-env(safe-area-inset-top))]! flex-col bg-transparent! pt-0! pb-[calc(var(--size-nav)+var(--space-8)+env(safe-area-inset-bottom))]!">
      <h1 className="sr-only">사연 판결</h1>
      {children}
      <Navigation active="판결" />
    </main>
  );
}
