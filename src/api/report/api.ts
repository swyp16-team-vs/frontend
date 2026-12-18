import { apiFetch } from '../fetch';

// BE ReportReason 중 사연(POLL)에 쓸 수 있는 사유. 시안의 순서와 이름이다.
// 기타 의견(OPINION) 신고는 BE가 아직 받지 않는다(항상 REPORT_TARGET_NOT_FOUND).
export const pollReportReasons = {
  RIGHTS_VIOLATION: '권리침해',
  PROHIBITED_TOPIC: '금지 주제',
  HATE_SPEECH: '혐오 표현',
  PRIVACY_EXPOSURE: '개인정보 노출',
  MEANINGLESS_CONTENT: '의미 없는 내용',
} as const;
export type PollReportReason = keyof typeof pollReportReasons;

// 같은 기기나 회원이 다시 신고하면 처음 접수한 결과가 200으로 온다.
export async function reportPoll(slug: string, reason: PollReportReason) {
  await apiFetch<unknown>('/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetType: 'POLL', targetId: slug, reason }),
  });
}
