'use client';

import { useRouter } from 'next/navigation';
import { buildKakaoStartUrl } from '@/api/auth/api';
import { LoginPrompt } from './login-prompt';

const ERROR_MESSAGES: Record<string, string> = {
  AUTH_KAKAO_CANCELLED: '로그인을 취소했어요.',
  AUTH_KAKAO_FAILED: '카카오 인증에 실패했어요. 다시 시도해 주세요.',
  AUTH_INVALID_STATE: '인증 요청이 만료됐어요. 다시 시도해 주세요.',
  AUTH_TEMPORARILY_UNAVAILABLE: '잠시 후 다시 시도해 주세요.',
};

// 카카오 로그인이 실패하거나 취소돼 /?loginError=로 돌아왔을 때.
export function LoginModal({ error }: { error: string | null }) {
  const router = useRouter();
  return (
    <LoginPrompt
      error={error && (ERROR_MESSAGES[error] ?? '다시 시도해 주세요.')}
      note="판결과 둘러보기는 로그인 없이 계속할 수 있어요."
      href={buildKakaoStartUrl()}
      onClose={() => router.replace('/')}
    />
  );
}
