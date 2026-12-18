import type { Metadata } from 'next';
import Link from 'next/link';
import { Gone } from '@/components/poll/gone';
import { Navigation } from '@/components/poll/navigation';
import MainLayout from './(main)/layout';

export const metadata: Metadata = { title: '페이지를 찾을 수 없어요' };

export default function NotFound() {
  return (
    <MainLayout>
      <main className="service-home">
        <Gone reason="page" as="h1">
          <Link className="ui-button ui-button-primary" href="/">
            목록으로 가기
          </Link>
        </Gone>
        <Navigation />
      </main>
    </MainLayout>
  );
}
