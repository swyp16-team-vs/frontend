'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { MyPollStatus } from '@/api/member/polls';
import { useMyPolls } from '@/api/member/queries';
import { Button } from '../ui/button';
import { Bars, Skeleton } from '../ui/skeleton';
import { AccountGate, LoadError } from './account-gate';
import { Chevron } from './chevron';
import { MyPollCard } from './my-poll-card';

const SECTIONS = [
  { status: 'OPEN', id: 'open', title: '진행 중', empty: '진행 중인 사연이 없어요' },
  { status: 'CLOSED', id: 'closed', title: '마감', empty: '마감된 사연이 없어요' },
] as const satisfies { status: MyPollStatus; id: string; title: string; empty: string }[];

function PollSection({ status, id, title, empty }: (typeof SECTIONS)[number]) {
  const list = useMyPolls(status);
  const meta = list.data?.pages[0].meta;
  const polls = list.data?.pages.flatMap((page) => page.data) ?? [];
  const failed = list.isError && !list.isFetching;
  const settled = !list.isPending;
  const aligned = useRef(false);

  // 목록이 늦게 채워지면 #closed 위치가 밀린다. 처음 채워졌을 때만 다시 맞춘다.
  useEffect(() => {
    if (!settled || aligned.current) return;
    aligned.current = true;
    if (location.hash === '#closed') document.getElementById('closed')?.scrollIntoView();
  }, [settled]);

  return (
    <section id={id} className="my-polls" aria-labelledby={id + '-title'}>
      <h2 id={id + '-title'}>
        {title} {meta && (status === 'OPEN' ? meta.openCount : meta.closedCount)}
      </h2>
      {polls.map((poll) => (
        <MyPollCard key={poll.slug} poll={poll} />
      ))}
      {list.data && !polls.length && <p className="my-note">{empty}</p>}
      {list.isPending && !failed && (
        <Skeleton label="사연을 불러오고 있어요.">
          <div className="my-section">
            <Bars widths={[30, 90, 70]} tall />
          </div>
        </Skeleton>
      )}
      {failed ? (
        <LoadError
          message="사연을 불러오지 못했어요."
          retry={() => void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())}
        />
      ) : (
        list.hasNextPage && (
          <Button
            variant="secondary"
            loading={list.isFetchingNextPage}
            onClick={() => void list.fetchNextPage()}
          >
            더 보기
          </Button>
        )
      )}
    </section>
  );
}

export function MyPolls() {
  return (
    <>
      <header className="my-back">
        <Link href="/me" aria-label="마이로 돌아가기">
          <Chevron back />
        </Link>
        <h1>내 사연</h1>
      </header>
      <AccountGate>
        {() => SECTIONS.map((section) => <PollSection key={section.id} {...section} />)}
      </AccountGate>
    </>
  );
}
