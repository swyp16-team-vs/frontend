'use client';

import { startTransition, useEffect, useState } from 'react';
import { WELCOME_STORAGE_KEY } from '@/api/auth/api';

export function WelcomeModal() {
  const [nickname, setNickname] = useState<string | null>(null);

  useEffect(() => {
    let saved;
    try {
      saved = sessionStorage.getItem(WELCOME_STORAGE_KEY);
      if (saved) sessionStorage.removeItem(WELCOME_STORAGE_KEY);
    } catch {
      return;
    }
    if (!saved) return;
    startTransition(() => setNickname(saved));
  }, []);

  if (!nickname) return null;

  return (
    <div style={s.backdrop}>
      <div style={s.card}>
        <div style={s.emoji}>🦝</div>
        <p style={s.title}>
          {nickname} 님,{'\n'}반가워요
        </p>
        <p style={s.desc}>이제 사연을 쓰거나 다른 사람의 고민에 참여할 수 있어요.</p>
        <button style={s.btn} onClick={() => setNickname(null)}>
          시작하기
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
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
    padding: '24px',
  },
  card: {
    width: '100%',
    maxWidth: '320px',
    background: '#fff',
    borderRadius: '16px',
    padding: '32px 24px',
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: '12px',
  },
  emoji: { fontSize: '3rem' },
  title: {
    fontSize: '1.25rem',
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
  btn: {
    marginTop: '8px',
    width: '100%',
    padding: '14px',
    background: '#111',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.9375rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
} as const;
