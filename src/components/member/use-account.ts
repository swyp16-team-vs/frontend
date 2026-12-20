import { useSyncExternalStore } from 'react';
import { ApiError } from '@/api/error';
import { useMe } from '@/api/member/queries';
import type { MemberProfile } from '@/api/member/types';

type Account =
  | { status: 'checking' }
  | { status: 'guest' }
  | { status: 'error'; retry: () => void }
  | { status: 'member'; profile: MemberProfile['data'] };

// 각 영역의 첫 렌더는 서버와 같은 확인 중 상태로 시작한다.
// 헤더가 먼저 받아 둔 회원 정보는 해당 영역의 hydration이 끝난 뒤 사용한다.
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

// 401만 비회원이다. 서버 오류를 로그아웃처럼 보여 주지 않는다.
export function useAccount(): Account {
  const { data, error, isFetching, refetch } = useMe();
  const hydrated = useSyncExternalStore(subscribe, clientReady, serverReady);
  if (!hydrated) return { status: 'checking' };
  if (error instanceof ApiError && error.status === 401) return { status: 'guest' };
  if (data) return { status: 'member', profile: data.data };
  if (error && !isFetching) return { status: 'error', retry: () => void refetch() };
  return { status: 'checking' };
}
