import { apiFetch } from '../fetch';
import { readSuggestions, type ReasonRequest } from './reasons';

export async function suggestReasons(request: ReasonRequest, signal: AbortSignal) {
  const result = await apiFetch<unknown>('/ai/reason-suggestions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  });
  return readSuggestions(result, request.judgeType);
}
