'use client';

import { useState } from 'react';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { InstallSheet } from './install-sheet';
import { promptInstall, useInstallState } from './install-store';

// 판결을 여러 번 한 사람에게 결과를 본 뒤 한 번 권하는 창. 설치를 마치거나 닫으면 onClose를 부른다.
export function InstallPrompt({ onClose }: { onClose: () => void }) {
  const state = useInstallState();
  const [guide, setGuide] = useState(false);
  if (!state) return null;

  return (
    <>
      <ConfirmDialog
        open={!guide}
        eyebrow="판결이 재미있었다면"
        title="몇대몇을 앱처럼 열어 보세요"
        description="홈 화면에 추가하면 아이콘을 눌러 바로 판결할 수 있어요."
        cancelLabel="나중에"
        confirmLabel="추가하기"
        onClose={onClose}
        onConfirm={async () => {
          if (await promptInstall()) onClose();
          else setGuide(true);
        }}
      />
      <InstallSheet open={guide} device={state.device} onClose={onClose} />
    </>
  );
}
