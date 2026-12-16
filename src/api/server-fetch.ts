import 'server-only';
import { getServerEnv } from '@/env.server';
import { ApiError } from './error';

export async function serverFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${getServerEnv().BACKEND_INTERNAL_URL}/api/v1${path}`, {
    ...init,
    credentials: 'omit',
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

export async function serverFetchWithCookies<T>(
  path: string,
  cookieHeader: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${getServerEnv().BACKEND_INTERNAL_URL}/api/v1${path}`, {
    ...init,
    credentials: 'omit',
    headers: { ...init?.headers, cookie: cookieHeader },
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
