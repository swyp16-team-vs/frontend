import { useInfiniteQuery } from '@tanstack/react-query';
import { queryKeys } from '../keys';
import { getOtherOpinions } from './api';

// 「의견 모두 보기」를 연 화면에서만 쓴다. 결과에는 최신 3개가 이미 들어 있다.
export function useOtherOpinions(slug: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.me.opinions(slug),
    queryFn: ({ pageParam }) => getOtherOpinions(slug, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: ({ nextCursor }) => nextCursor ?? undefined,
  });
}
