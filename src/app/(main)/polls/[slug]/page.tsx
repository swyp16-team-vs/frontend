export const instant = false;

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { categories } from '@/api/poll/schema';
import { getNextPoll, getPoll, getPollPreview } from '@/api/poll/server';
import { PollRetry } from '@/components/poll/retry';
import '@/components/poll/poll-browse.css';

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

export default function PollPage({ params }: PageProps<'/polls/[slug]'>) {
  return (
    <main className="poll-browse-shell poll-browse-flow">
      <Link className="poll-browse-link" href="/" prefetch={false}>
        ← 피드로
      </Link>
      <Suspense fallback={<p role="status">사연을 불러오는 중이에요.</p>}>
        <PollContent params={params} />
      </Suspense>
    </main>
  );
}

async function PollContent({ params }: Pick<PageProps<'/polls/[slug]'>, 'params'>) {
  const { slug } = await params;
  let poll;
  try {
    poll = await getPoll(slug);
  } catch {
    return (
      <div className="poll-browse-panel">
        <p role="status">사연을 불러오지 못했어요.</p>
        <PollRetry />
      </div>
    );
  }

  if (!poll) notFound();

  return (
    <>
      <article className="poll-browse-panel">
        <p className="poll-browse-meta">
          <span>{categories[poll.category]}</span>
          <span>{poll.closed ? '마감' : '진행 중'}</span>
          <span>{poll.judgeType === 'BINARY' ? '양자택일' : '정도형'}</span>
        </p>
        <h1 className="poll-browse-title">{poll.title}</h1>
        <dl className="poll-browse-positions">
          <div>
            <dt>A편</dt>
            <dd>{poll.optionA}</dd>
          </div>
          <div>
            <dt>B편</dt>
            <dd>{poll.optionB}</dd>
          </div>
        </dl>
        <p className="poll-browse-body">{poll.body}</p>
      </article>
      <Suspense fallback={<p role="status">다음 사연을 찾는 중이에요.</p>}>
        <NextPoll slug={slug} />
      </Suspense>
    </>
  );
}

async function NextPoll({ slug }: { slug: string }) {
  let next;
  try {
    next = await getNextPoll(slug);
  } catch {
    return (
      <div className="poll-browse-panel">
        <p role="status">다음 사연을 불러오지 못했어요.</p>
        <PollRetry />
      </div>
    );
  }

  return next && next.slug !== slug ? (
    <Link
      className="poll-browse-link"
      href={`/polls/${encodeURIComponent(next.slug)}`}
      prefetch={false}
    >
      다음 사연 보기
    </Link>
  ) : (
    <p className="poll-browse-muted">다음 사연이 없어요.</p>
  );
}
