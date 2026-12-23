import { useSyncExternalStore } from 'react';
import { installDevice, type InstallDevice } from '@/lib/pwa';
import { stopInstallOffers } from '../poll/device-store';

// Chromium에만 있어 TypeScript의 기본 타입에 없다.
type InstallPromptEvent = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export type InstallState = { device: InstallDevice; installed: boolean; promptable: boolean };

let promptEvent: InstallPromptEvent | null = null;
let state: InstallState | null = null;
const listeners = new Set<() => void>();

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // 예전 iOS는 display-mode 대신 이 값으로 알린다.
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function update(change: Partial<InstallState>) {
  state = { ...read(), ...change };
  listeners.forEach((notify) => notify());
}

function read(): InstallState {
  return (state ??= {
    device: installDevice(navigator.userAgent, navigator.maxTouchPoints),
    installed: isStandalone(),
    promptable: false,
  });
}

// 이 이벤트는 화면이 준비되기 전에 올 수 있어 instrumentation-client.ts에서 먼저 듣는다.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    // 첫 방문에 브라우저가 스스로 띄우는 안내를 막고, 우리가 정한 때에 보인다.
    event.preventDefault();
    promptEvent = event as InstallPromptEvent;
    update({ promptable: true });
  });
  window.addEventListener('appinstalled', () => {
    promptEvent = null;
    // 설치한 뒤 브라우저로 다시 들어오면 설치 여부를 알 수 없어 여기서 남긴다.
    stopInstallOffers();
    update({ installed: true, promptable: false });
  });
}

// 모바일 브라우저에서만 먼저 권한다. 설치한 앱과 PC는 제외한다.
export function canOfferInstall({ device, installed } = read()) {
  return !installed && device !== 'desktop';
}

// 설치 창을 띄웠으면 true. 띄우지 못하면 호출한 쪽에서 직접 추가하는 방법을 보여 준다.
export async function promptInstall(): Promise<boolean> {
  const event = promptEvent;
  if (!event) return false;
  // 한 이벤트로는 한 번만 띄울 수 있다. 취소하면 브라우저가 다시 알려 줄 때까지 방법 안내로 대신한다.
  promptEvent = null;
  try {
    await event.prompt();
    await event.userChoice;
    return true;
  } catch {
    return false;
  } finally {
    if (!promptEvent) update({ promptable: false });
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => void listeners.delete(notify);
}

// 서버와 첫 화면에서는 기기를 알 수 없어 null이다.
export function useInstallState(): InstallState | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
