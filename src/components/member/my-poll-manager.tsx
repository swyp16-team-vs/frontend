'use client';

import { useRouter } from 'next/navigation';
import { type RefObject, useState } from 'react';
import { ApiError } from '@/api/error';
import {
  useMyPoll,
  useMyPollResult,
  useRefreshMyPoll,
  useRetryAiVerdict,
  useShareToken,
} from '@/api/member/queries';
import { categories, type MyPoll, type MyPollDetail } from '@/api/poll/schema';
import { deadlineLabel, fromVoteResult, type CourtStory } from '../poll/court/model';
import { ResultSheet } from '../poll/court/result';
import { Button } from '../ui/button';
import { useToast } from '../ui/toast';
import { LoadError } from './account-gate';
import { Character } from './character';
import { GuestPrompt } from './guest-prompt';
import { PollEditor } from './poll-editor';
import './my-poll-manager.css';

// Safari는 누른 뒤 응답을 기다리면 복사를 막는다. 쓰기를 먼저 시작하고 내용은 나중에 넘긴다.
async function copyLater(text: Promise<string>) {
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
    const blob = text.then((value) => new Blob([value], { type: 'text/plain' }));
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
  } else await navigator.clipboard.writeText(await text);
}

function toStory(card: MyPoll, detail: MyPollDetail | undefined, now: number): CourtStory {
  const poll = detail ?? card;
  return {
    title: poll.title,
    category: categories[poll.category],
    mode: poll.judgeType,
    A: detail?.optionA ?? '',
    B: detail?.optionB ?? '',
    body: detail?.body ?? '',
    left: deadlineLabel(poll.expiresAt, now, poll.closed),
    reasons: { A: [], B: [] },
  };
}

// 시안의 「삭제된 사연」·「가려진 사연」 안내. 다시 시도해도 같으므로 내 사연 목록으로 보낸다.
const GONE = {
  deleted: {
    image: 4,
    title: '삭제된 사연입니다',
    note: '글쓴이가 지운 사연은 다시 볼 수 없어요.',
  },
  missing: { image: 4, title: '사연을 찾을 수 없어요', note: '지워졌거나 주소가 바뀐 사연이에요.' },
  other: { image: 6, title: '내 사연이 아니에요', note: '내가 올린 사연만 관리할 수 있어요.' },
  hidden: {
    image: 6,
    title: '신고가 쌓여 가려진 사연이에요',
    note: '운영진이 검토하고 있어요.',
  },
  pending: {
    image: 6,
    title: '운영진이 검토 중인 사연이에요',
    note: '검토가 끝나면 다시 볼 수 있어요.',
  },
} as const;

function goneReason(error: unknown, poll: MyPollDetail | undefined): keyof typeof GONE | null {
  if (error instanceof ApiError) {
    if (error.status === 404) return error.code === 'POLL_DELETED' ? 'deleted' : 'missing';
    if (error.status === 403) return 'other';
  }
  if (poll?.visibility === 'HIDDEN') return 'hidden';
  return poll?.visibility === 'PENDING' ? 'pending' : null;
}

function Gone({ reason, onLeave }: { reason: keyof typeof GONE; onLeave: () => void }) {
  const { image, title, note } = GONE[reason];
  return (
    <div className="manage-gone" role="alert">
      <Character image={image} className="manage-gone-art" />
      <h3>{title}</h3>
      <p>{note}</p>
      <Button onClick={onLeave}>내 사연 목록 보기</Button>
    </div>
  );
}

function retryError(error: unknown) {
  if (error instanceof ApiError)
    switch (error.code) {
      case 'AI_VERDICT_NOT_RETRYABLE':
        return 'AI 판결 상태가 바뀌어서 다시 확인했어요';
      case 'POLL_ALREADY_CLOSED':
        return '마감된 사연은 AI 판결을 다시 시도할 수 없어요';
      case 'AI_VERDICT_ATTEMPTS_EXHAUSTED':
      case 'AI_VERDICT_RETRY_LIMIT_EXCEEDED':
        return '더 이상 다시 시도할 수 없어요';
      case 'COMMON_RATE_LIMITED':
        return '요청이 많아요. 잠시 후 다시 시도해 주세요';
    }
  return '다시 시도하지 못했어요. 잠시 후 다시 눌러 주세요';
}

const signedOut = (error: unknown) => error instanceof ApiError && error.status === 401;

export function MyPollManager({
  card,
  returnFocusRef,
  onClose,
}: {
  card: MyPoll;
  returnFocusRef: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const { slug } = card;
  const [now] = useState(() => Date.now());
  const [editing, setEditing] = useState<MyPollDetail | null>(null);
  const [sharing, setSharing] = useState(false);
  const [showToast, toast] = useToast();
  const refresh = useRefreshMyPoll(slug);
  const getToken = useShareToken(slug);
  const retryAi = useRetryAiVerdict(slug);
  const router = useRouter();
  const detail = useMyPoll(slug);
  const result = useMyPollResult(slug, detail.data?.aiVerdictStatus !== 'FAILED');

  const poll = detail.data;
  const story = toStory(card, poll, now);
  const closed = story.left.text === '마감';
  const view = poll && result.data ? fromVoteResult(result.data, now) : null;
  const guest = signedOut(detail.error) || signedOut(result.error);
  const gone = goneReason(detail.error, poll);
  const failed =
    (detail.isError && !poll && !detail.isFetching) ||
    // 현황이 끝나야 왜 결과를 못 읽었는지 알 수 있다.
    (result.isError && !result.data && !result.isFetching && !detail.isFetching);

  async function share() {
    if (sharing) return;
    setSharing(true);
    const base = location.origin + '/polls/' + encodeURIComponent(slug);
    const link = getToken().then(
      (token) => base + '?ref=' + encodeURIComponent(token),
      (error) => {
        // 볼 수 없는 사연은 보내지 않는다. 그 밖의 실패는 유입만 세지 못할 뿐 링크는 열린다.
        if (error instanceof ApiError && error.status === 404) throw error;
        return base;
      },
    );
    let hidden = false;
    link.catch(() => (hidden = true));
    try {
      await copyLater(link);
      showToast('링크를 복사했어요');
    } catch {
      showToast(
        hidden
          ? '지금은 공유할 수 없는 사연이에요'
          : '링크를 복사하지 못했어요. 다시 시도해 주세요',
      );
    } finally {
      setSharing(false);
    }
  }

  async function retryVerdict() {
    if (retryAi.isPending) return;
    try {
      await retryAi.mutateAsync();
    } catch (error) {
      // 이미 끝났거나 횟수를 다 썼으면 새 상태를 읽어 버튼을 맞춘다.
      if (error instanceof ApiError && error.status < 500) await refresh();
      showToast(retryError(error));
    }
  }

  function leaveToList() {
    onClose();
    void refresh();
    router.push('/me/polls');
  }

  function leaveEditor(message: string) {
    setEditing(null);
    showToast(message);
    void refresh();
  }

  if (editing)
    return (
      <PollEditor
        poll={editing}
        returnFocusRef={returnFocusRef}
        onClose={() => setEditing(null)}
        onDone={leaveEditor}
      />
    );

  const empty = view?.total === 0 && !closed;
  return (
    <ResultSheet
      open
      story={story}
      result={guest || gone ? null : view}
      overlay={toast}
      returnFocusRef={returnFocusRef}
      onClose={onClose}
      status={
        guest ? (
          <GuestPrompt />
        ) : gone ? (
          <Gone reason={gone} onLeave={leaveToList} />
        ) : view ? undefined : failed ? (
          <LoadError
            message="사연을 불러오지 못했어요."
            retry={() => {
              void detail.refetch();
              void result.refetch();
            }}
          />
        ) : (
          <p className="my-note" role="status">
            사연을 불러오고 있어요.
          </p>
        )
      }
      author={{
        ai: {
          writing: retryAi.isPending || poll?.aiVerdictStatus !== 'FAILED',
          closed,
          retriesLeft: poll?.aiVerdictRetriesRemaining ?? 0,
          retry: () => void retryVerdict(),
        },
        note: poll && (
          <p className="manage-edit">
            {poll.canEdit && !closed ? (
              <>
                첫 판결 전까지 고칠 수 있어요
                <button type="button" onClick={() => setEditing(poll)}>
                  수정하기
                </button>
              </>
            ) : closed ? (
              '판결이 끝난 사연은 고칠 수 없어요'
            ) : poll.voteCount > 0 ? (
              '판결이 시작돼서 고칠 수 없어요'
            ) : (
              '지금은 고칠 수 없어요'
            )}
          </p>
        ),
        footer: !guest && !gone && (
          <>
            {empty && (
              <p className="manage-tip">친구에게 링크를 보내면 판결과 이유, 기타 의견이 쌓여요</p>
            )}
            <Button className="w-full" loading={sharing} onClick={() => void share()}>
              {!sharing && (
                <svg className="manage-share" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
                </svg>
              )}
              {closed ? '결과 공유하기' : '친구에게 판결 부탁하기'}
            </Button>
          </>
        ),
      }}
    />
  );
}
