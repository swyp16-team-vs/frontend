import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getMe,
  getNicknameCandidates,
  confirmNickname,
  changeProfileImage,
  withdrawMember,
} from './api';
import { getMyPolls, getMyRecord, type MyPollStatus } from './polls';
import { queryKeys } from '../keys';
import type { ConfirmNicknameRequest, MemberProfile, WithdrawRequest } from './types';

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me.profile(),
    queryFn: getMe,
  });
}

export function useNicknameCandidates() {
  return useQuery({
    queryKey: queryKeys.me.nicknameCandidate(),
    queryFn: getNicknameCandidates,
    enabled: false, // 버튼 클릭 시 refetch()로만 호출
  });
}

export function useConfirmNickname() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ConfirmNicknameRequest) => confirmNickname(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.me.profile() });
    },
  });
}

export function useChangeProfileImage() {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.me.profile();
  return useMutation({
    mutationFn: changeProfileImage,
    onSuccess: async ({ imgProfile }) => {
      // 먼저 보낸 조회가 늦게 와서 바꾼 캐릭터를 되돌리지 않게 한다.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<MemberProfile>(
        queryKey,
        (current) => current && { data: { ...current.data, imgProfile } },
      );
    },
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

export function useWithdrawMember() {
  return useMutation({
    mutationFn: (data: WithdrawRequest) => withdrawMember(data),
    onSuccess: () => {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      location.href = '/'; // 탈퇴 후 전체 새로고침으로 세션·캐시 초기화
    },
  });
}
