import type { z } from 'zod';
import type {
  MemberErrorCodeSchema,
  MemberProfileSchema,
  NicknameCandidateSchema,
  ConfirmNicknameRequestSchema,
  ConfirmNicknameResponseSchema,
  PollCountsSchema,
  WithdrawRequestSchema,
} from './schema';

export type MemberErrorCode = z.infer<typeof MemberErrorCodeSchema>;
export type MemberProfile = z.infer<typeof MemberProfileSchema>;
export type NicknameCandidate = z.infer<typeof NicknameCandidateSchema>;
export type ConfirmNicknameRequest = z.infer<typeof ConfirmNicknameRequestSchema>;
export type ConfirmNicknameResponse = z.infer<typeof ConfirmNicknameResponseSchema>;
export type PollCounts = z.infer<typeof PollCountsSchema>;
export type WithdrawRequest = z.infer<typeof WithdrawRequestSchema>;
