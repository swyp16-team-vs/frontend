import { z } from 'zod';

export const MemberErrorCodeSchema = z.enum([
  // 내 정보 조회
  'MEMBER_PROFILE_UNAVAILABLE',
  // 닉네임 후보 발급
  'MEMBER_NICKNAME_CANDIDATES_EXHAUSTED',
  'MEMBER_NICKNAME_CANDIDATE_UNAVAILABLE',
  // 닉네임 확정
  'MEMBER_NICKNAME_CONFIRMATION_INVALID',
  'MEMBER_NICKNAME_CANDIDATE_NOT_FOUND',
  'MEMBER_NICKNAME_ALREADY_IN_USE',
  'MEMBER_NICKNAME_CANDIDATE_ALREADY_USED',
  'MEMBER_NICKNAME_CANDIDATE_EXPIRED',
  'MEMBER_NICKNAME_CONFIRMATION_UNAVAILABLE',
  // 내가 올린 사연 개수 조회
  'AUTH_SERVER_ERROR',
  // 회원 탈퇴
  'MEMBER_WITHDRAWAL_CONFIRMATION_INVALID',
  'AUTH_INVALID_ORIGIN',
  'MEMBER_WITHDRAWAL_UNAVAILABLE',
]);

// ── 내 정보 조회 ───────────────────────────────────────────────
export const MemberProfileSchema = z.object({
  data: z
    .object({
      nickname: z.string(),
      imgProfile: z.number().int().min(1).max(9).optional(),
      profileImage: z.string().optional(),
      level: z.number().int().min(1).max(7),
      levelName: z.string(),
      totalPoints: z.number().int(),
      nextLevelName: z.string().nullish(),
      pointsToNextLevel: z.number().int().nonnegative().nullish(),
    })
    .refine((profile) => profile.imgProfile !== undefined || profile.profileImage !== undefined),
});

// ── 닉네임 후보 발급 ───────────────────────────────────────────
export const NicknameCandidateSchema = z.object({
  data: z.object({
    nicknameId: z.number().int(),
    nickname: z.string(),
  }),
});

// ── 닉네임 확정 ────────────────────────────────────────────────
export const ConfirmNicknameRequestSchema = z.object({
  nicknameId: z.number().int(),
});

export const ConfirmNicknameResponseSchema = z.object({
  data: z.object({
    nickname: z.string(),
  }),
});

// ── 내가 올린 사연 개수 조회 ──────────────────────────────────
export const PollCountsSchema = z.object({
  data: z.object({
    pollCount: z.number().int().min(0),
  }),
});

// ── 회원 탈퇴 ─────────────────────────────────────────────────
export const WithdrawRequestSchema = z.object({
  confirmation: z.literal('탈퇴'),
});
