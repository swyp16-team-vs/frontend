'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { apiFetch } from '@/api/fetch';
import { queryKeys } from '@/api/keys';
import { feedHref, feedParams, visiblePolls, type FeedFilter } from '@/api/poll/feed';
import { getAllPolls } from '@/api/vote/api';
import { categories, pollListSchema, type PollPage } from '@/api/poll/schema';
import { useReportedList } from './device-store';
import { FeedCard } from './feed-card';

// 서버가 그린 목록은 모두가 함께 쓰는 익명 기준이다. 내 판결 여부는 브라우저에서 같은 목록을 다시 읽어 채운다.
// 다시 읽지 못하면 서버가 그린 목록을 그대로 둔다.
export function FeedList({
  page,
  now: renderedAt,
  filter,
}: {
  page: PollPage;
  now: number;
  filter: FeedFilter;
}) {
  const { category, cursor } = filter;
  const open = !!filter.open;
  const params = feedParams(filter);
  const mine = useQuery({
    queryKey: queryKeys.me.feed(params),
    queryFn: async () =>
      pollListSchema.parse(await apiFetch<unknown>('/polls?' + params, { cache: 'no-store' })),
    // 판결하고 돌아오면 바로 바뀌어야 한다.
    staleTime: 0,
  });
  const reported = useReportedList();
  const { data, meta } = mine.data ?? page;
  const now = mine.data ? mine.dataUpdatedAt : renderedAt;
  const polls = visiblePolls(data, { open, reported, now });
  // 한 쪽에 다 들어오면 보이는 카드가 곧 개수다. 여러 쪽이고 빼야 할 사연이 있으면 끝까지 읽어 센다.
  const complete = !cursor && !meta.hasNext;
  const all = useQuery({
    queryKey: queryKeys.me.feedAll({ category, open }),
    queryFn: () => getAllPolls({ category, open }),
    enabled: !complete && (open || reported.length > 0),
    staleTime: 0,
  });
  const counted = complete
    ? polls
    : all.data && visiblePolls(all.data, { open, reported, now: all.dataUpdatedAt });
  // 아직 세지 못했으면 필터에서는 개수를 적지 않고, 전체에서는 서버의 개수를 쓴다.
  const count = counted ? counted.length : open ? null : meta.totalCount;
  const next = meta.hasNext && meta.nextCursor !== cursor ? meta.nextCursor : null;

  return (
    <section aria-labelledby="feed-list-title">
      <div className="service-heading">
        <h2 id="feed-list-title" className="sr-only">
          {category ? categories[category] + ' 사연' : '전체 사연'}
        </h2>
        <span>{count === null ? '최신순' : count.toLocaleString('ko-KR') + '개 · 최신순'}</span>
      </div>
      {polls.length ? (
        <ul className="service-grid">
          {polls.map((poll) => (
            <li key={poll.slug}>
              <FeedCard poll={poll} now={now} />
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="feed-empty">
          {next
            ? '여기에는 볼 수 있는 사연이 없어요. 다음 목록을 확인해 주세요'
            : open
              ? '지금 판결할 수 있는 사연이 없어요'
              : '이 카테고리에는 아직 사연이 없어요'}
        </p>
      )}
      {(next || cursor) && (
        <div className="feed-pages">
          {cursor && (
            <Link className="poll-browse-link" href={feedHref({ category, open })} prefetch={false}>
              첫 목록 보기
            </Link>
          )}
          {next && (
            <Link
              className="poll-browse-link"
              href={feedHref({ category, open, cursor: next })}
              prefetch={false}
            >
              다음 목록 보기
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
