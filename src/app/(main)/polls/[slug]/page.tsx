export const instant = false;

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getPoll, getPollPreview } from '@/api/poll/server';
import { Navigation } from '@/components/poll/navigation';
import { PollJury, PollJuryLoader } from '@/components/poll/poll-jury';
import '@/components/poll/poll-browse.css';
import '@/components/poll/journey/journey.css';

export async function generateMetadata({ params }: PageProps<'/polls/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  try {
    const preview = await getPollPreview(slug);
    if (!preview) return { title: '사연 보기' };
    const description = preview.body.slice(0, 120);
    return {
      title: preview.title,
      description,
      openGraph: { title: preview.title, description },
    };
  } catch {
    return { title: '사연 보기' };
  }
}

// 체험판 판결 탭(/polls/new?practice=1)과 같은 판결 카드·결과 시트를 쓴다.
// 상단 GNB 여백은 (main) 레이아웃이 주므로 최소 높이에서 그만큼 뺀다.
export default function PollPage({ params }: PageProps<'/polls/[slug]'>) {
  return (
    <main className="poll-browse-shell journey service-journey flex min-h-[calc(100dvh-var(--size-nav)-var(--space-2)-env(safe-area-inset-top))]! flex-col bg-transparent! pt-0! pb-[calc(var(--size-nav)+var(--space-8)+env(safe-area-inset-bottom))]!">
      <h1 className="sr-only">사연 판결</h1>
      <Suspense fallback={<p role="status">사연을 불러오는 중이에요.</p>}>
        <PollContent params={params} />
      </Suspense>
      <Navigation active="판결" />
    </main>
  );
}

async function PollContent({ params }: Pick<PageProps<'/polls/[slug]'>, 'params'>) {
  const { slug } = await params;
  let poll;
  try {
    poll = await getPoll(slug);
  } catch {
    // 서버에서 못 받으면 브라우저에서 다시 받는다. 404는 아래에서 찾을 수 없음으로 처리한다.
    return <PollJuryLoader slug={slug} />;
  }

  if (!poll) notFound();

  // 다른 사연으로 넘어가면 고른 점수·열린 시트가 남지 않게 새로 그린다.
  return <PollJury key={poll.slug} poll={poll} />;
}
