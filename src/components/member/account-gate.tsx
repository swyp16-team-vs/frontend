'use client';

import type { ReactNode } from 'react';
import type { MemberProfile } from '@/api/member/types';
import { Button } from '../ui/button';
import { Bars, Skeleton } from '../ui/skeleton';
import { GuestPrompt } from './guest-prompt';
import { useAccount } from './use-account';
import './my-page.css';

export function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="my-error">
      <p role="alert">{message}</p>
      <Button variant="secondary" onClick={retry}>
        다시 시도
      </Button>
    </div>
  );
}

// 로그인한 회원에게만 children을 보여 준다.
export function AccountGate({
  children,
}: {
  children: (profile: MemberProfile['data']) => ReactNode;
}) {
  const account = useAccount();

  if (account.status === 'member') return children(account.profile);
  if (account.status === 'checking')
    return (
      <section className="my-section">
        <Skeleton label="내 정보를 불러오고 있어요.">
          <Bars widths={[40, 100, 70]} tall />
        </Skeleton>
      </section>
    );
  if (account.status === 'error')
    return (
      <section className="my-section">
        <LoadError message="내 정보를 불러오지 못했어요." retry={account.retry} />
      </section>
    );
  return (
    <section className="my-guest">
      <GuestPrompt />
    </section>
  );
}
