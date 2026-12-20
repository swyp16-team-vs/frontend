// BE ReportReason의 대상별 허용 조합과 일치해야 한다.
export const reasons = {
  POLL: {
    RIGHTS_VIOLATION: '권리침해',
    PROHIBITED_TOPIC: '금지 주제',
    HATE_SPEECH: '혐오 표현',
    PRIVACY_EXPOSURE: '개인정보 노출',
    MEANINGLESS_CONTENT: '의미 없는 내용',
  },
  OPINION: {
    ABUSIVE_LANGUAGE: '욕설·비방',
    SPAM: '광고·도배',
    OFF_TOPIC: '주제와 무관한 내용',
    PRIVACY_EXPOSURE: '개인정보 노출',
  },
} as const;
export type Target = keyof typeof reasons;

export function reportBody(targetType: Target, targetId: string, reason: string) {
  if (!targetId || !Object.hasOwn(reasons[targetType], reason))
    throw new Error('잘못된 신고 대상 또는 사유');
  return { targetType, targetId, reason };
}
