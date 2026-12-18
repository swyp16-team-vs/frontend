import { apiFetch } from '../fetch';
import { myPollListSchema } from '../poll/schema';

export type MyPollStatus = 'OPEN' | 'CLOSED';

// 글쓴이 본인 목록이라 숨김·검토 중 사연과 진행 중 결과도 온다. 최신순이다.
export async function getMyPolls({
  status,
  page = 0,
  size = 10,
}: {
  status: MyPollStatus;
  page?: number;
  size?: number;
}) {
  const query = new URLSearchParams({ status, page: String(page), size: String(size) });
  return myPollListSchema.parse(
    await apiFetch<unknown>('/members/me/polls?' + query, { cache: 'no-store' }),
  );
}

// 마이에는 개수와 사연 하나만 보여 준다. 진행 중인 최신 사연이 없으면 최근 마감 사연을 쓴다.
export async function getMyRecord() {
  const open = await getMyPolls({ status: 'OPEN', size: 1 });
  const { openCount, closedCount } = open.meta;
  const latest =
    open.data.length || !closedCount ? open : await getMyPolls({ status: 'CLOSED', size: 1 });
  return { openCount, closedCount, poll: latest.data.at(0) ?? null };
}
