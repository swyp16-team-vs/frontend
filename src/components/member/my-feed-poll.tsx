'use client';

import Link from 'next/link';
import { useMyRecord } from '@/api/member/queries';
import { Chevron } from './chevron';
import { MyPollCard } from './my-poll-card';
import { useAccount } from './use-account';
import './my-page.css';

function Latest() {
  const { data } = useMyRecord();
  // 마감된 사연은 마이에서만 보여 준다. 조회에 실패해도 피드는 그대로 쓴다.
  if (!data?.poll || data.poll.closed) return null;
  return (
    <section className="my-feed" aria-labelledby="my-feed-title">
      <div className="my-feed-heading">
        <h2 id="my-feed-title">진행 중 내 사연</h2>
        {data.openCount + data.closedCount > 1 ? (
          <Link className="my-more" href="/me/polls">
            전체 보기
            <Chevron />
          </Link>
        ) : (
          <p className="my-note">배심원에게는 어느 쪽이 나인지 보이지 않아요</p>
        )}
      </div>
      <MyPollCard key={data.poll.slug} poll={data.poll} />
    </section>
  );
}

export function MyFeedPoll() {
  return useAccount().status === 'member' ? <Latest /> : null;
}
