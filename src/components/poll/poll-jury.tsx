'use client';

// 실제 사연 판결. 체험판과 같은 판결 카드·확인창·결과 시트(JuryFlow)를 쓰고 데이터만 API에서 읽는다.
// 판결 API는 BE에 아직 없어 개발 환경에서는 MSW(msw- 사연)로만 확인했다.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ApiError } from '@/api/error';
import { Button } from '@/components/ui/button';
import { queryKeys } from '@/api/keys';
import type { PollDetail, ViewerState } from '@/api/poll/schema';
import {
  getNextPollFor,
  getViewerPoll,
  getVoteResult,
  passPoll,
  submitVote,
  VoteSavedError,
} from '@/api/vote/api';
import type { VoteResult } from '@/api/vote/schema';
import { JuryFlow, type ShareHandle } from './court/flow';
import { fromPoll } from './court/from-api';
import { fromVoteResult, toVoteRequest } from './court/model';

// 명세의 오류 코드별 안내. 선택과 입력은 그대로 두고 다시 시도하게 한다.
function voteError(error: unknown) {
  if (!(error instanceof ApiError)) return '연결이 끊겼어요. 다시 시도해 주세요.';
  switch (error.code) {
    case 'VOTE_OTHER_OPINION_REJECTED':
      return '기타 의견에 쓸 수 없는 표현이 있어요. 고쳐서 다시 제출해 주세요.';
    case 'VOTE_INVALID_REQUEST':
      return '고른 내용을 다시 확인해 주세요.';
    case 'VOTE_OWN_POLL':
      return '내 사연에는 판결할 수 없어요.';
    case 'VOTE_POLL_CLOSED':
      return '판결이 마감된 사연이에요.';
    case 'POLL_NOT_FOUND':
      return '볼 수 없는 사연이에요.';
    default:
      return '판결을 저장하지 못했어요. 다시 시도해 주세요.';
  }
}

// 상세는 404여도 한 번 더 읽는다. 개발 서버에서는 첫 화면의 요청이 MSW 준비보다 먼저 나가
// Next의 404를 받는 일이 있다(QueryProvider의 대기가 서버에서 그린 화면에는 적용되지 않음).
const retryOnce = { retry: (count: number) => count < 1, retryDelay: 400 };

const lockedText: Partial<Record<ViewerState, string>> = {
  AUTHOR: '내 사연이라 판결할 수 없어요.',
  CLOSED: '판결이 마감된 사연이에요.',
};

// navigator.share를 먼저 쓰고, 안 될 때만 복사한다.
function useLinkShare(slug: string, title: string): ShareHandle {
  const [message, setMessage] = useState('');
  async function start() {
    setMessage('');
    const url = location.origin + '/polls/' + encodeURIComponent(slug);
    try {
      if (navigator.share)
        await navigator.share({ title, text: '이 사연, 너라면 몇 대 몇이야?', url });
      else {
        await navigator.clipboard.writeText(url);
        setMessage('링크를 복사했어요.');
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setMessage('공유할 수 없어요. 주소창의 링크를 복사해 주세요.');
    }
  }
  return {
    label: '사연 공유하기',
    start,
    ui: message ? (
      <p role="status" className="text-caption-regular text-text-3 text-center">
        {message}
      </p>
    ) : undefined,
  };
}

export function PollJury({ poll }: { poll: PollDetail }) {
  const slug = poll.slug;
  const router = useRouter();
  const ref = useSearchParams().get('ref') ?? undefined;
  const queryClient = useQueryClient();
  const [now] = useState(() => Date.now());
  // 방금 제출한 정도형 점수와 기타 의견. 결과 응답에는 없어 이 화면에서만 보여 준다.
  const [mine, setMine] = useState<{ score: number | null; opinion: string }>();
  const [notice, setNotice] = useState('');
  const share = useLinkShare(slug, poll.title);

  // 서버에서 받은 상세는 익명 기준이라 내 판결 여부는 브라우저에서 다시 읽는다.
  const viewer = useQuery({
    queryKey: queryKeys.me.viewer(slug),
    queryFn: () => getViewerPoll(slug),
    ...retryOnce,
  });
  const current = viewer.data ?? poll;
  const state = current.viewerState;
  const result = useQuery({
    queryKey: queryKeys.me.result(slug),
    queryFn: () => getVoteResult(slug),
    enabled: viewer.isSuccess && state !== 'VOTABLE',
  });
  const story = fromPoll(current, now);

  function settle(data: VoteResult) {
    queryClient.setQueryData(queryKeys.me.result(slug), data);
    queryClient.setQueryData(queryKeys.me.viewer(slug), {
      ...current,
      viewerState: 'VOTED',
      voteCount: data.totalVotes,
    });
  }
  // 판결은 저장됐는데 결과를 아직 못 읽었다. 판결한 상태로 두고 결과는 다시 읽는다.
  function markVoted() {
    queryClient.setQueryData(queryKeys.me.viewer(slug), { ...current, viewerState: 'VOTED' });
    queryClient.invalidateQueries({ queryKey: queryKeys.me.result(slug) });
  }
  const vote = useMutation({
    mutationFn: (body: Parameters<typeof submitVote>[1]) => submitVote(slug, body),
    onSuccess: settle,
  });

  async function goNext() {
    try {
      const next = await getNextPollFor(slug);
      router.push(next ? '/polls/' + encodeURIComponent(next.slug) : '/');
    } catch {
      router.push('/');
    }
  }

  async function pass() {
    setNotice('');
    try {
      await passPoll(slug);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VOTE_ALREADY_EXISTS') {
        await viewer.refetch();
        return;
      }
      if (!(error instanceof ApiError) || error.status >= 500) {
        setNotice('패스하지 못했어요. 다시 시도해 주세요.');
        return;
      }
    }
    await goNext();
  }

  const view = result.data && fromVoteResult(result.data, now, mine);
  // 볼 수 없는 결과(403)는 다시 불러와도 같으니 버튼을 숨긴다.
  const resultForbidden = result.error instanceof ApiError && result.error.status === 403;
  const locked =
    lockedText[state] ??
    (state === 'VOTED' && !view
      ? result.isError
        ? resultForbidden
          ? '아직 판결 결과를 볼 수 없어요.'
          : '판결 결과를 불러오지 못했어요.'
        : '판결 결과를 불러오고 있어요.'
      : undefined);

  return (
    <JuryFlow
      story={story}
      jurors={current.voteCount}
      result={view ?? null}
      locked={locked}
      share={share}
      notice={
        notice ? (
          <p role="status" className="text-caption-bold text-status-danger text-center">
            {notice}
          </p>
        ) : result.isError && state !== 'VOTABLE' && !resultForbidden ? (
          <button
            type="button"
            className="text-label-sm text-text-2 min-h-(--size-hit) self-center px-3 underline underline-offset-4"
            onClick={() => result.refetch()}
          >
            결과 다시 불러오기
          </button>
        ) : undefined
      }
      onSubmit={async (s) => {
        setMine({ score: s.score, opinion: s.opinion });
        try {
          await vote.mutateAsync(toVoteRequest(story, s, ref));
          return null;
        } catch (error) {
          if (error instanceof VoteSavedError) {
            markVoted();
            return null;
          }
          // 다른 탭에서 이미 판결했으면 저장된 결과를 보여 준다. 결과를 못 읽어도 다시 제출하지 않는다.
          if (error instanceof ApiError && error.code === 'VOTE_ALREADY_EXISTS') {
            setMine(undefined);
            const data = await getVoteResult(slug).catch(() => null);
            if (data) settle(data);
            else markVoted();
            return null;
          }
          if (error instanceof ApiError && error.code === 'VOTE_POLL_CLOSED') viewer.refetch();
          return voteError(error);
        }
      }}
      onPass={pass}
      onNext={goNext}
    />
  );
}

// 서버에서 사연을 받지 못했을 때 브라우저에서 한 번 더 받는다(서버 쪽 일시 오류, 개발 서버의 HMR 뒤 MSW).
export function PollJuryLoader({ slug }: { slug: string }) {
  const viewer = useQuery({
    queryKey: queryKeys.me.viewer(slug),
    queryFn: () => getViewerPoll(slug),
    ...retryOnce,
  });
  if (viewer.data) return <PollJury poll={viewer.data} />;
  if (viewer.isError) {
    const missing = viewer.error instanceof ApiError && viewer.error.status === 404;
    return (
      <div className="poll-browse-panel mt-3 grid gap-3">
        <p role="status">{missing ? '볼 수 없는 사연이에요.' : '사연을 불러오지 못했어요.'}</p>
        {!missing && <Button onClick={() => viewer.refetch()}>다시 시도</Button>}
      </div>
    );
  }
  return (
    <p role="status" className="mt-3">
      사연을 불러오는 중이에요.
    </p>
  );
}
