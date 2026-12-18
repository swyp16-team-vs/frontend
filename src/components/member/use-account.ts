import { ApiError } from '@/api/error';
import { useMe } from '@/api/member/queries';
import type { MemberProfile } from '@/api/member/types';

type Account =
  | { status: 'checking' }
  | { status: 'guest' }
  | { status: 'error'; retry: () => void }
  | { status: 'member'; profile: MemberProfile['data'] };

// 401만 비회원이다. 서버 오류를 로그아웃처럼 보여 주지 않는다.
export function useAccount(): Account {
  const { data, error, isFetching, refetch } = useMe();
  if (error instanceof ApiError && error.status === 401) return { status: 'guest' };
  if (data) return { status: 'member', profile: data.data };
  if (error && !isFetching) return { status: 'error', retry: () => void refetch() };
  return { status: 'checking' };
}
