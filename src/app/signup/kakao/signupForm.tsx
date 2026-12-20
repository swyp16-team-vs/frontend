'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSignup } from '@/api/auth/queries';
import { AGREEMENT_VERSIONS } from '@/api/auth/api';
import type { AgreementType } from '@/api/auth/types';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { policyLinks } from '@/lib/policies';
import { useToast } from '@/components/ui/toast';
import './signup-form.css';

// 새 창으로 열어 이미 선택한 동의 상태를 유지한다.
const ITEMS: {
  type: AgreementType;
  label: string;
  terms?: keyof NonNullable<typeof policyLinks>;
}[] = [
  { type: 'MINIMUM_AGE', label: '(필수) 만 14세 이상입니다' },
  { type: 'TERMS', label: '(필수) 이용약관에 동의합니다', terms: '이용약관' },
  { type: 'PRIVACY', label: '(필수) 개인정보 수집·이용에 동의합니다', terms: '개인정보 처리방침' },
];

const SESSION_EXPIRED = '세션이 만료됐어요. 다시 로그인해 주세요.';

export function SignupForm() {
  const router = useRouter();
  const [checked, setChecked] = useState<Set<AgreementType>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { mutate, isPending } = useSignup();

  const [showToast, toast] = useToast();
  const expired = errorMsg === SESSION_EXPIRED;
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
            setErrorMsg(SESSION_EXPIRED);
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
    <ConfirmDialog
      open
      eyebrow="가입 동의"
      title={'몇대몇을 시작하기 전에\n확인해 주세요'}
      confirmLabel={expired ? '다시 로그인' : '동의하고 시작하기'}
      confirmDisabled={!expired && !all}
      loading={isPending}
      onClose={(reason) => {
        // 바깥을 잘못 눌러 가입을 벗어나지 않게 한다.
        if (reason !== 'backdrop' && !isPending) history.back();
      }}
      onConfirm={() => (expired ? router.push('/login') : handleSubmit())}
    >
      <div className="signup-consent" role="group" aria-label="가입 동의">
        <label className="signup-consent-all">
          <input type="checkbox" checked={all} onChange={toggleAll} />
          전체 동의
        </label>
        {ITEMS.map(({ type, label, terms }) => (
          <div key={type}>
            <label>
              <input type="checkbox" checked={checked.has(type)} onChange={() => toggle(type)} />
              {label}
            </label>
            {terms && policyLinks ? (
              <a
                href={policyLinks[terms]}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={terms + ' 보기 (새 창)'}
              >
                보기
              </a>
            ) : (
              terms && (
                <button
                  type="button"
                  aria-label={terms + ' 보기'}
                  onClick={() => showToast(terms + ' 전문은 준비 중이에요')}
                >
                  보기
                </button>
              )
            )}
          </div>
        ))}
      </div>
      {errorMsg && (
        <p className="signup-consent-error" role="alert">
          {errorMsg}
        </p>
      )}
      {toast}
    </ConfirmDialog>
  );
}
