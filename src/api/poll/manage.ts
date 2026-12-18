import { apiFetch } from '../fetch';
import type { SentRequest } from './create';
import type { EditPollRequest } from './edit';
import {
  aiVerdictRetrySchema,
  createPollResponseSchema,
  editPollResponseSchema,
  myPollDetailSchema,
  shareTokenSchema,
} from './schema';

const path = (slug: string) => '/polls/' + encodeURIComponent(slug);

export async function getMyPoll(slug: string) {
  return myPollDetailSchema.parse(
    await apiFetch<unknown>('/members/me' + path(slug), { cache: 'no-store' }),
  ).data;
}

// 같은 키로 다시 보내면 서버가 먼저 등록한 사연을 돌려준다.
export async function createPoll({ key, body }: SentRequest) {
  return createPollResponseSchema.parse(
    await apiFetch<unknown>('/polls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body,
    }),
  ).data;
}

export async function editPoll(slug: string, body: EditPollRequest) {
  return editPollResponseSchema.parse(
    await apiFetch<unknown>(path(slug), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  ).data;
}

// 이미 지운 사연이어도 204다.
export async function deletePoll(slug: string) {
  await apiFetch<void>(path(slug), { method: 'DELETE' });
}

export async function retryAiVerdict(slug: string) {
  return aiVerdictRetrySchema.parse(
    await apiFetch<unknown>(path(slug) + '/ai-verdict/retries', { method: 'POST' }),
  ).data;
}

export async function issueShareToken(slug: string) {
  return shareTokenSchema.parse(
    await apiFetch<unknown>(path(slug) + '/share-tokens', { method: 'POST' }),
  ).data.token;
}
