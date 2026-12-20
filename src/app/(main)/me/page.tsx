import { ServiceFooter } from '@/components/ui/service-footer';
import type { Metadata } from 'next';
import { MyPage } from '@/components/member/my-page';
import { Navigation } from '@/components/poll/navigation';

export const metadata: Metadata = { title: '마이', robots: { index: false } };

export default function MePage() {
  return (
    <main className="my-page">
      <h1 className="sr-only">마이</h1>
      <MyPage />
      <ServiceFooter />
      <Navigation active="마이" />
    </main>
  );
}
