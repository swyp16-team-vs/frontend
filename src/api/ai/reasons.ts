import { z } from 'zod';

const text = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((value) => {
      const length = Array.from(value).length;
      return length >= min && length <= max;
    });
export const requestSchema = z.object({
  // 비우면 AI가 제목도 만든다.
  title: text(2, 100).optional(),
  category: z.string().min(1).optional(),
  optionA: text(1, 100),
  optionB: text(1, 100),
  judgeType: z.enum(['BINARY', 'SCALE']),
  body: text(0, 3000),
  scope: z.literal('ALL'),
});
export type ReasonOption = { side: 'A' | 'B' | 'COMMON'; body: string };
export type ReasonRequest = z.infer<typeof requestSchema>;
const responseSchema = z.object({
  data: z.object({
    remainingToday: z.number().int().nonnegative(),
    // 제목을 비워 보냈을 때만 온다. 제목이 이상해도 이유는 살린다.
    title: text(2, 100).nullish().catch(null),
    reasonOptions: z
      .array(z.object({ side: z.enum(['A', 'B', 'COMMON']), body: text(1, 100) }))
      .length(6),
  }),
});
// 두 방식 모두 A·B 3개씩 온다.
export function readSuggestions(value: unknown) {
  const { reasonOptions, remainingToday, title } = responseSchema.parse(value).data;
  const group = (side: 'A' | 'B') =>
    reasonOptions.filter((r) => r.side === side).map((r) => r.body);
  const reasons = { A: group('A'), B: group('B') };
  if (reasons.A.length !== 3 || reasons.B.length !== 3) throw new Error('Unexpected reason groups');
  return { reasons, remainingToday, title: title ?? null };
}

// 이유 하나만 다시 만든다. 남겨 둘 이유를 함께 보내면 서버가 겹치지 않는 문구를 준다.
export function reasonItemRequest(
  request: ReasonRequest,
  side: ReasonOption['side'],
  existingReasonOptions: ReasonOption[],
) {
  return { ...request, scope: 'ITEM' as const, side, existingReasonOptions };
}
export type ReasonItemRequest = ReturnType<typeof reasonItemRequest>;
const itemSchema = z.object({
  data: z.object({
    reasonOptions: z
      .array(z.object({ side: z.enum(['A', 'B', 'COMMON']), body: text(1, 100) }))
      .length(1),
  }),
});
export function readSuggestion(value: unknown, side: ReasonOption['side']) {
  const [reason] = itemSchema.parse(value).data.reasonOptions;
  if (reason.side !== side) throw new Error('Unexpected reason side');
  return reason.body;
}
