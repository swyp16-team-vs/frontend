'use client';

import type { ReactNode } from 'react';
import { buildKakaoStartUrl } from '@/api/auth/api';
import type { MemberProfile } from '@/api/member/types';
import { Button } from '../ui/button';
import { ProfileTile } from './profile-avatar';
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
      <p className="my-section my-note" role="status">
        내 정보를 불러오고 있어요.
      </p>
    );
  if (account.status === 'error')
    return (
      <section className="my-section">
        <LoadError message="내 정보를 불러오지 못했어요." retry={account.retry} />
      </section>
    );
  return (
    <section className="my-guest">
      <ProfileTile image={9} />
      <h2>로그인하면 내 기록을 볼 수 있어요</h2>
      <p>
        레벨, 포인트와 내가 올린 사연이 여기에 모여요.
        <br />
        판결과 둘러보기는 로그인 없이 계속할 수 있어요.
      </p>
      {/* BE 복귀 허용 목록에 /me가 없어 returnTo를 보내면 로그인이 거절된다. */}
      <a className="ui-button ui-button-primary" href={buildKakaoStartUrl()}>
        로그인하기
      </a>
    </section>
  );
}
