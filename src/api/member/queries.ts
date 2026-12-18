import { clearPollSession } from '../poll/draft';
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

export function useWithdrawMember() {
  return useMutation({
    mutationFn: (data: WithdrawRequest) => withdrawMember(data),
    onSuccess: () => {
      try {
        clearPollSession(sessionStorage);
        sessionStorage.setItem(WITHDRAWN_STORAGE_KEY, '1');
      } catch {
        window.alert('탈퇴했지만 이 탭에 작성한 내용이 남아 있을 수 있어요. 탭을 닫아 주세요.');
      }
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      location.href = '/'; // 탈퇴 후 전체 새로고침으로 세션·캐시 초기화
    },
  });
}
