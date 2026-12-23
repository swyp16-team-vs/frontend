'use client';

import { buildKakaoStartUrl } from '@/api/auth/api';
import { InstallMenu } from '../pwa/install-menu';
import { Button } from '../ui/button';
import { ModalOverlay } from '../ui/modal-overlay';
import { ProfileTile } from './profile-avatar';
import './guest-prompt.css';

const TITLE_ID = 'guest-prompt-title';

export function GuestPrompt({ onClose }: { onClose?: () => void }) {
  return (
    <div className="guest-prompt">
      <ProfileTile image={9} />
      <h2 id={onClose && TITLE_ID}>로그인하면 내 기록을 볼 수 있어요</h2>
      <p>
        레벨, 포인트, 배지와 내가 올린 사연이 여기에 모여요.
        <br />
        판결과 둘러보기는 로그인 없이 계속할 수 있어요.
      </p>
      {/* BE 복귀 허용 목록에 /me가 없어 returnTo를 보내면 로그인이 거절된다. */}
      <a
        className="ui-button ui-button-primary"
        href={buildKakaoStartUrl()}
        data-overlay-initial-focus={onClose && ''}
      >
        로그인하기
      </a>
      {onClose && (
        <Button variant="secondary" onClick={onClose}>
          나중에 할게요
        </Button>
      )}
      <InstallMenu className="guest-prompt-install" />
    </div>
  );
}

export function GuestDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <ModalOverlay open={open} placement="center" onDismiss={onClose} aria-labelledby={TITLE_ID}>
      <div className="ui-overlay-confirm guest-dialog">
        <div className="ui-overlay-scroll-body">
          <GuestPrompt onClose={onClose} />
        </div>
      </div>
    </ModalOverlay>
  );
}
