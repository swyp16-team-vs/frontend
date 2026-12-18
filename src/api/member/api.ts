import { apiFetch } from '../fetch';
import {
  ChangeProfileImageRequestSchema,
  ChangeProfileImageResponseSchema,
  ConfirmNicknameResponseSchema,
  MemberProfileSchema,
  NicknameCandidateSchema,
} from './schema';
import type {
  MemberProfile,
  NicknameCandidate,
  ConfirmNicknameRequest,
  ConfirmNicknameResponse,
  WithdrawRequest,
} from './types';

export async function getMe(): Promise<MemberProfile> {
  return MemberProfileSchema.parse(await apiFetch<unknown>('/members/me', { cache: 'no-store' }));
}

export async function getNicknameCandidates(): Promise<NicknameCandidate> {
  return NicknameCandidateSchema.parse(
    await apiFetch<unknown>('/members/me/nickname-candidates', { cache: 'no-store' }),
  );
}

export async function confirmNickname(
  body: ConfirmNicknameRequest,
): Promise<ConfirmNicknameResponse> {
  return ConfirmNicknameResponseSchema.parse(
    await apiFetch<unknown>('/members/me/nickname', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

export async function changeProfileImage(image: number) {
  const body = ChangeProfileImageRequestSchema.parse({ img_profile: image });
  return ChangeProfileImageResponseSchema.parse(
    await apiFetch<unknown>('/members/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  ).data;
}

export async function withdrawMember(body: WithdrawRequest): Promise<void> {
  return apiFetch<void>('/members/me', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
