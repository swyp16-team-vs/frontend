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

export const judgeTypeSchema = z.enum(['BINARY', 'SCALE']);
// 우선순위는 AUTHOR > CLOSED > VOTED > VOTABLE이다. VOTABLE일 때만 판결 화면을 연다.
export const viewerStateSchema = z.enum(['VOTABLE', 'VOTED', 'AUTHOR', 'CLOSED']);
export type ViewerState = z.infer<typeof viewerStateSchema>;

const browsePollSchema = commonPollSchema.extend({
  judgeType: judgeTypeSchema,
  voteCount: z.number().int().nonnegative(),
  viewerState: viewerStateSchema,
  // 투표 전에는 결과를 공개하지 않아 null이다. 정도형 5점 표는 두 값 모두에서 빠진다.
  result: z
    .object({ aCount: z.number().int().nonnegative(), bCount: z.number().int().nonnegative() })
    .nullable(),
});

export const pollListSchema = z.object({
  data: z.array(browsePollSchema),
  meta: z.object({
    nextCursor: z.string().nullable(),
    hasNext: z.boolean(),
    totalCount: z.number().int().nonnegative(),
    // 첫 페이지에서만 채운다.
    categoryCounts: z.partialRecord(categorySchema, z.number().int().nonnegative()).nullish(),
  }),
});

export const pollPreviewSchema = z.object({
  data: commonPollSchema.extend({
    optionA: z.string(),
    optionB: z.string(),
    body: z.string(),
  }),
});

export const reasonOptionSchema = z.object({
  publicId: z.string().min(1),
  // 양자택일은 A·B, 정도형은 COMMON이다.
  side: z.enum(['A', 'B', 'COMMON']),
  body: z.string(),
});

const pollDetailDataSchema = commonPollSchema.extend({
  judgeType: judgeTypeSchema,
  optionA: z.string(),
  optionB: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  voteCount: z.number().int().nonnegative(),
  viewerState: viewerStateSchema,
  reasonOptions: z.array(reasonOptionSchema),
});
export type PollDetail = z.infer<typeof pollDetailDataSchema>;

export const pollDetailSchema = z.object({ data: pollDetailDataSchema });

export const nextPollSchema = z.object({ data: z.object({ slug: z.string().min(1) }).nullable() });

// 명세 「하루 판결 건수 조회」 GET /votes/today. KST 기준 오늘 전체 유효 판결 수, 없으면 0.
export const todayVoteCountSchema = z.object({
  data: z.object({ voteCount: z.number().int().min(0) }),
});

// 내 사연 목록 GET /members/me/polls. 글쓴이에게는 숨김·검토 중 사연과 진행 중 결과도 준다.
export const myPollSchema = commonPollSchema.extend({
  judgeType: judgeTypeSchema,
  voteCount: z.number().int().nonnegative(),
  // 정도형에서 5점을 준 표는 두 값 모두에서 빠진다.
  result: z.object({
    aCount: z.number().int().nonnegative(),
    bCount: z.number().int().nonnegative(),
  }),
  visibility: z.enum(['PUBLIC', 'PENDING', 'HIDDEN']),
});
export type MyPoll = z.infer<typeof myPollSchema>;

export const myPollListSchema = z.object({
  data: z.array(myPollSchema),
  meta: z.object({
    page: z.number().int().nonnegative(),
    openCount: z.number().int().nonnegative(),
    closedCount: z.number().int().nonnegative(),
    hasNext: z.boolean(),
  }),
});
