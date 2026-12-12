import { ApiError } from './error';

// 동시에 여러 401이 와도 재발급 요청은 1회만 (single-flight)
let refreshing: Promise<void> | null = null;

async function refreshToken(): Promise<void> {
  refreshing ??= fetch('/api/v1/auth/refresh', {
    method: 'POST',
    credentials: 'include', // refresh_token HttpOnly 쿠키 자동 전송
  })
    .then((r) => {
      if (!r.ok) throw new ApiError(r.status, 'REFRESH_FAILED');
    })
    .finally(() => {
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
