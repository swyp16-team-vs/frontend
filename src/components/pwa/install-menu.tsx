'use client';

import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { promptInstall, useInstallState } from './install-store';
import { InstallSheet } from './install-sheet';

// 누르면 브라우저의 설치 창을, 띄울 수 없으면 직접 추가하는 방법을 보여 준다.
export function useInstall() {
  const state = useInstallState();
  const [open, setOpen] = useState(false);

  async function start() {
    if (!(await promptInstall())) setOpen(true);
  }
  // 부른 자리(푸터 등)의 글자 정렬과 버튼 모양을 물려받지 않게 body에 그린다.
  const sheet =
    state &&
    createPortal(
      <InstallSheet open={open} device={state.device} onClose={() => setOpen(false)} />,
      document.body,
    );
  return { state, start, sheet };
}

// 「홈 화면에 추가」 메뉴. 이미 앱으로 열었거나 설치할 수 없는 PC에서는 보이지 않는다.
export function InstallMenu({ className, children }: { className?: string; children?: ReactNode }) {
  const { state, start, sheet } = useInstall();
  if (!state) return null;
  const available = !state.installed && (state.device !== 'desktop' || state.promptable);
  return (
    <>
      {available && (
        <button type="button" className={className} onClick={() => void start()}>
          홈 화면에 추가
          {children}
        </button>
      )}
      {sheet}
    </>
  );
}
