import 'server-only';
import { cacheLife } from 'next/cache';
import { ApiError } from '@/api/error';
import { serverFetch } from '@/api/server-fetch';
import {
  nextPollSchema,
  pollDetailSchema,
  pollListSchema,
  pollPreviewSchema,
  todayVoteCountSchema,
  type PollCategory,
} from './schema';

export async function getPolls(category?: PollCategory, cursor?: string) {
  'use cache';
  cacheLife('feed');
  const params = new URLSearchParams({ size: '10' });
  if (category) params.set('category', category);
  if (cursor) params.set('cursor', cursor);
  try {
    return pollListSchema.parse(await serverFetch<unknown>(`/polls?${params}`));
  } catch (error) {
    if (error instanceof ApiError && error.code === 'POLL_INVALID_CURSOR') return null;
    throw error;
  }
}

export async function getPoll(slug: string) {
  'use cache';
  cacheLife('feed');
  try {
    const { data } = pollDetailSchema.parse(
      await serverFetch<unknown>(`/polls/${encodeURIComponent(slug)}`),
    );
    return { data, code: null };
  } catch (error) {
    // 삭제(POLL_DELETED)와 숨김(POLL_HIDDEN)은 안내가 달라 코드를 함께 돌려준다.
    if (error instanceof ApiError && error.status === 404) return { data: null, code: error.code };
    throw error;
  }
}

export async function getPollPreview(slug: string) {
  'use cache';
  cacheLife('feed');
  try {
    return pollPreviewSchema.parse(
      await serverFetch<unknown>(`/polls/${encodeURIComponent(slug)}/preview`),
    ).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getNextPoll(slug: string) {
  return nextPollSchema.parse(await serverFetch<unknown>(`/polls/${encodeURIComponent(slug)}/next`))
    .data;
}

export async function getTodayVoteCount(): Promise<number | null> {
  'use cache';
  cacheLife('feed');
  try {
    const res = await serverFetch<unknown>('/votes/today');
    return todayVoteCountSchema.parse(res).data.voteCount;
  } catch {
    return null;
  }
}
