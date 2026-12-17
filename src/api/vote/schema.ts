import { z } from 'zod';

// 2026-12-17 Notion 명세(투표 제출·판결결과 조회·기타 의견 목록·패스) 기준.
// BE dev에는 아직 판결 API가 없어 화면은 MSW 응답으로만 확인했다.

// 사연 스키마와 같은 값이다. Node 테스트가 이 파일만 읽을 수 있게 따로 둔다.
const judgeTypeSchema = z.enum(['BINARY', 'SCALE']);

export const inputMethodSchema = z.enum(['SWIPE', 'BUTTON', 'SLIDER']);
export type InputMethod = z.infer<typeof inputMethodSchema>;

// 양자택일은 side, 정도형은 score(A의 몫 0~10) 하나만 보낸다.
export const voteRequestSchema = z
  .object({
    inputMethod: inputMethodSchema,
    side: z.enum(['A', 'B']).optional(),
    score: z.number().int().min(0).max(10).optional(),
    reasonPublicIds: z.array(z.string().min(1)).optional(),
    otherOpinion: z.string().optional(),
    fullRead: z.boolean(),
    ref: z.string().optional(),
  })
  .refine((v) => (v.side === undefined) !== (v.score === undefined), {
    message: 'side와 score 중 하나만 보낸다.',
  })
  .refine((v) => new Set(v.reasonPublicIds).size === (v.reasonPublicIds?.length ?? 0), {
    message: '같은 이유를 두 번 보낼 수 없다.',
  });
export type VoteRequest = z.infer<typeof voteRequestSchema>;

const count = z.number().int().nonnegative();
const voteSideSchema = z.enum(['A', 'B', 'NEUTRAL']);
// 명세 표는 정수, DB는 22자 문자열이라 둘 다 받아 문자열로 맞춘다.
const opinionIdSchema = z.union([z.string().min(1), z.number().int()]).transform(String);

const opinionSchema = z.object({
  publicId: opinionIdSchema,
  side: voteSideSchema,
  nickname: z.string().optional(),
  body: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
});
export type OtherOpinion = z.infer<typeof opinionSchema>;

export const voteResultSchema = z.object({
  data: z.object({
    poll: z.object({
      slug: z.string().min(1),
      title: z.string(),
      // 상세·목록은 enum인데 이 응답만 표시명이라 문자열로 받는다.
      category: z.string(),
      judgeType: judgeTypeSchema,
      status: z.enum(['OPEN', 'CLOSED']),
      closesAt: z.iso.datetime({ offset: true }),
      options: z.object({ A: z.string(), B: z.string() }),
    }),
    totalVotes: count,
    humanResult: z
      .object({
        // 화면에 표시할 A:B 정수 비율. 합은 10이다.
        result: z.object({
          A: z.number().int().min(0).max(10),
          B: z.number().int().min(0).max(10),
        }),
        sideCounts: z.object({ A: count, B: count, NEUTRAL: count.optional() }),
        sidePercentages: z
          .object({ A: z.number(), B: z.number(), NEUTRAL: z.number().optional() })
          .optional(),
        // 정도형만. 인덱스가 A에 준 점수다.
        distribution: z.array(count).length(11).optional(),
      })
      .nullable(),
    myVote: z
      .object({
        side: voteSideSchema,
        selectedReasons: z.array(z.object({ publicId: z.string(), body: z.string() })),
      })
      .nullable(),
    reasonVoterCount: count,
    reasonResults: z.array(
      z.object({
        publicId: z.string(),
        side: z.enum(['A', 'B', 'COMMON']),
        body: z.string(),
        selectedCount: count.optional(),
        // 분모가 0이면 null이다.
        percentage: z.number().min(0).max(100).nullable(),
      }),
    ),
    otherOpinionCount: count,
    otherOpinions: z.array(opinionSchema).max(3),
    aiResult: z
      .object({
        score: z.number().int().min(0).max(10).optional(),
        side: z.enum(['A', 'B']).optional(),
        body: z.string(),
      })
      .nullable(),
  }),
});
export type VoteResult = z.infer<typeof voteResultSchema>['data'];

// 명세의 필드 표는 data.otherOpinions, 행 설명은 data.items라 둘 다 받는다.
export const otherOpinionsSchema = z
  .object({
    data: z.object({
      totalCount: count,
      otherOpinions: z.array(opinionSchema).optional(),
      items: z.array(opinionSchema).optional(),
    }),
    meta: z.object({ nextCursor: z.string().nullable() }),
  })
  .transform(({ data, meta }) => ({
    totalCount: data.totalCount,
    items: data.otherOpinions ?? data.items ?? [],
    nextCursor: meta.nextCursor,
  }));
