'use client';

import { useRouter } from 'next/navigation';
import { buildKakaoStartUrl } from '@/api/auth/api';

const ERROR_MESSAGES: Record<string, string> = {
  AUTH_KAKAO_CANCELLED: '로그인을 취소했어요.',
  AUTH_KAKAO_FAILED: '카카오 인증에 실패했어요. 다시 시도해 주세요.',
  AUTH_INVALID_STATE: '인증 요청이 만료됐어요. 다시 시도해 주세요.',
  AUTH_TEMPORARILY_UNAVAILABLE: '잠시 후 다시 시도해 주세요.',
};

interface LoginModalProps {
  error: string | null;
  returnTo?: string;
}

export function LoginModal({ error, returnTo }: LoginModalProps) {
  const router = useRouter();
  const errorMessage = error ? (ERROR_MESSAGES[error] ?? '다시 시도해 주세요.') : null;
  const kakaoUrl = buildKakaoStartUrl({ returnTo });

  function close() {
    router.replace('/');
  }

  return (
    <div style={s.backdrop} onClick={close}>
      <div style={s.sheet} onClick={(e) => e.stopPropagation()}>
        <div style={s.handle} />

        {errorMessage && <p style={s.error}>{errorMessage}</p>}

        <p style={s.title}>로그인하고{'\n'}포인트를 모아보세요</p>
        <p style={s.desc}>30일 연속 로그인하면 많은 포인트를 받을 수 있어요.</p>

        <a href={kakaoUrl} style={s.kakaoBtn}>
          카카오로 로그인하기
        </a>

        <button style={s.guestBtn} onClick={close}>
          로그인 없이 계속 판결하기
        </button>
      </div>
    </div>
  );
}

const s = {
  backdrop: {
    position: 'fixed' as const,
    inset: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'flex-end',
    zIndex: 50,
  },
  sheet: {
    width: '100%',
    background: '#fff',
    borderRadius: '16px 16px 0 0',
    padding: '20px 24px 40px',
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: '12px',
  },
  handle: {
    width: '36px',
    height: '4px',
    background: '#e5e5e5',
    borderRadius: '2px',
    marginBottom: '8px',
  },
  error: {
    fontSize: '0.8125rem',
    color: '#ef4444',
    margin: 0,
  },
  title: {
    fontSize: '1.125rem',
    fontWeight: 700,
    textAlign: 'center' as const,
    whiteSpace: 'pre-line' as const,
    margin: 0,
  },
  desc: {
    fontSize: '0.8125rem',
    color: '#888',
    textAlign: 'center' as const,
    margin: 0,
  },
  kakaoBtn: {
    display: 'block',
    width: '100%',
    padding: '14px',
    marginTop: '8px',
    background: '#FEE500',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.9375rem',
    fontWeight: 600,
    textAlign: 'center' as const,
    textDecoration: 'none',
    color: '#000',
    cursor: 'pointer',
  },
  guestBtn: {
    background: 'none',
    border: 'none',
    fontSize: '0.8125rem',
    color: '#888',
    textDecoration: 'underline',
    cursor: 'pointer',
    padding: '4px',
  },
} as const;
