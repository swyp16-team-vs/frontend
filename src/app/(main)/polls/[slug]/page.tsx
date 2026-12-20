export const instant = false;

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { getPoll, getPollPreview } from '@/api/poll/server';
import { WelcomeModal } from '@/components/auth/welcomeModal';
import { CourtShell } from '@/components/poll/court/shell';
import { goneFromCode } from '@/components/poll/gone';
import { CourtLoading } from '@/components/poll/loading';
import { PollGone, PollJury, PollJuryLoader } from '@/components/poll/poll-jury';

export async function generateMetadata({ params }: PageProps<'/polls/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  try {
    const preview = await getPollPreview(slug);
    if (!preview) return { title: '사연 보기' };
    const description = preview.body.slice(0, 120);
    return {
      title: preview.title,
      description,
      openGraph: {
        siteName: '몇대몇',
        title: preview.title,
        description,
        images: ['/judgevs.jpg'],
      },
    };
  } catch {
    return { title: '사연 보기' };
  }
}

export default function PollPage({ params }: PageProps<'/polls/[slug]'>) {
  return (
    <CourtShell>
      <Suspense fallback={<CourtLoading />}>
        <PollContent params={params} />
      </Suspense>
      <WelcomeModal />
    </CourtShell>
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

  if (!poll.data) {
    const reason = goneFromCode(poll.code);
    if (reason === 'missing') notFound();
    return <PollGone reason={reason} />;
  }

  // 다른 사연으로 넘어가면 고른 점수·열린 시트가 남지 않게 새로 그린다.
  return <PollJury key={poll.data.slug} poll={poll.data} />;
}
