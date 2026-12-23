'use client';

import Image from 'next/image';
import { shouldOfferInstall } from '@/lib/pwa';
import { useAccount } from '../member/use-account';
import { useInstallOffer } from '../poll/device-store';
import { Button } from '../ui/button';
import { useInstall } from './install-menu';
import './install.css';

// 피드 위쪽에서 설치를 먼저 권하는 한 줄. ✕를 누르면 다시 권하지 않는다.
export function InstallOffer() {
  const { state, start, sheet } = useInstall();
  const account = useAccount();
  const [offer, close] = useInstallOffer();
  const visible =
    !!state && shouldOfferInstall({ ...state, ...offer, member: account.status === 'member' });

  return (
    <>
      {visible && (
        <aside className="install-offer" aria-label="홈 화면에 추가 안내">
          <Image src="/icons/app-192.png" width={44} height={44} alt="" unoptimized />
          <p>
            몇대몇을 <span>앱처럼 열어 보세요</span>
          </p>
          <Button onClick={() => void start()}>추가하기</Button>
          <button type="button" className="install-offer-close" aria-label="닫기" onClick={close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </aside>
      )}
      {sheet}
    </>
  );
}
