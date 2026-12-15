import { clearPollSession } from '../poll/draft';
import { apiFetch } from '../fetch';
import type { KakaoSignupRequest, KakaoSignupResponse } from './types';

// ── 약관 버전 ──────────────────────────────────────────────────
// TODO: 백엔드에서 약관 버전을 내려주는 엔드포인트 확인 필요
export const AGREEMENT_VERSIONS = {
  MINIMUM_AGE: '2026-11-30',
  TERMS: '2026-11-30',
  PRIVACY: '2026-11-30',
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
  try {
    clearPollSession(sessionStorage);
  } catch {
    // 저장소가 차단돼도 서버 로그아웃은 완료됐다.
  }
}
