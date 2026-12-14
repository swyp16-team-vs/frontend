import { draftKey, publishedKey, ballotPrefix } from '@/api/poll/draft';
import { useMutation } from '@tanstack/react-query';
import { kakaoSignup, logout, WELCOME_STORAGE_KEY } from './api';
import type { KakaoSignupRequest } from './types';

export function useSignup() {
  return useMutation({
    mutationFn: (data: KakaoSignupRequest) => kakaoSignup(data),
    onSuccess: ({ data }) => {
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
        sessionStorage.removeItem(draftKey);
        sessionStorage.removeItem(publishedKey);
        for (const key of Object.keys(sessionStorage))
          if (key.startsWith(ballotPrefix)) sessionStorage.removeItem(key);
      } catch {
        // 저장소가 꺼져 있어도 로그아웃을 마친다.
      }
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      location.href = '/'; // 로그아웃 후 전체 새로고침으로 캐시 초기화
    },
  });
}
