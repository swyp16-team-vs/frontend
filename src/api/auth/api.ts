import { apiFetch } from '../fetch';
import type { KakaoSignupRequest, KakaoSignupResponse } from './types';

// ── 약관 버전 ──────────────────────────────────────────────────
// 백엔드 AUTH_*_VERSION 환경변수와 정확히 같아야 한다. 다르면 409 AUTH_AGREEMENT_VERSION_MISMATCH
// TODO: 백엔드에서 약관 버전을 내려주는 엔드포인트 확인 필요
export const AGREEMENT_VERSIONS = {
  MINIMUM_AGE: '1',
  TERMS: '1',
  PRIVACY: '1',
} as const;

// 가입 완료 후 도착 페이지에서 환영 안내에 사용
export const WELCOME_STORAGE_KEY = 'auth:welcome';

// ── 유틸 ───────────────────────────────────────────────────────
export function buildKakaoStartUrl({
  returnTo,
  fromFirstVote,
}: {
  returnTo?: string;
  fromFirstVote?: boolean;
} = {}): string {
  const params = new URLSearchParams();
  if (returnTo) params.set('returnTo', returnTo);
  if (fromFirstVote) params.set('fromFirstVote', 'true');
  const qs = params.toString();
  return `/api/v1/auth/kakao/start${qs ? `?${qs}` : ''}`;
}

// ── API 함수 ───────────────────────────────────────────────────
export async function kakaoSignup(body: KakaoSignupRequest): Promise<KakaoSignupResponse> {
  return apiFetch<KakaoSignupResponse>('/auth/kakao/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// TODO: Authorization 헤더 형식 백엔드 확인 후 추가
export async function logout(): Promise<void> {
  await apiFetch<void>('/auth/logout', { method: 'POST' });
}
