import type { z } from 'zod';
import type {
  AgreementItemSchema,
  AgreementTypeSchema,
  AuthErrorCodeSchema,
  KakaoSignupRequestSchema,
  KakaoSignupResponseSchema,
  MemberProfileSchema,
} from './schema';

export type AuthErrorCode = z.infer<typeof AuthErrorCodeSchema>;
export type AgreementType = z.infer<typeof AgreementTypeSchema>;
export type AgreementItem = z.infer<typeof AgreementItemSchema>;
export type KakaoSignupRequest = z.infer<typeof KakaoSignupRequestSchema>;
export type KakaoSignupResponse = z.infer<typeof KakaoSignupResponseSchema>;
export type MemberProfile = z.infer<typeof MemberProfileSchema>;
