import { apiFetch } from '../fetch';
import { profaneFields, type TextCheckRequest } from './text-check';

// 공개 API라 비회원도 쓴다. AI 횟수를 쓰지 않고 욕설과 개인정보 형식만 본다.
export async function findProfanity(request: TextCheckRequest, signal: AbortSignal) {
  return profaneFields(
    await apiFetch<unknown>('/moderation/text-checks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    }),
  );
}
