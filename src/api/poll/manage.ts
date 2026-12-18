import { apiFetch } from '../fetch';
import type { EditPollRequest } from './edit';
import {
  aiVerdictRetrySchema,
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
