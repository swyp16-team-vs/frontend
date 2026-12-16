import { apiFetch } from '../fetch';
import { MemberProfileSchema, PollCountsSchema } from './schema';
import type {
  MemberProfile,
  NicknameCandidate,
  ConfirmNicknameRequest,
  ConfirmNicknameResponse,
  PollCounts,
  WithdrawRequest,
} from './types';

export async function getMe(): Promise<MemberProfile> {
  return MemberProfileSchema.parse(await apiFetch<unknown>('/members/me', { cache: 'no-store' }));
}

export async function getNicknameCandidates(): Promise<NicknameCandidate> {
  return apiFetch<NicknameCandidate>('/members/me/nickname-candidates');
}

export async function confirmNickname(
  body: ConfirmNicknameRequest,
): Promise<ConfirmNicknameResponse> {
  return apiFetch<ConfirmNicknameResponse>('/members/me/nickname', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function getPollCounts(): Promise<PollCounts> {
  return PollCountsSchema.parse(
    await apiFetch<unknown>('/members/me/mypolls', { cache: 'no-store' }),
  );
}

export async function withdrawMember(body: WithdrawRequest): Promise<void> {
  return apiFetch<void>('/members/me', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
