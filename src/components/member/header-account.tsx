'use client';

import Link from 'next/link';
import { buildKakaoStartUrl } from '@/api/auth/api';
import { ProfileRing } from './profile-avatar';
import { levelProgress, toImageId } from './profile-constants';
import { useAccount } from './use-account';
import './header-account.css';

export function HeaderAccount() {
  const account = useAccount();

  if (account.status === 'checking')
    return (
      <span className="header-account" role="status" aria-label="로그인 상태를 확인하는 중">
        <span className="header-chip header-chip-empty" />
      </span>
    );
  if (account.status === 'guest')
    return (
      <a className="header-account" href={buildKakaoStartUrl()}>
        <span className="header-login">로그인</span>
      </a>
    );
  if (account.status === 'error')
    return (
      <button
        type="button"
        className="header-account"
        aria-label="내 정보를 불러오지 못했어요. 다시 시도"
        onClick={account.retry}
      >
        <span className="header-chip header-chip-retry">다시 시도</span>
      </button>
    );

  const { nickname, level, imgProfile } = account.profile;
  const { percent, next } = levelProgress(account.profile);
  return (
    <Link
      className="header-account"
      href="/me"
      aria-label={`${nickname} 마이 페이지, 레벨 ${level}. ${next ? `다음 레벨까지 ${percent}%` : '최고 레벨'}`}
    >
      <span className="header-chip">
        <ProfileRing image={toImageId(imgProfile)} level={level} percent={percent} />
        Lv.{level}
      </span>
    </Link>
  );
}
