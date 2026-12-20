import { z } from 'zod';

export const pointText = (earned: number, reason: string) =>
  `+${earned.toLocaleString('ko-KR')} 포인트 (${reason})`;

export function parsePointText(text: string) {
  const match = /^(\+[\d,]+ 포인트) \((.+)\)$/.exec(text);
  return match && { amount: match[1], reason: match[2] };
}

// 한 행동에서 여러 항목이 적립되면 서버 합계와 대표 사유를 한 번만 보여 준다.
const reasons = [
  ['FIRST_ATTENDANCE', '첫 출석'],
  ['ATTENDANCE_STREAK_7', '7일 연속 출석'],
  ['ATTENDANCE', '출석'],
  ['FIRST_VOTE', '첫 판결'],
  ['VOTE_STREAK_5', '5회 연속 판결'],
  ['VOTE', '판결'],
  ['VOTE_FULL_READ', '사연 정독'],
  ['VOTE_REASON', '이유 선택'],
  ['VOTE_OTHER_OPINION', '기타 의견'],
  ['SHARE_INFLOW', '공유 유입'],
  ['POLL_VOTES_10', '내 사연 10표'],
] as const;

const amount = z.number().int().positive();
const toast = z.object({
  totalPoints: amount,
  items: z.array(z.object({ actionType: z.string(), points: amount })).min(1),
});
const response = z.object({ data: z.object({ toasts: z.array(z.unknown()) }) });

export function pointMessages(raw: unknown) {
  const result = response.safeParse(raw);
  if (!result.success) return [];
  return result.data.data.toasts.flatMap((entry) => {
    const item = toast.safeParse(entry);
    if (!item.success) return [];
    const { totalPoints, items } = item.data;
    const actions = new Set(items.map((it) => it.actionType));
    if (
      actions.has('POLL_REGISTRATION') ||
      actions.has('FIRST_POLL') ||
      actions.has('POLL_REGISTRATION_REVOKED')
    )
      return [];
    if (items.reduce((sum, it) => sum + it.points, 0) !== totalPoints) return [];
    const label = reasons.find(([key]) => actions.has(key))?.[1] ?? '활동 보상';
    return [pointText(totalPoints, label)];
  });
}
