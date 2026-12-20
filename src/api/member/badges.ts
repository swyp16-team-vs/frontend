import { z } from 'zod';

const count = z.number().int().nonnegative();
const id = z.number().int().positive();
const base = z.object({ badgeId: id, category: z.string().min(1), isSeen: z.boolean() });

// 잠긴 배지는 응답에 이름이 섞여 오더라도 힌트만 보인다.
const badgeSchema = z.discriminatedUnion('status', [
  base.extend({ status: z.literal('LOCKED'), isEarned: z.literal(false), hint: z.string() }),
  base.extend({
    status: z.literal('EARNED'),
    isEarned: z.literal(true),
    name: z.string(),
    description: z.string(),
  }),
]);

export type Badge = z.infer<typeof badgeSchema>;
export const badgeListSchema = z.object({
  data: z
    .object({
      totalCount: count,
      earnedCount: count,
      unseenCount: count,
      badges: z.array(badgeSchema),
    })
    .refine(
      ({ badges, totalCount, earnedCount, unseenCount }) =>
        badges.length === totalCount &&
        new Set(badges.map((b) => b.badgeId)).size === totalCount &&
        badges.filter((b) => b.isEarned).length === earnedCount &&
        badges.filter((b) => b.isEarned && !b.isSeen).length === unseenCount,
    ),
});

export const claimedSchema = z.object({
  data: z.object({ badges: z.array(z.object({ badgeId: id, name: z.string() })) }),
});

export function badgePreview(items: Badge[]) {
  const priority = (b: Badge) => (b.isEarned ? Number(b.isSeen) : 2);
  return [...items].sort((a, b) => priority(a) - priority(b)).slice(0, 4);
}
