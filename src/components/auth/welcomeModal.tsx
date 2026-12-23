'use client';

import { startTransition, useEffect, useState } from 'react';
import { WELCOME_STORAGE_KEY } from '@/api/auth/api';
import { quietInstallOffer } from '../poll/device-store';
import { ConfirmDialog } from '../ui/confirm-dialog';

// 가입을 마치고 돌아온 화면에서 한 번만 보여 준다.
export function WelcomeModal() {
  const [nickname, setNickname] = useState<string | null>(null);

  useEffect(() => {
    let saved;
    try {
      saved = sessionStorage.getItem(WELCOME_STORAGE_KEY);
      if (saved) sessionStorage.removeItem(WELCOME_STORAGE_KEY);
    } catch {
      return;
    }
    if (!saved) return;
    quietInstallOffer();
    startTransition(() => setNickname(saved));
  }, []);

  if (!nickname) return null;
  const close = () => setNickname(null);
  return (
    <ConfirmDialog
      open
      title={nickname + ' 님, 반가워요'}
      description="이제 사연을 쓰거나 다른 사람의 고민에 참여할 수 있어요."
      cancelLabel={null}
      confirmLabel="시작하기"
      onClose={close}
      onConfirm={close}
    />
  );
}
