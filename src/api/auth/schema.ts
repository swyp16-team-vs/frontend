import { z } from 'zod';

export const AuthErrorCodeSchema = z.enum([
  // 로그인 시작
  'AUTH_INVALID_RETURN_PATH',
  'AUTH_INVALID_FIRST_VOTE_POPUP_FLAG',
  'AUTH_TEMPORARILY_UNAVAILABLE',
  // 콜백
  'AUTH_INVALID_STATE',
  'AUTH_INVALID_CALLBACK',
  'AUTH_KAKAO_CANCELLED',
  'AUTH_KAKAO_FAILED',
  // 가입
  'AUTH_INVALID_SIGNUP_REQUEST',
  'AUTH_SIGNUP_SESSION_INVALID',
  'AUTH_ACCOUNT_ALREADY_EXISTS',
  'AUTH_AGREEMENT_VERSION_MISMATCH',
  'AUTH_AGE_CONFIRMATION_REQUIRED',
  'AUTH_TERMS_CONFIRMATION_REQUIRED',
  'AUTH_PRIVACY_AGREEMENT_MISSING',
  'AUTH_SIGNUP_TEMPORARILY_UNAVAILABLE',
  // 토큰 재발급
  'AUTH_REFRESH_TOKEN_INVALID',
  'AUTH_REFRESH_TOKEN_REUSED',
  'AUTH_REFRESH_UNAVAILABLE',
  // 로그아웃
  'AUTH_LOGOUT_UNAVAILABLE',
]);

export const AgreementTypeSchema = z.enum(['MINIMUM_AGE', 'TERMS', 'PRIVACY']);

export const AgreementItemSchema = z.object({
  type: AgreementTypeSchema,
  version: z.string(),
  agreed: z.literal(true),
});

export const KakaoSignupRequestSchema = z.object({
  agreements: z.array(AgreementItemSchema),
});

export const KakaoSignupResponseSchema = z.object({
  data: z.object({
    returnTo: z.string(),
    nickname: z.string(),
  }),
});

// TODO: 실제 엔드포인트 명세 확정 후 보완
export const MemberProfileSchema = z.object({
  data: z.object({
    id: z.string(),
    nickname: z.string(),
  }),
});
