import { ApiError } from '../error';
import { apiFetch } from '../fetch';
import { nextPollSchema, pollDetailSchema } from '../poll/schema';
import {
  otherOpinionsSchema,
  voteRequestSchema,
  voteResultSchema,
  type VoteRequest,
} from './schema';

const path = (slug: string) => '/polls/' + encodeURIComponent(slug);
const json = { 'Content-Type': 'application/json' };

// 서버 캐시의 상세는 익명 기준이라, 내 판결 여부(viewerState)는 브라우저에서 다시 읽는다.
export async function getViewerPoll(slug: string) {
  return pollDetailSchema.parse(await apiFetch<unknown>(path(slug), { cache: 'no-store' })).data;
}

// 판결은 저장됐지만 응답 본문을 읽지 못했다. 다시 제출하지 말고 결과를 다시 읽는다.
export class VoteSavedError extends Error {
  constructor() {
    super('판결은 저장됐지만 결과 응답을 읽지 못했어요.');
    this.name = 'VoteSavedError';
  }
}

// 201 응답은 판결결과 조회와 같은 본문이다.
export async function submitVote(slug: string, body: VoteRequest) {
  const request = voteRequestSchema.safeParse(body);
  // 보내기 전 검사에서 걸리면 서버의 잘못된 요청과 같은 안내를 쓴다.
  if (!request.success) throw new ApiError(400, 'VOTE_INVALID_REQUEST');
  const raw = await apiFetch<unknown>(path(slug) + '/votes', {
    method: 'POST',
    headers: json,
    body: JSON.stringify(request.data),
  });
  const result = voteResultSchema.safeParse(raw);
  if (!result.success) throw new VoteSavedError();
  return result.data.data;
}

export async function getVoteResult(slug: string) {
  return voteResultSchema.parse(
    await apiFetch<unknown>(path(slug) + '/result', { cache: 'no-store' }),
  ).data;
}

export async function getOtherOpinions(slug: string, cursor?: string, limit = 20) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set('cursor', cursor);
  return otherOpinionsSchema.parse(
    await apiFetch<unknown>(path(slug) + '/result/other-opinions?' + params, {
      cache: 'no-store',
    }),
  );
}

// 204. 성공하면 다음 사연을 조회해 이동한다.
export async function passPoll(slug: string) {
  await apiFetch<void>(path(slug) + '/passes', { method: 'POST' });
}

export async function getNextPollFor(slug: string) {
  return nextPollSchema.parse(await apiFetch<unknown>(path(slug) + '/next', { cache: 'no-store' }))
    .data;
}
