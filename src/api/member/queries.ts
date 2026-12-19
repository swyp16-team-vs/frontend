import { clearDraft } from '../poll/draft';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getMe,
  getNicknameCandidates,
  confirmNickname,
  changeProfileImage,
  withdrawMember,
  WITHDRAWN_STORAGE_KEY,
} from './api';
import { getMyPolls, getMyRecord, type MyPollStatus } from './polls';
import {
  createPoll,
  deletePoll,
  editPoll,
  getMyPoll,
  issueShareToken,
  retryAiVerdict,
} from '../poll/manage';
import type { EditPollRequest } from '../poll/edit';
import type { MyPollDetail } from '../poll/schema';
import { getVoteResult } from '../vote/api';
import { queryKeys } from '../keys';
import type { ConfirmNicknameRequest, MemberProfile, WithdrawRequest } from './types';

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me.profile(),
    queryFn: getMe,
  });
}

// 후보는 서버에 저장되지 않는다. 누를 때마다 새로 뽑는다.
export function useDrawNickname() {
  return useMutation({ mutationFn: getNicknameCandidates });
}

function useUpdateProfile() {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.me.profile();
  return async (change: Partial<MemberProfile['data']>) => {
    // 먼저 보낸 조회가 늦게 와서 바꾼 값을 되돌리지 않게 한다.
    await queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData<MemberProfile>(
      queryKey,
      (current) => current && { data: { ...current.data, ...change } },
    );
  };
}

export function useConfirmNickname() {
  const update = useUpdateProfile();
  return useMutation({
    mutationFn: (data: ConfirmNicknameRequest) => confirmNickname(data),
    onSuccess: ({ data }) => update({ nickname: data.nickname }),
  });
}

export function useChangeProfileImage() {
  const update = useUpdateProfile();
  return useMutation({
    mutationFn: changeProfileImage,
    onSuccess: ({ imgProfile }) => update({ imgProfile }),
  });
}

export function useMyRecord() {
  return useQuery({ queryKey: queryKeys.me.polls('record'), queryFn: getMyRecord });
}

export function useMyPolls(status: MyPollStatus) {
  return useInfiniteQuery({
    queryKey: queryKeys.me.polls(status),
    queryFn: ({ pageParam }) => getMyPolls({ status, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: ({ meta }) => (meta.hasNext ? meta.page + 1 : undefined),
  });
}

const AI_POLL_MS = 5_000;

// 내 사연 시트. 열 때마다 새로 읽고, AI 판결을 만드는 동안에만 다시 확인한다.
export function useMyPoll(slug: string) {
  return useQuery({
    queryKey: queryKeys.me.poll(slug),
    queryFn: () => getMyPoll(slug),
    staleTime: 0,
    refetchInterval: ({ state }) =>
      state.data?.aiVerdictStatus === 'PENDING' ? AI_POLL_MS : false,
  });
}

export function useMyPollResult(slug: string, waitForAi: boolean) {
  return useQuery({
    queryKey: queryKeys.me.result(slug),
    queryFn: () => getVoteResult(slug),
    staleTime: 0,
    refetchInterval: ({ state }) =>
      waitForAi && state.data && !state.data.aiResult ? AI_POLL_MS : false,
  });
}

export function useRefreshMyPoll(slug: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [
        queryKeys.me.poll(slug),
        queryKeys.me.result(slug),
        queryKeys.me.viewer(slug),
        queryKeys.me.allPolls(),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
}

export function useCreatePoll() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPoll,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.profile() });
      return queryClient.invalidateQueries({ queryKey: queryKeys.me.allPolls() });
    },
  });
}

export function useEditPoll(slug: string) {
  return useMutation({ mutationFn: (body: EditPollRequest) => editPoll(slug, body) });
}

// 시트를 닫은 뒤에도 목록을 새로 읽도록 여기서 무효화한다.
export function useDeletePoll(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deletePoll(slug),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.profile() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.allPolls() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.viewer(slug) });
    },
  });
}

// 접수되면 현황을 PENDING으로 바꿔 useMyPoll과 useMyPollResult가 다시 확인하게 한다.
export function useRetryAiVerdict(slug: string) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.me.poll(slug);
  return useMutation({
    mutationFn: () => retryAiVerdict(slug),
    onSuccess: async ({ aiVerdictStatus, remainingRetries }) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<MyPollDetail>(
        queryKey,
        (current) =>
          current && { ...current, aiVerdictStatus, aiVerdictRetriesRemaining: remainingRetries },
      );
    },
  });
}

// 토큰은 공유자와 사연마다 하나라 한 번 받으면 다시 쓴다.
export function useShareToken(slug: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.fetchQuery({
      queryKey: queryKeys.shareToken(slug),
      queryFn: () => issueShareToken(slug),
      staleTime: Infinity,
      retry: false,
    });
}

export function useWithdrawMember() {
  return useMutation({
    mutationFn: (data: WithdrawRequest) => withdrawMember(data),
    onSuccess: () => {
      try {
        clearDraft(localStorage);
        sessionStorage.setItem(WITHDRAWN_STORAGE_KEY, '1');
      } catch {
        window.alert(
          '탈퇴했지만 이 기기에 쓰던 사연이 남아 있을 수 있어요. 브라우저에서 사이트 데이터를 지워 주세요.',
        );
      }
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      location.href = '/'; // 탈퇴 후 전체 새로고침으로 세션·캐시 초기화
    },
  });
}
