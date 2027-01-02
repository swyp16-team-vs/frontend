import { z } from 'zod';

export const categories = {
  FRIEND: '우정',
  LOVE: '연애',
  FAMILY: '가족',
  SCHOOL: '학교',
  WORK: '직장',
  DAILY: '일상',
  HOBBY: '취미',
  HUMOR: '유머',
  ETC: '기타',
} as const;

export const categorySchema = z.enum(Object.keys(categories) as (keyof typeof categories)[]);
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
  // 투표 전에는 결과를 공개하지 않아 null이다. 공개된 두 값은 A:B의 10점 기준 비율이다.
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
    // 첫 페이지에서만 채운다. 서버에 카테고리가 먼저 늘어도 목록이 깨지지 않게 키는 가리지 않는다.
    categoryCounts: z.record(z.string(), z.number().int().nonnegative()).nullish(),
  }),
});

export type PollPage = z.infer<typeof pollListSchema>;

export const pollPreviewSchema = z.object({
  data: commonPollSchema.extend({
    optionA: z.string(),
    optionB: z.string(),
    body: z.string(),
  }),
});

export const reasonOptionSchema = z.object({
  publicId: z.string().min(1),
  // COMMON은 정도형의 「기타」와 A·B 구분 전에 올린 정도형 이유다.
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
  // 내 사연도 첫 판결을 받기 전에는 결과가 없다.
  result: browsePollSchema.shape.result,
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

// 내 사연 현황 GET /members/me/polls/{slug}. 이유에는 서버가 붙인 「기타」가 들어 있고 publicId는 없다.
export const myPollDetailSchema = z.object({
  data: commonPollSchema.extend({
    judgeType: judgeTypeSchema,
    optionA: z.string(),
    optionB: z.string(),
    body: z.string(),
    createdAt: z.iso.datetime({ offset: true }),
    visibility: z.enum(['PUBLIC', 'PENDING', 'HIDDEN']),
    voteCount: z.number().int().nonnegative(),
    aiVerdictStatus: z.enum(['PENDING', 'READY', 'FAILED']),
    // 0이면 내용을 고쳐도 AI 판결을 다시 만들지 않는다.
    aiVerdictRetriesRemaining: z.number().int(),
    // 첫 판결 전이고 마감 전이며 공개 상태일 때만 true다.
    canEdit: z.boolean(),
  }),
});
export type MyPollDetail = z.infer<typeof myPollDetailSchema>['data'];

// 사연 등록 POST /polls. 멱등 재전송이면 보상이 없다.
export const createPollResponseSchema = z.object({
  data: z.object({
    slug: z.string().min(1),
    privacyWarning: z.boolean(),
    reward: z
      .object({ earnedPoints: z.number().int().nonnegative(), levelUp: z.boolean() })
      .nullish(),
  }),
});

// 내 사연 수정 PATCH /polls/{slug}. 화면은 현황을 다시 읽으므로 안내에 쓰는 값만 받는다.
export const editPollResponseSchema = z.object({
  data: z.object({
    privacyWarning: z.boolean(),
    aiVerdictStatus: z.enum(['PENDING', 'READY', 'FAILED']),
  }),
});

// AI 판결 재시도 POST /polls/{slug}/ai-verdict/retries. 이미 만드는 중이면 횟수를 쓰지 않고 같은 응답을 준다.
export const aiVerdictRetrySchema = z.object({
  data: z.object({
    aiVerdictStatus: z.enum(['PENDING', 'READY', 'FAILED']),
    remainingRetries: z.number().int().nonnegative(),
  }),
});

export const shareTokenSchema = z.object({ data: z.object({ token: z.string().min(1) }) });
