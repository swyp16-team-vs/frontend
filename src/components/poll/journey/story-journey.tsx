'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { startTransition, useEffect, useRef, useState } from 'react';
import { buildKakaoStartUrl } from '@/api/auth/api';
import {
  blankDraft,
  draftKey,
  durations,
  restoreDraft,
  sides,
  validateDraft,
  type Draft,
} from '@/api/poll/draft';
import { categories } from '@/api/poll/schema';
import { WelcomeModal } from '@/components/auth/welcomeModal';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SelectionChip } from '@/components/ui/selection-chip';
import { examples, sampleReasons } from './examples';
import { Jury } from './jury';
import '../poll-browse.css';
import './journey.css';

const topics = Object.values(categories);

export function StoryJourney() {
  const params = useSearchParams();
  const practice = params.get('practice') === '1';
  const [index, setIndex] = useState(0);
  const [preview, setPreview] = useState<Draft | null>(null);
  const [round, setRound] = useState(0);
  const [browsing, setBrowsing] = useState(false);

  function next() {
    setBrowsing(true);
    if (!preview) setIndex((index + 1) % examples.length);
    setPreview(null);
    setRound((n) => n + 1);
    window.scrollTo(0, 0);
  }
  return (
    <main className="poll-browse-shell journey">
      <header className="poll-browse-header">
        <h1>{practice || browsing || preview ? '판결 연습' : '사연 올리기'}</h1>
        <Link className="poll-browse-link" href="/" aria-label="닫고 피드로">
          ✕
        </Link>
      </header>
      <p className="journey-note">미리보기 · 실제 등록이나 투표는 되지 않아요.</p>
      {practice || browsing || preview ? (
        <Jury
          key={round}
          story={preview ?? examples[index]}
          next={next}
          edit={
            practice
              ? undefined
              : () => {
                  setPreview(null);
                  setBrowsing(false);
                }
          }
        />
      ) : null}
      {!practice && (
        <div hidden={!!preview || browsing}>
          <Editor
            cancelled={params.get('error') === 'AUTH_KAKAO_CANCELLED'}
            onPreview={setPreview}
          />
        </div>
      )}
    </main>
  );
}

function Editor({
  cancelled,
  onPreview,
}: {
  cancelled: boolean;
  onPreview: (draft: Draft) => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saved, setSaved] = useState<boolean | null>(null);
  const [dialog, setDialog] = useState<'reset' | 'login' | null>(null);
  const [review, setReview] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    let restored: Draft | null = null;
    let available = true;
    try {
      restored = restoreDraft(sessionStorage.getItem(draftKey));
    } catch {
      available = false;
    }
    startTransition(() => {
      setDraft(restored ?? blankDraft());
      setSaved(available ? (restored ? true : null) : false);
    });
  }, []);
  useEffect(() => {
    if (review) heading.current?.focus();
  }, [review]);
  if (!draft) return <p role="status">초안을 확인하고 있어요.</p>;
  const value = draft;
  function update(patch: Partial<Draft>, clear = false) {
    const next = clear ? blankDraft() : { ...value, ...patch };
    setDraft(next);
    setError('');
    try {
      if (clear) sessionStorage.removeItem(draftKey);
      else sessionStorage.setItem(draftKey, JSON.stringify(next));
      setSaved(clear ? null : true);
    } catch {
      setSaved(false);
    }
  }
  function showReasons() {
    if (!value.reasonsReviewed) update({ reasons: sampleReasons(value), reasonsReviewed: true });
    setReview(true);
    setDialog(null);
    window.scrollTo(0, 0);
  }
  const scale = value.mode === 'SCALE';
  const edited = value.reasonsReviewed;
  return (
    <>
      <WelcomeModal />
      {cancelled && <p role="status">로그인을 취소했어요. 이어서 작성할 수 있어요.</p>}
      <p className="poll-browse-muted" role="status">
        {saved === false
          ? '이 탭에 저장할 수 없어요. 이동하면 입력이 사라질 수 있어요.'
          : saved
            ? '이 탭에 초안을 저장했어요.'
            : '초안은 이 탭에서만 유지돼요.'}
      </p>
      {review ? (
        <section className="journey-stack">
          <h2 tabIndex={-1} ref={heading}>
            판결 이유를 확인해 주세요
          </h2>
          <p>AI 연동 전 예시예요. 이유를 고치거나 지울 수 있어요.</p>
          {sides.map((side) => (
            <fieldset key={side} className="journey-stack">
              <legend>
                {side} · {value[side]}
              </legend>
              {value.reasons[side].map((reason, i) => (
                <div className="journey-row" key={i}>
                  <input
                    aria-label={side + '편 이유 ' + (i + 1)}
                    value={reason}
                    onChange={(e) =>
                      update({
                        reasons: {
                          ...value.reasons,
                          [side]: value.reasons[side].map((r, j) => (i === j ? e.target.value : r)),
                        },
                      })
                    }
                  />
                  <Button
                    variant="secondary"
                    aria-label={side + '편 이유 ' + (i + 1) + ' 삭제'}
                    onClick={() =>
                      update({
                        reasons: {
                          ...value.reasons,
                          [side]: value.reasons[side].filter((_, j) => i !== j),
                        },
                      })
                    }
                  >
                    삭제
                  </Button>
                </div>
              ))}
            </fieldset>
          ))}
          <div className="journey-actions">
            <Button variant="secondary" onClick={() => setReview(false)}>
              이전
            </Button>
            <Button
              onClick={() => {
                onPreview(value);
                window.scrollTo(0, 0);
              }}
            >
              배심원 화면 보기
            </Button>
          </div>
        </section>
      ) : (
        <form
          className="journey-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const problem = validateDraft(value, topics);
            if (problem) {
              setError(problem);
              return;
            }
            setDialog('login');
          }}
        >
          <h2>어떤 고민이 있나요?</h2>
          <p className="poll-browse-muted">
            몇대몇은 생성형 AI를 사용해요. 올린 사연으로 AI가 이유 선택지와 AI 판결을 만들어요.
          </p>
          <label>
            제목
            <input
              placeholder="고민을 한 줄로 적어 주세요"
              value={value.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </label>
          <fieldset>
            <legend>카테고리</legend>
            <div className="poll-browse-filters">
              {topics.map((topic) => (
                <SelectionChip
                  key={topic}
                  selected={value.category === topic}
                  onClick={() => update({ category: topic })}
                >
                  {topic}
                </SelectionChip>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>판결 방식</legend>
            <div className="journey-actions">
              {(['BINARY', 'SCALE'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className="journey-mode"
                  aria-pressed={value.mode === mode}
                  onClick={() => update({ mode })}
                >
                  {mode === 'BINARY' ? '양자택일' : '정도형'}
                  <small>{mode === 'BINARY' ? '한쪽을 골라요' : '비율로 나눠요'}</small>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>판결 기한</legend>
            <div className="poll-browse-filters">
              {durations.map((duration) => (
                <SelectionChip
                  key={duration}
                  selected={value.duration === duration}
                  onClick={() => update({ duration })}
                >
                  {duration}
                </SelectionChip>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>두 선택지</legend>
            <p className="poll-browse-muted">
              {scale
                ? '두 사람이 한 행동을 각각 적어 주세요.'
                : '고민되는 두 가지를 짧게 적어 주세요.'}
            </p>
            <div className="journey-actions">
              {sides.map((side) => (
                <label key={side} className={'journey-' + side}>
                  {side}편
                  <input
                    value={value[side]}
                    placeholder={
                      scale
                        ? side === 'A'
                          ? '답이 늦은 친구'
                          : '재촉한 친구'
                        : side === 'A'
                          ? '짜장면'
                          : '짬뽕'
                    }
                    onChange={(e) =>
                      update({
                        [side]: e.target.value,
                        ...(edited ? { reasonsReviewed: false, reasons: { A: [], B: [] } } : {}),
                      })
                    }
                  />
                </label>
              ))}
            </div>
            {edited && <p className="poll-browse-muted">선택지를 바꾸면 예시 이유가 초기화돼요.</p>}
          </fieldset>
          <label>
            설명 (선택)
            <textarea
              rows={4}
              placeholder="이름이나 연락처는 빼고 상황을 설명해 주세요."
              value={value.body}
              onChange={(e) => update({ body: e.target.value })}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="journey-actions">
            <Button variant="secondary" onClick={() => setDialog('reset')}>
              새로 쓰기
            </Button>
            <Button type="submit">다음</Button>
          </div>
        </form>
      )}
      <ConfirmDialog
        open={dialog === 'reset'}
        title="초안을 지울까요?"
        description="이 탭에 저장한 작성 내용이 사라져요."
        confirmLabel="새로 쓰기"
        confirmVariant="danger"
        onClose={() => setDialog(null)}
        onConfirm={() => {
          update({}, true);
          setDialog(null);
        }}
      />
      <ConfirmDialog
        open={dialog === 'login'}
        title="사연을 올리려면 로그인이 필요해요"
        description="등록 기능을 준비 중이에요. 로그인하지 않아도 예시 이유로 미리 볼 수 있어요."
        confirmLabel="예시로 계속"
        onClose={() => setDialog(null)}
        onConfirm={showReasons}
      >
        {saved && process.env.NEXT_PUBLIC_SITE_URL === 'https://dev.judgevs.com' && (
          <a className="poll-browse-link" href={buildKakaoStartUrl({ returnTo: '/polls/new' })}>
            카카오로 로그인하기
          </a>
        )}
      </ConfirmDialog>
      <Link className="poll-browse-link" href="/polls/new?practice=1">
        예시 사연으로 판결 연습
      </Link>
    </>
  );
}
