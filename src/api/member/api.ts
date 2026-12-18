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

// 탈퇴 후 도착한 피드에서 완료 안내에 사용
export const WITHDRAWN_STORAGE_KEY = 'member:withdrawn';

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

// 204는 완료, 202는 접수다. 202도 세션은 끝났고 남은 정리는 서버가 재시도하므로 똑같이 성공으로 본다.
export async function withdrawMember(body: WithdrawRequest): Promise<void> {
  return apiFetch<void>('/members/me', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
