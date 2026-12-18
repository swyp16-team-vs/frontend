import type { Metadata } from 'next';
import { MyPolls } from '@/components/member/my-polls';
import { Navigation } from '@/components/poll/navigation';

export const metadata: Metadata = { title: '내 사연', robots: { index: false } };

export default function MyPollsPage() {
  return (
    <main className="my-page">
      <MyPolls />
      <Navigation active="마이" />
    </main>
  );
}
