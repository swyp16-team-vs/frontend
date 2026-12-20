import { receiveGroup } from '@/lib/analytics';
import { ApiError, type ApiFieldError } from './error';
import { createSession } from './session';

const session = createSession({
  send: (path, init) => fetch('/api/v1' + path, { credentials: 'include', ...init }),
  lock: async (run) =>
    navigator.locks ? await navigator.locks.request('auth:refresh', run) : await run(),
  fail: ({ status, body }) => {
    const { code, detail, errors } = (body ?? {}) as {
      code?: string;
      detail?: string;
      errors?: unknown;
    };
    const fields = (Array.isArray(errors) ? errors : []).filter(
      (item): item is ApiFieldError => typeof item?.field === 'string',
    );
    return new ApiError(status, code ?? 'UNKNOWN', detail, fields);
  },
});

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await session.request(path, init);
  receiveGroup(response.headers.get('X-Experiment-Group'));
  // 204뿐 아니라 탈퇴 접수(202)도 본문이 없다.
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
