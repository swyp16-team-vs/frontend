'use client';

import { useState } from 'react';
import {
  useMe,
  useNicknameCandidates,
  useConfirmNickname,
  usePollCounts,
  useWithdrawMember,
} from '@/api/member/queries';
import s from './member-example.module.css';

// ── 프로필 카드 ────────────────────────────────────────────────
function ProfileCard() {
  const { data, isPending, isError } = useMe();

  if (isPending) return <div className={s.card}>프로필 불러오는 중…</div>;
  if (isError) return <div className={s.card}>프로필을 불러올 수 없어요.</div>;

  const {
    nickname,
    profileImage,
    level,
    levelName,
    totalPoints,
    nextLevelName,
    pointsToNextLevel,
  } = data.data;

  // 레벨 구간 포인트 (레벨별 진행률 계산용 근사값)
  const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2100, Infinity];
  const levelStart = LEVEL_THRESHOLDS[level - 1] ?? 0;
  const levelEnd = LEVEL_THRESHOLDS[level] ?? totalPoints;
  const progress =
    levelEnd === Infinity
      ? 100
      : Math.round(((totalPoints - levelStart) / (levelEnd - levelStart)) * 100);

  return (
    <section className={s.card} aria-labelledby="profile-heading">
      <h2 id="profile-heading">내 프로필</h2>

      <div className={s.profile}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={profileImage} alt={`${nickname} 프로필 이미지`} className={s.avatar} />
        <div className={s.profileInfo}>
          <p className={s.nickname}>{nickname}</p>
          <p className={s.levelBadge}>
            <span className={s.levelNum}>Lv.{level}</span>
            <span>{levelName}</span>
          </p>
        </div>
      </div>

      <div className={s.points}>
        <div className={s.pointsRow}>
          <span>누적 포인트</span>
          <span className={s.pointsValue}>{totalPoints.toLocaleString()}P</span>
        </div>
        <div
          className={s.progressTrack}
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={s.progressBar} style={{ inlineSize: `${progress}%` }} />
        </div>
        {nextLevelName && pointsToNextLevel !== null ? (
          <div className={s.pointsRow}>
            <span>다음 레벨 · {nextLevelName}</span>
            <span>{pointsToNextLevel.toLocaleString()}P 남음</span>
          </div>
        ) : (
          <p className={s.maxLevel}>최고 레벨 달성!</p>
        )}
      </div>
    </section>
  );
}

// ── 닉네임 변경 ────────────────────────────────────────────────
function NicknameSection() {
  const { data: profile } = useMe();
  const candidates = useNicknameCandidates();
  const confirm = useConfirmNickname();
  const [saved, setSaved] = useState<string | null>(null);

  const currentNickname = profile?.data.nickname ?? '—';
  const candidate = candidates.data?.data;
  const isLoading = candidates.isFetching || confirm.isPending;

  function handleDraw() {
    setSaved(null);
    candidates.refetch();
  }

  function handleSave() {
    if (!candidate) return;
    confirm.mutate(
      { nicknameId: candidate.nicknameId },
      { onSuccess: ({ data }) => setSaved(data.nickname) },
    );
  }

  return (
    <section className={s.card} aria-labelledby="nickname-heading">
      <h2 id="nickname-heading">닉네임 변경</h2>
      <p>
        현재: <strong>{currentNickname}</strong>
      </p>

      <div className={s.candidate} aria-live="polite">
        {candidates.isFetching
          ? '뽑는 중…'
          : candidate
            ? candidate.nickname
            : '뽑기 버튼을 눌러 후보를 받아보세요'}
      </div>

      <div className={s.row}>
        <button className={`${s.btn} ${s.btnSecondary}`} disabled={isLoading} onClick={handleDraw}>
          다시 뽑기
        </button>
        <button
          className={`${s.btn} ${s.btnPrimary}`}
          disabled={!candidate || isLoading}
          onClick={handleSave}
        >
          저장
        </button>
      </div>

      {confirm.isError && (
        <p className={s.error} role="alert">
          {(confirm.error as { code?: string }).code ?? '저장에 실패했어요.'}
        </p>
      )}
      {saved && <p className={s.success}>저장됐어요 · {saved}</p>}
    </section>
  );
}

// ── 회원 탈퇴 ─────────────────────────────────────────────────
function WithdrawSection() {
  const { data: pollData, isPending } = usePollCounts();
  const withdraw = useWithdrawMember();
  const [input, setInput] = useState('');

  const pollCount = pollData?.data.pollCount ?? 0;
  const confirmed = input === '탈퇴';

  return (
    <section className={s.card} aria-labelledby="withdraw-heading">
      <h2 id="withdraw-heading">회원 탈퇴</h2>

      <div className={s.pollNotice} aria-busy={isPending}>
        {isPending ? (
          '사연 개수 조회 중…'
        ) : (
          <>
            내가 올린 사연 <span className={s.pollCount}>{pollCount}개</span>가 비공개 처리돼요
          </>
        )}
      </div>

      <input
        className={s.confirmInput}
        type="text"
        placeholder="탈퇴를 입력해 주세요"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        aria-label="탈퇴 확인 문구 입력"
      />

      <button
        className={`${s.btn} ${s.btnDanger}`}
        disabled={!confirmed || withdraw.isPending}
        onClick={() => withdraw.mutate({ confirmation: '탈퇴' })}
      >
        {withdraw.isPending ? '처리 중…' : '탈퇴하기'}
      </button>

      {withdraw.isError && (
        <p className={s.error} role="alert">
          {(withdraw.error as { code?: string }).code ?? '탈퇴 처리 중 오류가 발생했어요.'}
        </p>
      )}
    </section>
  );
}

// ── 메인 ──────────────────────────────────────────────────────
export function MemberExample() {
  return (
    <main className={s.page}>
      <h1>Member 도메인 예제 (MSW)</h1>
      <p>dev 환경 MSW가 활성화된 상태에서만 동작해요.</p>
      <ProfileCard />
      <NicknameSection />
      <WithdrawSection />
    </main>
  );
}
