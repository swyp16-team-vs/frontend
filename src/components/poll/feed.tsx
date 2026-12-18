import { FeedCard } from './feed-card';
import { SampleFeed, Topics } from './sample-feed';
import { journeyEnabled } from './journey/enabled';
import { MyFeedPoll } from '../member/my-feed-poll';
import Link from 'next/link';
import { categories, type PollCategory } from '@/api/poll/schema';
import { getPolls } from '@/api/poll/server';
import { PollRetry } from './retry';
import './poll-browse.css';

function feedHref(category?: PollCategory, cursor?: string) {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (cursor) params.set('cursor', cursor);
  return params.size ? `/?${params}` : '/';
}

export async function PollFeed({ category, cursor }: { category?: PollCategory; cursor?: string }) {
  return (
    <section className="poll-browse-flow" aria-labelledby="feed-title">
      <h1 id="feed-title" className={journeyEnabled ? 'sr-only' : 'poll-browse-title'}>
        피드
      </h1>
      {!journeyEnabled && (
        <nav className="poll-browse-filters" aria-label="사연 카테고리">
          <Link href="/" aria-current={!category ? 'true' : undefined} prefetch={false}>
            전체
          </Link>
          {Object.entries(categories).map(([value, label]) => (
            <Link
              key={value}
              href={feedHref(value as PollCategory)}
              aria-current={category === value ? 'true' : undefined}
              prefetch={false}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      <PollFeedResults category={category} cursor={cursor} />
    </section>
  );
}

async function PollFeedResults({ category, cursor }: { category?: PollCategory; cursor?: string }) {
  let response;
  try {
    response = await getPolls(category, cursor);
  } catch {
    // 예시 사연이 대신 나오는 개발 환경에서는 오류 안내를 띄우지 않는다.
    if (journeyEnabled && !cursor) return <SampleFeed category={category} />;
    return (
      <>
        {journeyEnabled && <Topics category={category} />}
        {!cursor && <MyFeedPoll />}
        <div className="poll-browse-panel">
          <p role="status">사연을 불러오지 못했어요.</p>
          <PollRetry />
        </div>
      </>
    );
  }

  if (response === null) {
    return (
      <>
        {journeyEnabled && <Topics category={category} />}
        <p>
          목록이 바뀌었어요. <Link href={feedHref(category)}>처음부터 보기</Link>
        </p>
      </>
    );
  }

  const { data, meta } = response;
  if (journeyEnabled && !cursor && !data.length) return <SampleFeed category={category} />;
  return (
    <>
      {journeyEnabled && <Topics category={category} />}
      {!cursor && <MyFeedPoll />}
      <p className="poll-browse-muted">{meta.totalCount}개 · 최신순</p>
      {data.length === 0 ? (
        <p className="poll-browse-panel">이 카테고리에 사연이 없어요.</p>
      ) : (
        <ul className="service-grid">
          {data.map((poll) => (
            <li key={poll.slug}>
              <FeedCard
                title={poll.title}
                category={categories[poll.category]}
                scale={poll.judgeType === 'SCALE'}
                time={poll.closed ? '마감' : '진행 중'}
                href={`/polls/${encodeURIComponent(poll.slug)}`}
              />
            </li>
          ))}
        </ul>
      )}
      {meta.hasNext && meta.nextCursor && meta.nextCursor !== cursor && (
        <Link
          className="poll-browse-link"
          href={feedHref(category, meta.nextCursor)}
          prefetch={false}
        >
          다음 목록 보기
        </Link>
      )}
      {cursor && (
        <Link className="poll-browse-link" href={feedHref(category)} prefetch={false}>
          첫 목록 보기
        </Link>
      )}
    </>
  );
}
