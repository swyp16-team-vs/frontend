'use client';

import { useState } from 'react';
import {
  useMe,
  useNicknameCandidates,
  useConfirmNickname,
  usePollCounts,
  useWithdrawMember,
} from '@/api/member/queries';
import { Button } from '@/components/ui/button';

const c = {
  page: {
    maxWidth: '440px',
    margin: '0 auto',
    padding: '32px 20px',
    display: 'grid',
    gap: '16px',
    fontFamily: 'var(--font-family-body)',
    color: 'var(--color-text-1)',
  },
  h1: { font: 'var(--type-title-lg)', letterSpacing: 'var(--type-title-lg-ls)' },
  note: { font: 'var(--type-body-sm)', color: 'var(--color-text-3)' },
  card: {
    padding: '16px',
    border: 'var(--border-default)',
    borderRadius: 'var(--radius-xl)',
    background: 'var(--color-surface)',
    display: 'grid',
    gap: '12px',
  },
  h2: { font: 'var(--type-title-sm)', letterSpacing: 'var(--type-title-sm-ls)' },
  // 프로필
  profileRow: { display: 'flex', alignItems: 'center', gap: '16px' },
  avatar: {
    width: '64px',
    height: '64px',
    borderRadius: '999px',
    objectFit: 'cover' as const,
    background: 'var(--color-fill-soft)',
    flexShrink: 0,
  },
  nickname: { font: 'var(--type-title-sm)', letterSpacing: 'var(--type-title-sm-ls)' },
  levelRow: {
    display: 'flex',
    gap: '6px',
    alignItems: 'center',
    font: 'var(--type-body-sm)',
    color: 'var(--color-text-2)',
  },
  levelNum: {
    fontFamily: 'var(--font-family-num)',
    color: 'var(--color-brand-a)',
    fontWeight: 400,
  },
  // 포인트
  pointsMetaRow: {
    display: 'flex',
    justifyContent: 'space-between',
    font: 'var(--type-body-sm)',
    color: 'var(--color-text-2)',
  },
  pointsVal: { fontFamily: 'var(--font-family-num)', color: 'var(--color-text-1)' },
  track: {
    height: '6px',
    borderRadius: '999px',
    background: 'var(--color-fill-soft)',
    overflow: 'hidden',
  },
  bar: (pct: number) => ({
    height: '100%',
    width: `${pct}%`,
    borderRadius: '999px',
    background: 'var(--color-brand-a)',
    transition: 'width 0.4s ease',
  }),
  maxLevel: {
    font: 'var(--type-body-sm)',
    color: 'var(--color-brand-a)',
    textAlign: 'center' as const,
  },
  // 닉네임
  candidateBox: {
    padding: '12px',
    borderRadius: 'var(--radius-lg)',
    background: 'var(--color-fill-soft)',
    font: 'var(--type-title-sm)',
    letterSpacing: 'var(--type-title-sm-ls)',
    textAlign: 'center' as const,
    minHeight: '44px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--color-text-2)',
  },
  twoCol: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' },
  // 탈퇴
  pollBox: {
    padding: '12px',
    borderRadius: 'var(--radius-lg)',
    background: 'var(--color-fill-soft)',
    font: 'var(--type-body-sm)',
    color: 'var(--color-text-2)',
    textAlign: 'center' as const,
  },
  pollNum: { font: 'var(--type-title-sm)', color: 'var(--color-text-1)' },
  input: {
    width: '100%',
    padding: '12px',
    border: 'var(--border-default)',
    borderRadius: 'var(--radius-lg)',
    font: 'var(--type-body)',
    background: 'var(--color-surface)',
    color: 'var(--color-text-1)',
    boxSizing: 'border-box' as const,
  },
  err: { font: 'var(--type-body-sm)', color: 'var(--color-status-danger)' },
  ok: { font: 'var(--type-body-sm)', color: 'var(--color-text-2)' },
} as const;

// ── 프로필 카드 ────────────────────────────────────────────────
function ProfileCard() {
  const { data, isPending, isError } = useMe();

  if (isPending) return <div style={c.card}>프로필 불러오는 중…</div>;
  if (isError) return <div style={c.card}>프로필을 불러올 수 없어요.</div>;

  const {
    nickname,
    profileImage,
    level,
    levelName,
    totalPoints,
    nextLevelName,
    pointsToNextLevel,
  } = data.data;

  const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2100, Infinity];
  const levelStart = LEVEL_THRESHOLDS[level - 1] ?? 0;
  const levelEnd = LEVEL_THRESHOLDS[level] ?? totalPoints;
  const progress =
    levelEnd === Infinity
      ? 100
      : Math.round(((totalPoints - levelStart) / (levelEnd - levelStart)) * 100);

  return (
    <section style={c.card} aria-labelledby="profile-heading">
      <h2 id="profile-heading" style={c.h2}>
        내 프로필
      </h2>

      <div style={c.profileRow}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={profileImage} alt={`${nickname} 프로필 이미지`} style={c.avatar} />
        <div style={{ display: 'grid', gap: '4px' }}>
          <p style={c.nickname}>{nickname}</p>
          <p style={c.levelRow}>
            <span style={c.levelNum}>Lv.{level}</span>
            <span>{levelName}</span>
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '8px' }}>
        <div style={c.pointsMetaRow}>
          <span>누적 포인트</span>
          <span style={c.pointsVal}>{totalPoints.toLocaleString()}P</span>
        </div>
        <div
          style={c.track}
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div style={c.bar(progress)} />
        </div>
        {nextLevelName && pointsToNextLevel !== null ? (
          <div style={c.pointsMetaRow}>
            <span>다음 레벨 · {nextLevelName}</span>
            <span>{pointsToNextLevel.toLocaleString()}P 남음</span>
          </div>
        ) : (
          <p style={c.maxLevel}>최고 레벨 달성!</p>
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
    <section style={c.card} aria-labelledby="nickname-heading">
      <h2 id="nickname-heading" style={c.h2}>
        닉네임 변경
      </h2>
      <p style={{ font: 'var(--type-body-sm)', color: 'var(--color-text-2)' }}>
        현재: <strong style={{ color: 'var(--color-text-1)' }}>{currentNickname}</strong>
      </p>

      <div style={c.candidateBox} aria-live="polite">
        {candidates.isFetching
          ? '뽑는 중…'
          : candidate
            ? candidate.nickname
            : '뽑기 버튼을 눌러 후보를 받아보세요'}
      </div>

      <div style={c.twoCol}>
        <Button variant="secondary" disabled={isLoading} onClick={handleDraw}>
          다시 뽑기
        </Button>
        <Button disabled={!candidate || isLoading} onClick={handleSave}>
          저장
        </Button>
      </div>

      {confirm.isError && (
        <p style={c.err} role="alert">
          {(confirm.error as { code?: string }).code ?? '저장에 실패했어요.'}
        </p>
      )}
      {saved && <p style={c.ok}>저장됐어요 · {saved}</p>}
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
    <section style={c.card} aria-labelledby="withdraw-heading">
      <h2 id="withdraw-heading" style={c.h2}>
        회원 탈퇴
      </h2>

      <div style={c.pollBox} aria-busy={isPending}>
        {isPending ? (
          '사연 개수 조회 중…'
        ) : (
          <>
            내가 올린 사연 <span style={c.pollNum}>{pollCount}개</span>가 비공개 처리돼요
          </>
        )}
      </div>

      <input
        style={c.input}
        type="text"
        placeholder="탈퇴를 입력해 주세요"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        aria-label="탈퇴 확인 문구 입력"
      />

      <Button
        variant="danger"
        disabled={!confirmed || withdraw.isPending}
        loading={withdraw.isPending}
        onClick={() => withdraw.mutate({ confirmation: '탈퇴' })}
      >
        탈퇴하기
      </Button>

      {withdraw.isError && (
        <p style={c.err} role="alert">
          {(withdraw.error as { code?: string }).code ?? '탈퇴 처리 중 오류가 발생했어요.'}
        </p>
      )}
    </section>
  );
}

// ── 메인 ──────────────────────────────────────────────────────
export function MemberExample() {
  return (
    <main style={c.page}>
      <h1 style={c.h1}>Member 도메인 예제 (MSW)</h1>
      <p style={c.note}>dev 환경 MSW가 활성화된 상태에서만 동작해요.</p>
      <ProfileCard />
      <NicknameSection />
      <WithdrawSection />
    </main>
  );
}
