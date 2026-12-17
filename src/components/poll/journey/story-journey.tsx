'use client';
import { record } from './events';

import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { type ReactNode, startTransition, useEffect, useRef, useState } from 'react';
import { buildKakaoStartUrl } from '@/api/auth/api';
import {
  blankDraft,
  draftKey,
  storyFragment,
  durations,
  restoreDraft,
  sides,
  validateDraft,
  type Draft,
  type Entry,
  needsReasons,
} from '@/api/poll/draft';
import { categories } from '@/api/poll/schema';
import { WelcomeModal } from '@/components/auth/welcomeModal';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SelectionChip } from '@/components/ui/selection-chip';
import { Navigation } from '../navigation';
import { Deck } from './deck';
import { Published } from './published';
import { publish } from './local';
import { sampleReasons } from './examples';
import { Suggestions } from './suggestions';
import { Jury } from './jury';
import '../poll-browse.css';
import './journey.css';

const topics = Object.values(categories);

export function StoryJourney({ header }: { header: ReactNode }) {
  const params = useSearchParams();
  return <Journey header={header} key={params.toString()} />;
}
function Journey({ header }: { header: ReactNode }) {
  const params = useSearchParams();
  const router = useRouter();
  const shared = params.get('shared') === '1';
  const practice = shared || params.get('practice') === '1';
  const mine = params.get('mine') === '1';
  const [entry, setEntry] = useState<Entry>();
  const [preview, setPreview] = useState<Draft | null>(null);
  return (
    <main
      className={
        'poll-browse-shell journey service-journey' +
        (practice
          ? ' flex flex-col bg-transparent! pb-[calc(var(--size-nav)+var(--space-8)+env(safe-area-inset-bottom))]!'
          : '')
      }
      data-practice={practice}
    >
      {practice ? (
        <>
          {header}
          <h1 className="sr-only">판결</h1>
        </>
      ) : (
        <>
          <header className="poll-browse-header">
            <h1>
              {entry ? '사연 수정' : mine ? '내 사연' : preview ? '배심원 미리보기' : '사연 올리기'}
            </h1>
            <Link className="poll-browse-link" href="/" aria-label="닫고 피드로">
              ✕
            </Link>
          </header>
          <p className="journey-note">체험판 · 실제 등록과 판결 집계는 되지 않아요.</p>
        </>
      )}
      {practice ? (
        <Deck id={params.get('case')} shared={shared} />
      ) : mine && !entry ? (
        <Published selected={params.get('item')} onEdit={setEntry} />
      ) : (
        <>
          {preview && (
            <Jury
              story={preview}
              next={() => router.push('/polls/new?practice=1')}
              edit={() => setPreview(null)}
            />
          )}
          <div hidden={!!preview}>
            <Editor
              entry={entry}
              finish={() => setEntry(undefined)}
              cancelled={params.get('error') === 'AUTH_KAKAO_CANCELLED'}
              onPreview={setPreview}
            />
          </div>
        </>
      )}
      {(practice || mine) && !entry && <Navigation active={practice ? '판결' : '마이'} />}
    </main>
  );
}

function Editor({
  entry,
  finish,
  cancelled,
  onPreview,
}: {
  entry?: Entry;
  finish: () => void;
  cancelled: boolean;
  onPreview: (draft: Draft) => void;
}) {
  const router = useRouter();
  const started = useRef(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saved, setSaved] = useState<boolean | null>(null);
  const [dialog, setDialog] = useState<'publish' | 'reset' | 'login' | null>(null);
  const [review, setReview] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (entry) {
      startTransition(() => setDraft(entry.story));
      return;
    }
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
  }, [entry]);
  useEffect(() => {
    if (review) heading.current?.focus();
  }, [review]);
  if (!draft) return <p role="status">초안을 확인하고 있어요.</p>;
  const value = draft;
  function update(patch: Partial<Draft>, clear = false) {
    const next = clear ? blankDraft() : { ...value, ...patch };
    if (needsReasons(value, next)) {
      next.reasonsReviewed = false;
      next.reasons = { A: [], B: [] };
    }
    if (!started.current && !clear && !entry) {
      started.current = true;
      record('write_start');
    }
    if (clear) started.current = false;
    setDraft(next);
    setError('');
    if (entry) return;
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
  const groups = scale && value.reasons.COMMON ? (['COMMON'] as const) : sides;
  return (
    <>
      <WelcomeModal />
      {cancelled && <p role="status">로그인을 취소했어요. 이어서 작성할 수 있어요.</p>}
      <p className="poll-browse-muted" role="status">
        {entry
          ? '수정 전 공유한 링크의 내용은 바뀌지 않아요.'
          : saved === false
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
          <p>이유를 고치거나 지울 수 있어요. AI가 제안한 내용도 확인해 주세요.</p>
          <Suggestions
            draft={value}
            canLogin={!!saved && !entry}
            apply={(reasons) => update({ reasons, reasonsReviewed: true })}
          />
          <Button variant="secondary" onClick={() => update({ reasons: sampleReasons(value) })}>
            예시 이유 다시 생성
          </Button>
          {groups.map((side) => (
            <fieldset key={side} className="journey-stack">
              <legend>{side === 'COMMON' ? '공통 이유' : side + ' · ' + value[side]}</legend>
              {(value.reasons[side] ?? []).map((reason, i) => (
                <div className="journey-row" key={i}>
                  <input
                    aria-label={(side === 'COMMON' ? '공통' : side + '편') + ' 이유 ' + (i + 1)}
                    value={reason}
                    onChange={(e) =>
                      update({
                        reasons: {
                          ...value.reasons,
                          [side]: (value.reasons[side] ?? []).map((r, j) =>
                            i === j ? e.target.value : r,
                          ),
                        },
                      })
                    }
                  />
                  <Button
                    variant="secondary"
                    aria-label={
                      (side === 'COMMON' ? '공통' : side + '편') + ' 이유 ' + (i + 1) + ' 삭제'
                    }
                    onClick={() =>
                      update({
                        reasons: {
                          ...value.reasons,
                          [side]: (value.reasons[side] ?? []).filter((_, j) => i !== j),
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
          {error && <p role="alert">{error}</p>}
          <Button
            onClick={() => {
              if (groups.some((side) => (value.reasons[side] ?? []).some((r) => !r.trim()))) {
                setError('빈 이유는 내용을 채우거나 삭제해 주세요.');
                return;
              }
              if (!storyFragment(value)) {
                setError('공유 링크가 너무 길어요. 입력한 내용을 줄여 주세요.');
                return;
              }
              setDialog('publish');
            }}
          >
            {entry ? '수정 저장' : '사연 올리기'}
          </Button>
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
            if (entry) {
              if (!needsReasons(entry.story, value)) {
                const original = { ...value, reasons: entry.story.reasons, reasonsReviewed: true };
                if (!storyFragment(original)) {
                  setError('공유 링크가 너무 길어요. 입력한 내용을 줄여 주세요.');
                  return;
                }
                setDraft(original);
                setDialog('publish');
              } else showReasons();
              return;
            }
            record('write_complete');
            record('login_prompt');
            setDialog('login');
          }}
        >
          <h2>어떤 고민이 있나요?</h2>
          <p className="poll-browse-muted">
            두 선택지를 적고 친구에게 판결을 부탁해 보세요. 이름과 연락처는 빼 주세요.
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
                      })
                    }
                  />
                </label>
              ))}
            </div>
            {edited && (
              <p className="poll-browse-muted">
                제목·판결 방식·선택지·설명을 바꾸면 예시 이유가 초기화돼요.
              </p>
            )}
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
            <Button variant="secondary" onClick={() => (entry ? finish() : setDialog('reset'))}>
              {entry ? '수정 취소' : '새로 쓰기'}
            </Button>
            <Button type="submit">다음</Button>
          </div>
        </form>
      )}
      <ConfirmDialog
        open={dialog === 'publish'}
        title={entry ? '수정한 내용을 저장할까요?' : '이 탭에 사연을 올릴까요?'}
        description="이 탭에만 저장돼요. 새 내용을 보내려면 저장 후 링크를 공유해 주세요."
        confirmLabel={entry ? '저장하기' : '올리기'}
        onClose={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null);
          try {
            const id = publish(value, entry);
            record(entry ? 'edit' : 'publish');
            finish();
            router.replace('/polls/new?mine=1&item=' + id);
            window.scrollTo(0, 0);
          } catch {
            setError(
              entry
                ? '저장하지 못했어요. 사연 상태와 마감 시간을 확인해 주세요.'
                : '저장하지 못했어요. 브라우저의 저장 설정을 확인해 주세요.',
            );
          }
        }}
      />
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
        title="판결 이유를 준비할까요?"
        description="다음 화면에서 이유를 편집하거나 AI에 생성을 요청할 수 있어요."
        confirmLabel="이유 확인하기"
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
