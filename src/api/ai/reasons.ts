import { z } from 'zod';
import type { Draft } from '../poll/draft';

const text = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((value) => {
      const length = Array.from(value).length;
      return length >= min && length <= max;
    });
export const requestSchema = z.object({
  title: text(2, 100),
  optionA: text(1, 100),
  optionB: text(1, 100),
  judgeType: z.enum(['BINARY', 'SCALE']),
  body: text(0, 3000),
  scope: z.literal('ALL'),
});
export type ReasonOption = { side: 'A' | 'B' | 'COMMON'; body: string };
export function reasonRequest(story: Draft) {
  return requestSchema.safeParse({
    title: story.title,
    optionA: story.A,
    optionB: story.B,
    judgeType: story.mode,
    body: story.body,
    scope: 'ALL',
  });
}
export type ReasonRequest = z.infer<typeof requestSchema>;
const responseSchema = z.object({
  data: z.object({
    remainingToday: z.number().int().nonnegative(),
    reasonOptions: z
      .array(z.object({ side: z.enum(['A', 'B', 'COMMON']), body: text(1, 100) }))
      .length(6),
  }),
});
export function readSuggestions(value: unknown, mode: Draft['mode']) {
  const { reasonOptions, remainingToday } = responseSchema.parse(value).data;
  const group = (side: 'A' | 'B' | 'COMMON') =>
    reasonOptions.filter((r) => r.side === side).map((r) => r.body);
  const common = group('COMMON');
  const A = group('A'),
    B = group('B');
  if (mode === 'SCALE' ? common.length !== 6 : A.length !== 3 || B.length !== 3)
    throw new Error('Unexpected reason groups');
  const reasons: Draft['reasons'] = mode === 'SCALE' ? { A: [], B: [], COMMON: common } : { A, B };
  return { reasons, remainingToday };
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
