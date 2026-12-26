'use client';

// 실제 사연 판결. 판결 카드·확인창·결과 시트는 JuryFlow가 그리고, 여기서 API를 읽고 쓴다.
// 개발 환경에서는 msw-로 시작하는 사연에만 목이 응답한다.
import { onlineManager, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApiError } from '@/api/error';
import { buildKakaoStartUrl } from '@/api/auth/api';
import { LoginPrompt } from '@/components/auth/login-prompt';
import { useAccount } from '@/components/member/use-account';
import { InstallPrompt } from '@/components/pwa/install-prompt';
import { canOfferInstall } from '@/components/pwa/install-store';
import { Button } from '@/components/ui/button';
import { queryKeys } from '@/api/keys';
import type { PollDetail, ViewerState } from '@/api/poll/schema';
import {
  getNextPollFor,
  getViewerPoll,
  getVotableSlug,
  getVoteResult,
  passPoll,
  submitVote,
  VoteSavedError,
} from '@/api/vote/api';
import type { VoteResult } from '@/api/vote/schema';
import { FirstGuide } from '@/components/ui/how-to-use-overlay';
import { useToast } from '@/components/ui/toast';
import { JuryFlow, type PassMethod } from './court/flow';
import { fromPoll } from './court/from-api';
import { fromVoteResult, toVoteRequest } from './court/model';
import { OpinionsSheet } from './court/opinions-sheet';
import { voteErrorText } from './court/vote-error';
import {
  countVote,
  hideReported,
  isReported,
  takeInstallAsk,
  takeLoginOffer,
  useReported,
} from './device-store';
import { Gone, goneFromCode, type GoneReason } from './gone';
import { CourtLoading } from './loading';
import { ReportSheet } from './report-sheet';
import { track } from '@/lib/analytics';
import { requestPointToasts } from '@/components/member/point-notifications';
import { useShareLink } from './share-link';

// 상세는 404여도 한 번 더 읽는다. 개발 서버에서는 첫 화면의 요청이 MSW 준비보다 먼저 나가
// Next의 404를 받는 일이 있다(QueryProvider의 대기가 서버에서 그린 화면에는 적용되지 않음).
const retryOnce = { retry: (count: number) => count < 1, retryDelay: 400 };

const lockedText: Partial<Record<ViewerState, string>> = {
  AUTHOR: '내 사연이라 판결할 수 없어요.',
  CLOSED: '판결이 마감된 사연이에요.',
};

// 다음으로 볼 사연이 없거나 이 사연을 볼 수 없을 때의 버튼.
function Leave({ onNext }: { onNext?: () => void }) {
  const router = useRouter();
  return (
    <>
      {onNext ? (
        <Button onClick={onNext}>다른 사연 판결하기</Button>
      ) : (
        <Button onClick={() => router.push('/polls/new')}>사연 올리기</Button>
      )}
      <Button variant="secondary" onClick={() => router.push('/')}>
        목록
      </Button>
    </>
  );
}

export function NoMorePolls() {
  return (
    <Gone reason="empty">
      <Leave />
    </Gone>
  );
}

// 삭제·숨김된 사연. 피드로 돌아가거나 다른 사연을 판결한다.
export function PollGone({ reason }: { reason: GoneReason }) {
  const router = useRouter();
  return (
    <Gone reason={reason}>
      <Leave onNext={() => router.push('/polls')} />
    </Gone>
  );
}

const missing = (error: unknown) =>
  error instanceof ApiError && error.status === 404 ? goneFromCode(error.code) : null;

export function PollJury({ poll }: { poll: PollDetail }) {
  const slug = poll.slug;
  const router = useRouter();
  const search = useSearchParams();
  const ref = search.get('ref') ?? undefined;
  const queryClient = useQueryClient();
  const [now] = useState(() => Date.now());
  // 방금 제출한 정도형 점수와 기타 의견. 결과 응답에는 없어 이 화면에서만 보여 준다.
  const [mine, setMine] = useState<{ score: number | null; opinion: string }>();
  const [notice, setNotice] = useState('');
  const [finished, setFinished] = useState(false);
  const [panel, setPanel] = useState<'report' | 'opinions' | null>(null);
  const [showToast, toast] = useToast();
  const [, share] = useShareLink(slug, showToast);
  const reported = useReported(slug);
  const account = useAccount();
  const [justVoted, setJustVoted] = useState(false);
  // 결과를 떠날 때 여는 안내와, 닫으면 이어서 할 일.
  const [offer, setOffer] = useState<{ kind: 'login' | 'install'; then?: () => void } | null>(null);

  // Next는 떠난 화면을 숨겨 두었다가 다시 보여 준다. 「모두 봤어요」가 남아 있지 않게 떠날 때 되돌린다.
  useEffect(() => () => setFinished(false), []);

  // 이미 받은 카드는 그대로 두고 알리기만 한다. 고른 값과 적은 의견을 지킨다.
  useEffect(
    () =>
      onlineManager.subscribe((online) =>
        showToast(online ? '다시 연결됐어요' : '연결이 끊겼어요'),
      ),
    [showToast],
  );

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

  function refreshVoteActivity(announce: boolean) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.votesToday() });
    if (account.status === 'member') {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.profile() });
      if (announce) requestPointToasts(true);
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.allPolls() });
    }
  }

  // announce는 이 화면에서 방금 판결했을 때만 켠다. 다른 탭에서 한 판결은 알리지 않는다.
  function settle(data: VoteResult, announce: boolean) {
    refreshVoteActivity(announce);
    queryClient.setQueryData(queryKeys.me.result(slug), data);
    queryClient.setQueryData(queryKeys.me.viewer(slug), {
      ...current,
      viewerState: 'VOTED',
      voteCount: data.totalVotes,
    });
  }
  // 판결은 저장됐는데 결과를 아직 못 읽었다. 판결한 상태로 두고 결과는 다시 읽는다.
  function markVoted(announce: boolean) {
    refreshVoteActivity(announce);
    queryClient.setQueryData(queryKeys.me.viewer(slug), { ...current, viewerState: 'VOTED' });
    queryClient.invalidateQueries({ queryKey: queryKeys.me.result(slug) });
  }
  const vote = useMutation({
    mutationFn: (body: Parameters<typeof submitVote>[1]) => submitVote(slug, body),
    onSuccess: (data) => {
      track('vote_submitted');
      settle(data, true);
    },
  });

  // left는 지금 카드가 화면에서 나가는 움직임이다. 다음 사연은 그동안 미리 찾는다.
  async function goNext(left?: Promise<void>) {
    try {
      const next = await getNextPollFor(slug);
      const href = next && '/polls/' + encodeURIComponent(next.slug);
      if (href) router.prefetch(href);
      await left;
      if (href) router.push(href);
      else setFinished(true);
    } catch {
      await left;
      // 판결 탭에서 볼 수 있는 사연을 처음부터 다시 찾는다.
      router.push('/polls');
    }
  }

  // 방금 판결한 결과를 떠날 때 안내한다. 비회원의 첫 판결에는 로그인을, 세 번째부터는 설치를 한 번씩 권한다.
  function leaveResult(then?: () => void) {
    if (justVoted && account.status === 'guest' && takeLoginOffer())
      setOffer({ kind: 'login', then });
    else if (justVoted && canOfferInstall() && takeInstallAsk())
      setOffer({ kind: 'install', then });
    else then?.();
  }

  function closeOffer() {
    setOffer(null);
    offer?.then?.();
  }

  async function pass(via: PassMethod, left: Promise<void>) {
    setNotice('');
    try {
      await passPoll(slug);
      track('poll_passed', { pass_method: via });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VOTE_ALREADY_EXISTS') {
        await viewer.refetch();
        return false;
      }
      if (!(error instanceof ApiError) || error.status >= 500) {
        setNotice('패스하지 못했어요. 다시 시도해 주세요.');
        return false;
      }
    }
    await goNext(left);
    return true;
  }

  if (finished) return <NoMorePolls />;
  if (reported)
    return (
      <Gone reason="reported">
        <Leave onNext={() => void goNext()} />
      </Gone>
    );
  // 서버가 저장해 둔 상세보다 늦게 지워지거나 가려졌다.
  const gone = missing(viewer.error);
  if (gone) return <PollGone reason={gone} />;

  // 공유 링크로 온 마감 사연은 결과부터 보여 준다.
  const landing = !!ref && state === 'CLOSED';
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
    <>
      <JuryFlow
        story={story}
        jurors={current.voteCount}
        result={view ?? null}
        locked={locked}
        share={{ label: '사연 링크 복사하기', start: () => void share() }}
        landing={(!!ref && poll.closed) || search.get('view') === 'result'}
        status={
          landing && (
            <p role="status" className="text-label-sm-strong text-ink text-center">
              이미 마감된 사연이에요
            </p>
          )
        }
        nextLabel={landing ? '다른 사연 판결하러 가기' : undefined}
        overlay={toast}
        suspended={panel === 'report'}
        onShowOpinions={() => setPanel('opinions')}
        onReportStory={state === 'AUTHOR' ? undefined : () => setPanel('report')}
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
            setJustVoted(true);
            countVote();
            return null;
          } catch (error) {
            if (error instanceof VoteSavedError) {
              track('vote_submitted');
              setJustVoted(true);
              countVote();
              markVoted(true);
              return null;
            }
            // 다른 탭에서 이미 판결했으면 저장된 결과를 보여 준다. 결과를 못 읽어도 다시 제출하지 않는다.
            if (error instanceof ApiError && error.code === 'VOTE_ALREADY_EXISTS') {
              setMine(undefined);
              const data = await getVoteResult(slug).catch(() => null);
              if (data) settle(data, false);
              else markVoted(false);
              return null;
            }
            if (error instanceof ApiError && error.code === 'VOTE_POLL_CLOSED') viewer.refetch();
            return voteErrorText(error instanceof ApiError ? error.code : undefined);
          }
        }}
        onPass={pass}
        onNext={landing ? () => router.push('/polls') : () => leaveResult(() => void goNext())}
        onResultClose={() => leaveResult()}
      />
      {offer?.kind === 'install' && <InstallPrompt onClose={closeOffer} />}
      {offer?.kind === 'login' && (
        <LoginPrompt
          eyebrow="첫 판결 완료"
          note="첫 판결 후 30분 안에 로그인하면 이번 판결 포인트도 받을 수 있어요. 계정당 한 번만 가능해요."
          href={buildKakaoStartUrl({
            returnTo: '/polls/' + encodeURIComponent(slug) + '/result',
            fromFirstVote: true,
          })}
          onClose={closeOffer}
        />
      )}
      {/* 결과를 먼저 보여 줄 사연인지 확인한 뒤에 안내를 연다. */}
      {!viewer.isPending && <FirstGuide />}
      {panel === 'opinions' && <OpinionsSheet slug={slug} onClose={() => setPanel(null)} />}
      {panel === 'report' && (
        <ReportSheet
          targetType="POLL"
          targetId={slug}
          onClose={() => setPanel(null)}
          onReported={() => {
            setPanel(null);
            hideReported(slug);
          }}
        />
      )}
    </>
  );
}

function LoadFailed({ retry }: { retry: () => void }) {
  return (
    <div className="poll-browse-panel mt-3 grid gap-3">
      <p role="status">사연을 불러오지 못했어요.</p>
      <Button onClick={retry}>다시 시도</Button>
    </div>
  );
}

// 연결이 끊겨 요청이 멈춘 상태. 다시 연결되면 TanStack Query가 이어서 보낸다.
function Offline({ retry }: { retry: () => void }) {
  return (
    <div className="poll-browse-panel mt-3" role="status">
      <h2>연결이 끊겼어요</h2>
      <p>판결은 연결된 뒤에 저장돼요. 와이파이나 데이터를 확인해 주세요.</p>
      <Button
        onClick={() => {
          // 브라우저가 연결을 알리지 않았을 수 있어 지금 상태를 다시 읽는다.
          onlineManager.setOnline(navigator.onLine);
          retry();
        }}
      >
        다시 시도
      </Button>
    </div>
  );
}

// 판결 탭. 아직 판결하지 않은 가장 최근 사연으로 보낸다.
export function CourtEntry() {
  const router = useRouter();
  const first = useQuery({
    queryKey: queryKeys.me.court(),
    queryFn: () => getVotableSlug(isReported),
    // 판결할 때마다 답이 달라져 저장해 둔 값을 쓰지 않는다.
    staleTime: 0,
    gcTime: 0,
  });
  const slug = first.isFetching ? undefined : first.data;
  useEffect(() => {
    if (slug) router.replace('/polls/' + encodeURIComponent(slug));
  }, [slug, router]);

  if (first.fetchStatus === 'paused') return <Offline retry={() => void first.refetch()} />;
  if (slug === null) return <NoMorePolls />;
  if (first.isError && !first.isFetching) return <LoadFailed retry={() => void first.refetch()} />;
  return <CourtLoading label="판결할 사연을 찾고 있어요." />;
}

// 서버에서 사연을 받지 못했을 때 브라우저에서 한 번 더 받는다(서버 쪽 일시 오류, 개발 서버의 HMR 뒤 MSW).
export function PollJuryLoader({ slug }: { slug: string }) {
  const viewer = useQuery({
    queryKey: queryKeys.me.viewer(slug),
    queryFn: () => getViewerPoll(slug),
    ...retryOnce,
  });
  if (viewer.data) return <PollJury poll={viewer.data} />;
  if (viewer.fetchStatus === 'paused') return <Offline retry={() => void viewer.refetch()} />;
  if (viewer.isError) {
    const gone = missing(viewer.error);
    if (gone) return <PollGone reason={gone} />;
    return <LoadFailed retry={() => void viewer.refetch()} />;
  }
  return <CourtLoading />;
}
