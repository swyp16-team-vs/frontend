import { ApiError } from './error';

const REFRESH_LOCK = 'auth:refresh';
const REFRESH_TS_KEY = 'auth:refresh:ts';

// 탭 내 single-flight
let refreshing: Promise<void> | null = null;

async function refreshToken(): Promise<void> {
  refreshing ??= (async () => {
    await navigator.locks.request(REFRESH_LOCK, async () => {
      const last = Number(localStorage.getItem(REFRESH_TS_KEY) ?? 0);
      if (Date.now() - last < 2000) return;

      const r = await fetch('/api/v1/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new ApiError(
          r.status,
          (body as { code?: string }).code ?? 'REFRESH_FAILED',
          (body as { detail?: string }).detail,
        );
      }
      localStorage.setItem(REFRESH_TS_KEY, String(Date.now()));
    });
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, { credentials: 'include', ...init });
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

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await request<T>(path, init);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      await refreshToken();
      return request<T>(path, init);
    }
    throw err;
  }
}
