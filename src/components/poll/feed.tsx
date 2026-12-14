import { SampleFeed, Topics } from './sample-feed';
import { journeyEnabled } from './journey/enabled';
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
      {journeyEnabled ? (
        <Topics category={category} />
      ) : (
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
    return (
      <>
        <div className="poll-browse-panel">
          <p role="status">사연을 불러오지 못했어요.</p>
          <PollRetry />
        </div>
        {journeyEnabled && !cursor && <SampleFeed category={category} />}
      </>
    );
  }

  if (response === null) {
    return (
      <p>
        목록이 바뀌었어요. <Link href={feedHref(category)}>처음부터 보기</Link>
      </p>
    );
  }

  const { data, meta } = response;
  if (journeyEnabled && !cursor && !data.length) return <SampleFeed category={category} />;
  return (
    <>
      <p className="poll-browse-muted">{meta.totalCount}개 · 최신순</p>
      {data.length === 0 ? (
        <p className="poll-browse-panel">이 카테고리에 사연이 없어요.</p>
      ) : (
        <ul className="poll-browse-flow">
          {data.map((poll) => (
            <li key={poll.slug}>
              <Link
                className="poll-browse-card poll-browse-panel"
                href={`/polls/${encodeURIComponent(poll.slug)}`}
                prefetch={false}
              >
                <span className="poll-browse-meta">
                  <span>{categories[poll.category]}</span>
                  <span>{poll.closed ? '마감' : '진행 중'}</span>
                </span>
                <h2>{poll.title}</h2>
                <span className="poll-browse-card-foot">
                  <span>{poll.judgeType === 'BINARY' ? '양자택일' : '정도형'}</span>
                  <strong>
                    사연 보기 <span aria-hidden="true">›</span>
                  </strong>
                </span>
              </Link>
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
