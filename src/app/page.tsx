import Link from 'next/link';
import { journeyEnabled } from '@/components/poll/journey/enabled';
import { buildKakaoStartUrl } from '@/api/auth/api';
import { categorySchema } from '@/api/poll/schema';
import { LoginModal } from '@/components/auth/loginModal';
import { WelcomeModal } from '@/components/auth/welcomeModal';
import { PollFeed } from '@/components/poll/feed';
import { Suspense } from 'react';

export const instant = false;

export default function Home({
  searchParams,
}: {
  searchParams: Promise<{
    loginError?: string | string[];
    category?: string | string[];
    cursor?: string | string[];
  }>;
}) {
  return (
    <main className="poll-browse-shell">
      <header className="poll-browse-header">
        <strong className="poll-browse-brand">몇대몇</strong>
        <a className="poll-browse-link" href={buildKakaoStartUrl()}>
          로그인
        </a>
      </header>
      {journeyEnabled && (
        <nav className="poll-browse-filters" aria-label="개발용 미리보기">
          <Link href="/polls/new">사연 쓰기 연습</Link>
          <Link href="/polls/new?practice=1">판결 연습</Link>
        </nav>
      )}
      <Suspense fallback={<p role="status">사연을 불러오는 중이에요.</p>}>
        <FeedContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function FeedContent({ searchParams }: Pick<PageProps<'/'>, 'searchParams'>) {
  const { loginError, category, cursor } = await searchParams;
  const filter = categorySchema.safeParse(category);
  return (
    <>
      {typeof loginError === 'string' && <LoginModal error={loginError || null} />}
      <WelcomeModal />
      <Suspense fallback={<p role="status">사연을 불러오는 중이에요.</p>}>
        <PollFeed category={filter.data} cursor={typeof cursor === 'string' ? cursor : undefined} />
      </Suspense>
    </>
  );
}
