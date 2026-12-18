import { apiFetch } from '../fetch';
import {
  readSuggestion,
  readSuggestions,
  type ReasonItemRequest,
  type ReasonRequest,
} from './reasons';

const post = (request: ReasonRequest | ReasonItemRequest, signal: AbortSignal) =>
  apiFetch<unknown>('/ai/reason-suggestions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  });

export async function suggestReasons(request: ReasonRequest, signal: AbortSignal) {
  return readSuggestions(await post(request, signal), request.judgeType);
}

export async function suggestReason(request: ReasonItemRequest, signal: AbortSignal) {
  return readSuggestion(await post(request, signal), request.side);
}
