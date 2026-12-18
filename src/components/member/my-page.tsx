'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useLogout } from '@/api/auth/queries';
import { useMyRecord } from '@/api/member/queries';
import { journeyEnabled } from '../poll/journey/enabled';
import { AccountGate, LoadError } from './account-gate';
import { Chevron } from './chevron';
import { MyPollCard } from './my-poll-card';
import { ProfileCard } from './profile-card';
import { WithdrawDialog } from './withdraw-dialog';

function Record() {
  const { data, isError, isFetching, refetch } = useMyRecord();

  if (!data) {
    return isError && !isFetching ? (
      <LoadError message="내 기록을 불러오지 못했어요." retry={() => void refetch()} />
    ) : (
      <p className="my-note" role="status">
        내 기록을 불러오고 있어요.
      </p>
    );
  }

  const counts = [
    { label: '진행 중 내 사연', count: data.openCount, href: '/me/polls' },
    { label: '마감된 내 사연', count: data.closedCount, href: '/me/polls#closed' },
  ];
  return (
    <>
      <div className="my-counts">
        {counts.map(({ label, count, href }) => (
          <Link key={label} href={href} aria-label={`${label} ${count}개, 전체 보기`}>
            <b>{count.toLocaleString('ko-KR')}</b>
            <span>
              {label}
              <Chevron />
            </span>
          </Link>
        ))}
      </div>
      {data.poll ? (
        <>
          <h3 className="my-subtitle">내 사연 현황</h3>
          <MyPollCard poll={data.poll} />
        </>
      ) : (
        <p className="my-note">아직 올린 사연이 없어요</p>
      )}
      {/* 사연 올리기는 아직 체험판이라 운영에는 열려 있지 않다. */}
      {journeyEnabled && (
        <>
          <Link className="ui-button ui-button-primary" href="/polls/new">
            <span aria-hidden="true">＋</span>
            {data.poll ? '새 사연 올리기' : '사연 올리기'}
          </Link>
          <Link className="my-more" href="/polls/new?mine=1">
            체험판 사연 보기
            <Chevron />
          </Link>
        </>
      )}
    </>
  );
}

function Settings() {
  const logout = useLogout();
  const [withdrawing, setWithdrawing] = useState(false);
  const withdrawRef = useRef<HTMLButtonElement>(null);
  return (
    <section className="my-section" aria-labelledby="my-settings">
      <h2 id="my-settings">설정</h2>
      <div className="my-settings">
        <button
          type="button"
          className="my-setting"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
        >
          로그아웃
          <span>{logout.isPending ? '로그아웃하는 중' : '카카오로 로그인 중'}</span>
        </button>
        <button
          ref={withdrawRef}
          type="button"
          className="my-setting my-setting-danger"
          disabled={logout.isPending}
          onClick={() => setWithdrawing(true)}
        >
          계정 탈퇴
        </button>
      </div>
      {logout.isError && (
        <p className="my-alert" role="alert">
          로그아웃하지 못했어요. 다시 시도해 주세요.
        </p>
      )}
      {withdrawing && (
        <WithdrawDialog returnFocusRef={withdrawRef} onClose={() => setWithdrawing(false)} />
      )}
    </section>
  );
}

export function MyPage() {
  return (
    <AccountGate>
      {(profile) => (
        <>
          <ProfileCard profile={profile} />
          <section className="my-section" aria-labelledby="my-record">
            <div className="my-heading">
              <h2 id="my-record">내 기록</h2>
              <Link className="my-more" href="/me/polls">
                전체 보기
                <Chevron />
              </Link>
            </div>
            <Record />
          </section>
          <Settings />
        </>
      )}
    </AccountGate>
  );
}
