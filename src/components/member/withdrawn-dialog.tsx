'use client';

import { startTransition, useEffect, useState } from 'react';
import { WITHDRAWN_STORAGE_KEY } from '@/api/member/api';
import { Button } from '../ui/button';
import { ModalOverlay } from '../ui/modal-overlay';

const TITLE_ID = 'withdrawn-title';

// 탈퇴하면 전체 새로고침으로 피드에 오므로, 완료 안내는 여기서 한 번만 보여 준다.
export function WithdrawnDialog() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!sessionStorage.getItem(WITHDRAWN_STORAGE_KEY)) return;
      sessionStorage.removeItem(WITHDRAWN_STORAGE_KEY);
    } catch {
      return;
    }
    startTransition(() => setOpen(true));
  }, []);

  const close = () => setOpen(false);
  return (
    <ModalOverlay open={open} placement="center" onDismiss={close} aria-labelledby={TITLE_ID}>
      <div className="ui-overlay-confirm">
        <div className="ui-overlay-scroll-body">
          <h2 id={TITLE_ID} className="ui-overlay-confirm-title">
            탈퇴했어요
          </h2>
          <p className="ui-overlay-description">이용해 주셔서 고마워요.</p>
        </div>
        <div className="ui-overlay-actions">
          <Button onClick={close} data-overlay-initial-focus="">
            확인
          </Button>
        </div>
      </div>
    </ModalOverlay>
  );
}
