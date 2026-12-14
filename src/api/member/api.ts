import { apiFetch } from '../fetch';
import type {
  MemberProfile,
  NicknameCandidate,
  ConfirmNicknameRequest,
  ConfirmNicknameResponse,
  PollCounts,
  WithdrawRequest,
} from './types';

export async function getMe(): Promise<MemberProfile> {
  return apiFetch<MemberProfile>('/members/me');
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
  return apiFetch<PollCounts>('/members/me/poll-counts');
}

export async function withdrawMember(body: WithdrawRequest): Promise<void> {
  return apiFetch<void>('/members/me', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
