import { ApiError } from './error';
import { createSession } from './session';

const session = createSession({
  send: (path, init) => fetch('/api/v1' + path, { credentials: 'include', ...init }),
  lock: async (run) =>
    navigator.locks ? await navigator.locks.request('auth:refresh', run) : await run(),
  fail: ({ status, body }) => {
    const { code, detail } = (body ?? {}) as { code?: string; detail?: string };
    return new ApiError(status, code ?? 'UNKNOWN', detail);
  },
});

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await session.request(path, init);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
