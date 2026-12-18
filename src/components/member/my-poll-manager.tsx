'use client';

import { useRouter } from 'next/navigation';
import { type RefObject, useState } from 'react';
import { ApiError } from '@/api/error';
import {
  useDeletePoll,
  useMyPoll,
  useMyPollResult,
  useRefreshMyPoll,
  useRetryAiVerdict,
} from '@/api/member/queries';
import { categories, type MyPoll, type MyPollDetail } from '@/api/poll/schema';
import { deadlineLabel, fromVoteResult, type CourtStory } from '../poll/court/model';
import { OpinionsSheet } from '../poll/court/opinions-sheet';
import { ResultSheet } from '../poll/court/result';
import { Gone, type GoneReason } from '../poll/gone';
import { useShareLink } from '../poll/share-link';
import { Button } from '../ui/button';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { useToast } from '../ui/toast';
import { LoadError } from './account-gate';
import { GuestPrompt } from './guest-prompt';
import { PollEditor } from './poll-editor';
import './my-poll-manager.css';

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

function goneReason(error: unknown, poll: MyPollDetail | undefined): GoneReason | null {
  if (error instanceof ApiError) {
    if (error.status === 404) return error.code === 'POLL_DELETED' ? 'deleted' : 'missing';
    if (error.status === 403) return 'other';
  }
  if (poll?.visibility === 'HIDDEN') return 'hidden';
  return poll?.visibility === 'PENDING' ? 'pending' : null;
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
  const [deleting, setDeleting] = useState(false);
  const [viewingOpinions, setViewingOpinions] = useState(false);
  const [showToast, toast] = useToast();
  const [sharing, share] = useShareLink(slug, showToast);
  const remove = useDeletePoll(slug);
  const refresh = useRefreshMyPoll(slug);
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
    <>
      <ResultSheet
        open
        story={story}
        result={guest || gone ? null : view}
        overlay={toast}
        onShowOpinions={() => setViewingOpinions(true)}
        returnFocusRef={returnFocusRef}
        onClose={onClose}
        status={
          guest ? (
            <GuestPrompt />
          ) : gone ? (
            <Gone reason={gone} as="h3">
              <Button onClick={leaveToList}>내 사연 목록 보기</Button>
            </Gone>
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
            <>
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
              <button type="button" className="manage-delete" onClick={() => setDeleting(true)}>
                사연 삭제하기
              </button>
            </>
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
      {viewingOpinions && <OpinionsSheet slug={slug} onClose={() => setViewingOpinions(false)} />}
      <ConfirmDialog
        open={deleting}
        eyebrow="사연 삭제"
        title="이 사연을 지울까요?"
        description="삭제하면 투표 결과도 함께 사라지고 되돌릴 수 없어요."
        confirmLabel="삭제하기"
        confirmVariant="danger"
        onClose={() => {
          if (remove.isPending) return;
          remove.reset();
          setDeleting(false);
        }}
        onConfirm={async () => {
          try {
            await remove.mutateAsync();
            onClose();
          } catch {
            // 안내는 아래 오류 문구로 보여 주고 창을 열어 둔다.
          }
        }}
      >
        {remove.isError && (
          <p className="my-alert" role="alert">
            {signedOut(remove.error)
              ? '로그인이 끝났어요. 다시 로그인한 뒤 지워 주세요.'
              : '사연을 지우지 못했어요. 다시 시도해 주세요.'}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
