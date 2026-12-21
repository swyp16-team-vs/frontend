'use client';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { apiFetch } from '@/api/fetch';
import { queryKeys } from '@/api/keys';
import { feedParams, nextFeedCursor, visiblePolls, type FeedFilter } from '@/api/poll/feed';
import { getAllPolls } from '@/api/vote/api';
import { categories, pollListSchema, type PollPage } from '@/api/poll/schema';
import { LoadError } from '../member/account-gate';
import { Bars, Skeleton } from '../ui/skeleton';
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
  const { category } = filter;
  const open = !!filter.open;
  const list = useInfiniteQuery({
    queryKey: queryKeys.me.feed({ category, open }),
    queryFn: async ({ pageParam }) =>
      pollListSchema.parse(
        await apiFetch<unknown>('/polls?' + feedParams({ category, open, cursor: pageParam }), {
          cache: 'no-store',
        }),
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: ({ meta }, _pages, cursor) => nextFeedCursor(meta, cursor),
    // 판결하고 돌아오면 바로 바뀌어야 한다.
    staleTime: 0,
  });
  const { hasNextPage, isFetching, fetchNextPage } = list;
  const reported = useReportedList();
  const pages = list.data?.pages ?? [page];
  const now = list.data ? list.dataUpdatedAt : renderedAt;
  const polls = visiblePolls(
    pages.flatMap(({ data }) => data),
    { open, reported, now },
  );
  const complete = list.data ? !hasNextPage : !page.meta.hasNext;
  // 첫 목록을 다시 읽지 못했거나 다음 쪽을 읽지 못했다. 스스로 다시 부르지 않고 버튼을 보인다.
  const failed = !isFetching && (list.isLoadingError || list.isFetchNextPageError);

  // 끝에 한 화면만큼 가까워지면 이어 읽는다. 조회가 끝날 때마다 다시 살펴, 빼고 남은 카드가 없는 쪽도 지나간다.
  // 다시 읽는 중에 부르면 그 조회가 취소돼 방금 한 판결이 반영되지 않으므로 끝난 뒤에 살핀다.
  const end = useRef<HTMLDivElement>(null);
  const ready = hasNextPage && !isFetching && !failed;
  useEffect(() => {
    if (!ready || !end.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void fetchNextPage();
      },
      { rootMargin: '0px 0px 100% 0px' },
    );
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [ready, fetchNextPage]);

  // 끝까지 읽었으면 보이는 카드가 곧 개수다. 남은 쪽이 있고 빼야 할 사연이 있으면 끝까지 읽어 센다.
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
  const count = counted ? counted.length : open ? null : pages[0].meta.totalCount;

  return (
    <section aria-labelledby="feed-list-title">
      <div className="service-heading">
        <h2 id="feed-list-title" className="sr-only">
          {category ? categories[category] + ' 사연' : '전체 사연'}
        </h2>
        <span>{count === null ? '최신순' : count.toLocaleString('ko-KR') + '개 · 최신순'}</span>
      </div>
      {polls.length > 0 && (
        <ul className="service-grid">
          {polls.map((poll) => (
            <li key={poll.slug}>
              <FeedCard poll={poll} now={now} />
            </li>
          ))}
        </ul>
      )}
      {!polls.length && complete && (
        <p role="status" className="feed-empty">
          {open ? '지금 판결할 수 있는 사연이 없어요' : '이 카테고리에는 아직 사연이 없어요'}
        </p>
      )}
      {!complete && (
        <div ref={end} className="feed-more">
          {failed ? (
            <LoadError
              message="다음 사연을 불러오지 못했어요."
              retry={() => void (list.isFetchNextPageError ? fetchNextPage() : list.refetch())}
            />
          ) : (
            <Skeleton label="다음 사연을 불러오는 중이에요.">
              <Bars widths={[30, 90, 70]} tall />
            </Skeleton>
          )}
        </div>
      )}
    </section>
  );
}
