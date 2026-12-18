'use client';

import { ProfileTile } from '../member/profile-avatar';
import { Button } from '../ui/button';
import { ModalOverlay } from '../ui/modal-overlay';
import '../member/guest-prompt.css';
import './login-prompt.css';

const TITLE_ID = 'login-prompt-title';

export function LoginPrompt({
  eyebrow,
  note,
  error,
  href,
  onClose,
}: {
  eyebrow?: string;
  note: string;
  error?: string | null;
  href: string;
  onClose: () => void;
}) {
  return (
    <ModalOverlay open placement="center" onDismiss={onClose} aria-labelledby={TITLE_ID}>
      <div className="ui-overlay-confirm guest-dialog">
        <div className="ui-overlay-scroll-body">
          <div className="guest-prompt login-prompt">
            {eyebrow && <span className="login-prompt-eyebrow">{eyebrow}</span>}
            <ProfileTile image={9} />
            <h2 id={TITLE_ID}>
              로그인하고
              <br />
              포인트를 모아보세요
            </h2>
            {error && (
              <p role="alert" className="login-prompt-error">
                {error}
              </p>
            )}
            <p>{note}</p>
            <a className="ui-button login-prompt-kakao" href={href} data-overlay-initial-focus="">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 6l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.3 0 .7.1 1 .1 5 0 9-3.1 9-7S17 4 12 4z" />
              </svg>
              카카오로 로그인하기
            </a>
            <Button variant="secondary" onClick={onClose}>
              로그인 없이 계속 판결하기
            </Button>
          </div>
        </div>
      </div>
    </ModalOverlay>
  );
}
