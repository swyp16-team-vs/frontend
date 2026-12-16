import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getMe,
  getNicknameCandidates,
  confirmNickname,
  getPollCounts,
  withdrawMember,
} from './api';
import { queryKeys } from '../keys';
import type { ConfirmNicknameRequest, WithdrawRequest } from './types';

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

export function usePollCounts() {
  return useQuery({
    queryKey: queryKeys.me.pollCounts(),
    queryFn: getPollCounts,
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

// 다른 탭에서 계정이 바뀔 수 있어 시트가 열릴 때와 재시도할 때 두 응답을 함께 갱신한다.
export function useMemberSummary() {
  return useQuery({
    queryKey: queryKeys.me.summary(),
    queryFn: async () => {
      const [profile, counts] = await Promise.allSettled([getMe(), getPollCounts()]);
      if (profile.status === 'rejected') throw profile.reason;
      return {
        profile: profile.value.data,
        count: counts.status === 'fulfilled' ? counts.value.data.pollCount : null,
      };
    },
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}
