import type { Metadata } from 'next';
import { CourtShell } from '@/components/poll/court/shell';
import { CourtEntry } from '@/components/poll/poll-jury';

export const instant = false;

export const metadata: Metadata = { title: '판결' };

// 판결 여부는 기기마다 달라 브라우저에서 사연을 고른다.
export default function CourtPage() {
  return (
    <CourtShell>
      <CourtEntry />
    </CourtShell>
  );
}
