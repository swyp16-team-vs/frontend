import 'server-only';
import { serverEnv } from '@/env.server';
import { ApiError } from './error';

export async function serverFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${serverEnv.BACKEND_INTERNAL_URL}/api/v1${path}`, {
    ...init,
    credentials: 'omit', // 쿠키 없이 → 서버 캐시는 항상 공개 버전
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(
      res.status,
      (body as { code?: string }).code ?? 'UNKNOWN',
      (body as { detail?: string }).detail,
    );
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
