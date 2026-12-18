import { z } from 'zod';

export const MemberErrorCodeSchema = z.enum([
  // 내 정보 조회
  'MEMBER_PROFILE_UNAVAILABLE',
  // 닉네임 후보 발급
  'MEMBER_NICKNAME_CANDIDATES_EXHAUSTED',
  'MEMBER_NICKNAME_CANDIDATE_UNAVAILABLE',
  // 닉네임 확정
  'MEMBER_NICKNAME_CONFIRMATION_INVALID',
  'MEMBER_NICKNAME_ALREADY_IN_USE',
  'MEMBER_NICKNAME_CONFIRMATION_UNAVAILABLE',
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
      // 레벨이 포인트보다 늦게 오르면 음수일 수 있다. 화면에서 0으로 맞춘다.
      pointsToNextLevel: z.number().int().nullish(),
    })
    .refine((profile) => profile.imgProfile !== undefined || profile.profileImage !== undefined),
});

// ── 닉네임 후보 발급 ───────────────────────────────────────────
export const NicknameCandidateSchema = z.object({
  data: z.object({
    nickname: z.string(),
  }),
});

// ── 닉네임 확정 ────────────────────────────────────────────────
export const ConfirmNicknameRequestSchema = z.object({
  nickname: z.string().trim().min(1).max(81),
});

export const ConfirmNicknameResponseSchema = z.object({
  data: z.object({
    nickname: z.string(),
  }),
});

// ── 프로필 이미지 변경 ─────────────────────────────────────────
// 요청만 snake_case다. 조회·변경 응답은 imgProfile이다.
export const ChangeProfileImageRequestSchema = z.object({
  img_profile: z.number().int().min(1).max(9),
});

export const ChangeProfileImageResponseSchema = z.object({
  data: z.object({ imgProfile: z.number().int().min(1).max(9) }),
});

// ── 회원 탈퇴 ─────────────────────────────────────────────────
export const WithdrawRequestSchema = z.object({
  confirmation: z.literal('탈퇴'),
});
