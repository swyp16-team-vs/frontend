'use client';

import { useRef, useState } from 'react';
import { useMemberSummary } from '@/api/member/queries';
import type { MemberProfile } from '@/api/member/types';
import { BottomSheet } from '../ui/bottom-sheet';
import { Button } from '../ui/button';
import './member-summary.css';

function Retry({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div>
      <p role="alert">{message}</p>
      <Button variant="secondary" onClick={() => retry()}>
        다시 시도
      </Button>
    </div>
  );
}

function SummaryContent() {
  const { data, isFetching, isPending, isError, refetch } = useMemberSummary();
  if (isFetching || isPending) return <p role="status">불러오는 중…</p>;
  if (isError) return <Retry message="내 정보를 불러오지 못했어요." retry={refetch} />;
  const { nickname, level, levelName, totalPoints, nextLevelName, pointsToNextLevel } =
    data.profile;
  return (
    <div className="member-summary">
      <div>
        <h3>{nickname}</h3>
        <p>
          Lv.{level} · {levelName}
        </p>
      </div>
      <div className="member-points">
        <div className="member-stat">
          <span>누적 포인트</span>
          <strong>{totalPoints.toLocaleString('ko-KR')}P</strong>
        </div>
        {level === 7 ? (
          <p>최고 레벨에 도달했어요.</p>
        ) : (
          nextLevelName &&
          pointsToNextLevel != null && (
            <p>
              {nextLevelName}까지 {pointsToNextLevel.toLocaleString('ko-KR')}P 남았어요.
            </p>
          )
        )}
      </div>
      <div className="member-stat">
        <span>내가 올린 공개 사연</span>
        {data.count === null ? (
          <Retry message="사연 수를 불러오지 못했어요." retry={refetch} />
        ) : (
          <strong>{data.count.toLocaleString('ko-KR')}건</strong>
        )}
      </div>
    </div>
  );
}

export function MemberSummary({ profile }: { profile: MemberProfile['data'] }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { nickname, level } = profile;

  return (
    <>
      <button
        type="button"
        className="member-trigger"
        ref={trigger}
        aria-haspopup="dialog"
        aria-label={`${nickname} 내 정보 열기, 레벨 ${level}`}
        onClick={() => setOpen(true)}
      >
        <span>
          <b>{Array.from(nickname)[0]}</b>Lv.{level}
        </span>
      </button>
      <BottomSheet
        open={open}
        title="내 정보"
        closePlacement="footer"
        returnFocusRef={trigger}
        onClose={() => setOpen(false)}
      >
        {open && <SummaryContent />}
      </BottomSheet>
    </>
  );
}
