import { apiFetch } from '../fetch';
import { reportBody, type Target } from './reasons';

// 같은 기기나 회원이 다시 신고하면 처음 접수한 결과가 200으로 온다.
export async function reportContent(type: Target, id: string, reason: string) {
  await apiFetch<unknown>('/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reportBody(type, id, reason)),
  });
}
