import Link from 'next/link';
import { feedHref, type FeedFilter } from '@/api/poll/feed';
import { getPolls } from '@/api/poll/server';
import { MyFeedPoll } from '../member/my-feed-poll';
import { FeedList } from './feed-list';
import { PollRetry } from './retry';
import { Topics } from './topics';
import './poll-browse.css';

export function PollFeed({ filter }: { filter: FeedFilter }) {
  return (
    <section className="poll-browse-flow" aria-labelledby="feed-title">
      <h1 id="feed-title" className="sr-only">
        피드
      </h1>
      <Topics category={filter.category} open={!!filter.open} />
      {!filter.cursor && <MyFeedPoll />}
      <Results filter={filter} />
    </section>
  );
}

// 남은 시간은 저장해 둔 때가 아니라 화면을 그리는 때를 기준으로 센다.
async function load(filter: FeedFilter) {
  const page = await getPolls(filter);
  return { page, now: Date.now() };
}

async function Results({ filter }: { filter: FeedFilter }) {
  let loaded;
  try {
    loaded = await load(filter);
  } catch {
    return (
      <div className="poll-browse-panel">
        <p role="status">사연을 불러오지 못했어요.</p>
        <PollRetry />
      </div>
    );
  }
  const { page, now } = loaded;
  if (page === null)
    return (
      <p>
        목록이 바뀌었어요.{' '}
        <Link href={feedHref({ ...filter, cursor: undefined })}>처음부터 보기</Link>
      </p>
    );
  // 다른 주제로 옮기면 앞 목록의 상태가 이어지지 않게 새로 그린다.
  return <FeedList key={feedHref(filter)} page={page} now={now} filter={filter} />;
}
