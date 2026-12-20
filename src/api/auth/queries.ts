import { track } from '@/lib/analytics';
import { clearDraft } from '../poll/draft';
import { useMutation } from '@tanstack/react-query';
import { kakaoSignup, logout, WELCOME_STORAGE_KEY } from './api';
import type { KakaoSignupRequest } from './types';

export function useSignup() {
  return useMutation({
    mutationFn: (data: KakaoSignupRequest) => kakaoSignup(data),
    onSuccess: ({ data }) => {
      track('signup_completed');
      try {
        sessionStorage.setItem(WELCOME_STORAGE_KEY, data.nickname);
      } catch {
        // 환영 안내를 저장하지 못해도 가입 후 복귀는 계속한다.
      }
      location.assign(data.returnTo);
    },
  });
}

export function useLogout() {
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      try {
        clearDraft(localStorage);
      } catch {
        window.alert(
          '로그아웃했지만 이 기기에 쓰던 사연이 남아 있을 수 있어요. 브라우저에서 사이트 데이터를 지워 주세요.',
        );
      }
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      location.href = '/'; // 로그아웃 후 전체 새로고침으로 캐시 초기화
    },
  });
}
