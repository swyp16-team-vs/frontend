// 피드 주소와 카드 상태 규칙. Node 테스트가 바로 읽도록 타입 외의 import를 두지 않는다.
import type { PollCategory, PollPage, ViewerState } from './schema';

export type FeedFilter = { category?: PollCategory; open?: boolean };
type Card = PollPage['data'][number];

export function feedHref({ category, open }: FeedFilter) {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (open) params.set('open', '1');
  return params.size ? `/?${params}` : '/';
}

// 서버와 브라우저가 같은 목록을 읽도록 요청 값을 한곳에서 만든다.
export function feedParams({ category, open, cursor }: FeedFilter & { cursor?: string }) {
  const params = new URLSearchParams({ size: '10' });
  if (category) params.set('category', category);
  if (open) params.set('openOnly', 'true');
  if (cursor) params.set('cursor', cursor);
  return params.toString();
}

// 이어서 읽을 커서. 같은 커서가 다시 오면 끝없이 읽지 않게 멈춘다.
export function nextFeedCursor(
  { hasNext, nextCursor }: Pick<PollPage['meta'], 'hasNext' | 'nextCursor'>,
  current?: string,
) {
  return hasNext && nextCursor && nextCursor !== current ? nextCursor : undefined;
}

// 저장해 둔 목록은 조금 늦을 수 있어 마감은 시각으로도 확인한다.
export function cardState(
  poll: Pick<Card, 'viewerState' | 'closed' | 'expiresAt'>,
  now: number,
): ViewerState {
  if (poll.viewerState === 'AUTHOR') return 'AUTHOR';
  return poll.closed || Date.parse(poll.expiresAt) <= now ? 'CLOSED' : poll.viewerState;
}

// 서버의 openOnly는 마감만 뺀다. 판결한 사연과 내 사연은 여기서 뺀다.
export function visiblePolls<T extends Pick<Card, 'slug' | 'viewerState' | 'closed' | 'expiresAt'>>(
  polls: T[],
  { open, reported, now }: { open: boolean; reported: string[]; now: number },
) {
  return polls.filter(
    (poll) => !reported.includes(poll.slug) && (!open || cardState(poll, now) === 'VOTABLE'),
  );
}

// A의 몫(0~10). 공개된 판결이 없으면 null이고, 정도형에서 모두 5점이면 5:5다.
export function shareOfA({ voteCount, result }: Pick<Card, 'voteCount' | 'result'>) {
  if (!voteCount || !result) return null;
  const sides = result.aCount + result.bCount;
  return sides ? Math.round((result.aCount / sides) * 10) : 5;
}
