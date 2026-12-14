import { useMutation } from '@tanstack/react-query';
import { kakaoSignup, logout, WELCOME_STORAGE_KEY } from './api';
import type { KakaoSignupRequest } from './types';

export function useSignup() {
  return useMutation({
    mutationFn: (data: KakaoSignupRequest) => kakaoSignup(data),
    onSuccess: ({ data }) => {
      sessionStorage.setItem(WELCOME_STORAGE_KEY, data.nickname);
      location.assign(data.returnTo);
    },
  });
}

export function useLogout() {
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      // TODO: F-16 작성 초안 저장 구현 시 초안 삭제 연결
      location.href = '/';
    },
  });
}
