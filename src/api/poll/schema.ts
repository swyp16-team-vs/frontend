import { z } from 'zod';

export const categories = {
  FRIEND: '우정',
  LOVE: '연애',
  FAMILY: '가족',
  SCHOOL: '학교',
  WORK: '직장',
  DAILY: '일상',
} as const;

export const categorySchema = z.enum(['FRIEND', 'LOVE', 'FAMILY', 'SCHOOL', 'WORK', 'DAILY']);
export type PollCategory = z.infer<typeof categorySchema>;

const commonPollSchema = z.object({
  slug: z.string().min(1),
  title: z.string(),
  category: categorySchema,
  expiresAt: z.iso.datetime({ offset: true }),
  closed: z.boolean(),
});

const browsePollSchema = commonPollSchema.extend({
  judgeType: z.enum(['BINARY', 'SCALE']),
});

export const pollListSchema = z.object({
  data: z.array(browsePollSchema),
  meta: z.object({
    nextCursor: z.string().nullable(),
    hasNext: z.boolean(),
    totalCount: z.number().int().nonnegative(),
  }),
});

export const pollPreviewSchema = z.object({
  data: commonPollSchema.extend({
    optionA: z.string(),
    optionB: z.string(),
    body: z.string(),
  }),
});

export const pollDetailSchema = z.object({
  data: browsePollSchema.extend({
    optionA: z.string(),
    optionB: z.string(),
    body: z.string(),
  }),
});

export const nextPollSchema = z.object({ data: z.object({ slug: z.string().min(1) }).nullable() });
