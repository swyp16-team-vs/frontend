'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSignup } from '@/api/auth/queries';
import { AGREEMENT_VERSIONS } from '@/api/auth/api';
import type { AgreementType } from '@/api/auth/types';

const ITEMS: { type: AgreementType; label: string }[] = [
  { type: 'MINIMUM_AGE', label: '(필수) 만 14세 이상입니다' },
  { type: 'TERMS', label: '(필수) 이용약관에 동의합니다' },
  { type: 'PRIVACY', label: '(필수) 개인정보 수집·이용에 동의합니다' },
];

export function SignupForm() {
  const router = useRouter();
  const [checked, setChecked] = useState<Set<AgreementType>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { mutate, isPending } = useSignup();

  const all = checked.size === ITEMS.length;

  function toggleAll() {
    setChecked(all ? new Set() : new Set(ITEMS.map((i) => i.type)));
  }

  function toggle(type: AgreementType) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  }

  function handleSubmit() {
    setErrorMsg(null);
    mutate(
      {
        agreements: ITEMS.map(({ type }) => ({
          type,
          version: AGREEMENT_VERSIONS[type],
          agreed: true as const,
        })),
      },
      {
        onError(err) {
          const e = err as { code?: string };
          if (e.code === 'AUTH_SIGNUP_SESSION_INVALID') {
            setErrorMsg('세션이 만료됐어요. 다시 로그인해 주세요.');
          } else if (e.code === 'AUTH_AGREEMENT_VERSION_MISMATCH') {
            setChecked(new Set());
            setErrorMsg('약관이 업데이트됐어요. 다시 확인해 주세요.');
          } else {
            setErrorMsg('다시 시도해 주세요.');
          }
        },
      },
    );
  }

  return (
    <div style={s.backdrop}>
      <div style={s.modal}>
        <p style={s.title}>몇대몇을 시작하기 전에{'\n'}확인해 주세요</p>

        <div style={s.list}>
          <label style={s.row}>
            <input type="checkbox" checked={all} onChange={toggleAll} />
            <span style={{ fontWeight: 600 }}>전체 동의</span>
          </label>
          <hr style={{ margin: '8px 0', border: 'none', borderTop: '1px solid #e5e5e5' }} />
          {ITEMS.map(({ type, label }) => (
            <label key={type} style={s.row}>
              <input type="checkbox" checked={checked.has(type)} onChange={() => toggle(type)} />
              <span>{label}</span>
            </label>
          ))}
        </div>

        {errorMsg && <p style={s.error}>{errorMsg}</p>}

        {errorMsg === '세션이 만료됐어요. 다시 로그인해 주세요.' ? (
          <button style={s.primaryBtn} onClick={() => router.push('/login')}>
            다시 로그인
          </button>
        ) : (
          <div style={s.buttons}>
            <button style={s.cancelBtn} onClick={() => history.back()}>
              취소
            </button>
            <button
              style={{ ...s.primaryBtn, opacity: all && !isPending ? 1 : 0.4 }}
              disabled={!all || isPending}
              onClick={handleSubmit}
            >
              동의하고 시작하기
            </button>
          </div>
        )}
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
  modal: {
    width: '100%',
    maxWidth: '360px',
    background: '#fff',
    borderRadius: '16px',
    padding: '28px 24px',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '16px',
  },
  title: {
    fontSize: '1.0625rem',
    fontWeight: 700,
    whiteSpace: 'pre-line' as const,
    margin: 0,
    textAlign: 'center' as const,
  },
  list: { display: 'flex', flexDirection: 'column' as const, gap: '10px' },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  error: { fontSize: '0.8125rem', color: '#ef4444', margin: 0, textAlign: 'center' as const },
  buttons: { display: 'flex', gap: '8px' },
  cancelBtn: {
    flex: 1,
    padding: '14px',
    background: '#f5f5f5',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.9375rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  primaryBtn: {
    flex: 2,
    padding: '14px',
    background: '#111',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.9375rem',
    fontWeight: 600,
    cursor: 'pointer',
    width: '100%',
  },
} as const;
