'use client';

import { useState } from 'react';
import { apiFetch } from '@/api/fetch';
import { kakaoSignup, logout } from '@/api/auth/api';
import { AGREEMENT_VERSIONS } from '@/api/auth/api';

type Result =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ok'; data: unknown }
  | { status: 'err'; code: string; message: string };

function useCase() {
  const [result, setResult] = useState<Result>({ status: 'idle' });

  async function run(fn: () => Promise<unknown>) {
    setResult({ status: 'loading' });
    try {
      const data = await fn();
      setResult({ status: 'ok', data: data ?? null });
    } catch (err) {
      const e = err as { code?: string; message?: string };
      setResult({ status: 'err', code: e.code ?? 'UNKNOWN', message: e.message ?? String(err) });
    }
  }

  return { result, run };
}

function ResultBox({ result }: { result: Result }) {
  if (result.status === 'idle') return <span style={s.idle}>대기 중</span>;
  if (result.status === 'loading') return <span style={s.loading}>요청 중…</span>;
  if (result.status === 'ok') return <pre style={s.ok}>{JSON.stringify(result.data, null, 2)}</pre>;
  return (
    <pre style={s.err}>
      code: {result.code}
      {'\n'}
      {result.message}
    </pre>
  );
}

export function ApiTestRunner() {
  const signup = useCase();
  const logoutCase = useCase();
  const retryCase = useCase();

  return (
    <main style={s.page}>
      <h1 style={s.h1}>Auth API 테스트 (MSW)</h1>
      <p style={s.note}>MSW가 활성화된 dev 환경에서만 동작합니다.</p>

      <section style={s.section}>
        <div style={s.row}>
          <div>
            <div style={s.label}>POST /api/v1/auth/kakao/signup</div>
            <div style={s.desc}>expect: 201 · data.returnTo, data.nickname</div>
          </div>
          <button
            style={s.btn}
            disabled={signup.result.status === 'loading'}
            onClick={() =>
              signup.run(() =>
                kakaoSignup({
                  agreements: [
                    { type: 'MINIMUM_AGE', version: AGREEMENT_VERSIONS.MINIMUM_AGE, agreed: true },
                    { type: 'TERMS', version: AGREEMENT_VERSIONS.TERMS, agreed: true },
                    { type: 'PRIVACY', version: AGREEMENT_VERSIONS.PRIVACY, agreed: true },
                  ],
                }),
              )
            }
          >
            실행
          </button>
        </div>
        <ResultBox result={signup.result} />
      </section>

      <section style={s.section}>
        <div style={s.row}>
          <div>
            <div style={s.label}>POST /api/v1/auth/logout</div>
            <div style={s.desc}>expect: 204 · null</div>
          </div>
          <button
            style={s.btn}
            disabled={logoutCase.result.status === 'loading'}
            onClick={() => logoutCase.run(() => logout())}
          >
            실행
          </button>
        </div>
        <ResultBox result={logoutCase.result} />
      </section>

      <section style={s.section}>
        <div style={s.row}>
          <div>
            <div style={s.label}>GET /api/v1/_test/ping — 401 → refresh → retry</div>
            <div style={s.desc}>첫 호출 401 → POST /auth/refresh → 재시도 → data.pong</div>
          </div>
          <button
            style={s.btn}
            disabled={retryCase.result.status === 'loading'}
            onClick={() => retryCase.run(() => apiFetch('/_test/ping'))}
          >
            실행
          </button>
        </div>
        <ResultBox result={retryCase.result} />
      </section>
    </main>
  );
}

const s = {
  page: { padding: '2rem', maxWidth: '640px', margin: '0 auto', fontFamily: 'monospace' },
  h1: { fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.25rem' },
  note: { fontSize: '0.75rem', color: '#888', marginBottom: '2rem' },
  section: {
    borderTop: '1px solid #e5e5e5',
    padding: '1.25rem 0',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.5rem',
  },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' },
  label: { fontSize: '0.875rem', fontWeight: 600 },
  desc: { fontSize: '0.75rem', color: '#888', marginTop: '0.125rem' },
  btn: {
    flexShrink: 0,
    padding: '0.375rem 0.875rem',
    fontSize: '0.75rem',
    border: '1px solid #ccc',
    borderRadius: '6px',
    cursor: 'pointer',
    background: '#fff',
  },
  idle: { fontSize: '0.75rem', color: '#aaa' },
  loading: { fontSize: '0.75rem', color: '#888' },
  ok: {
    margin: 0,
    padding: '0.5rem 0.75rem',
    background: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: '6px',
    fontSize: '0.75rem',
    color: '#166534',
  },
  err: {
    margin: 0,
    padding: '0.5rem 0.75rem',
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '6px',
    fontSize: '0.75rem',
    color: '#991b1b',
  },
} as const;
