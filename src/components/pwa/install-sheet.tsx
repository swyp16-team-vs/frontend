'use client';

import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { queryKeys } from '@/api/keys';
import { shareMenu, type InstallDevice, type ShareMenu } from '@/lib/pwa';
import { BottomSheet } from '../ui/bottom-sheet';
import { Button } from '../ui/button';
import { useToast } from '../ui/toast';
import './install.css';

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
const SHARE = 'M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2';
const MORE =
  'M11 5a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 19a1 1 0 1 0 2 0a1 1 0 1 0-2 0';
const ADD = 'M4 4h16v16H4zM12 8.5v7M8.5 12h7';
const DONE = 'M5 12.5l4.5 4.5L19 7.5';
const LINK =
  'M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 6 6l1-1';
const OPEN = 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6';

const PAGE_MENU = 'M4 7h16M4 12h16M4 17h10';
const DOTS =
  'M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0';
const BACK = 'M15 5l-7 7 7 7';
const FORWARD = 'M9 5l7 7-7 7';
const RELOAD = 'M19 12a7 7 0 1 1-2-5l2 2M19 4v5h-5';
const BOOK =
  'M12 6c-2-1.5-5-2-8-1.5V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5C17 4 14 4.5 12 6zM12 6v13.5';
const TABS = 'M9 9h11v11H9zM15 9V4H4v11h5';

type Step = { icon: string; text: ReactNode; note?: string };

const SHARE_IN_MENU = {
  icon: SHARE,
  text: '메뉴에서 「공유」를 눌러요',
  note: '주소창 가까이에 이 모양이 바로 보이면 그걸 눌러요',
};
// 아이폰에서 공유 메뉴를 여는 방법. 그다음은 모두 같다.
const SHARE_STEPS: Record<ShareMenu, Step[]> = {
  'page-menu': [
    {
      icon: PAGE_MENU,
      text: '주소 왼쪽의 줄 세 개를 눌러요',
      note: '안 보이면 화면 아래 주소를 한 번 눌러요',
    },
    SHARE_IN_MENU,
  ],
  more: [
    {
      icon: DOTS,
      text: '주소 오른쪽의 점 세 개를 눌러요',
      note: '안 보이면 화면 아래 주소를 한 번 눌러요',
    },
    SHARE_IN_MENU,
  ],
  toolbar: [
    {
      icon: SHARE,
      text: '화면 아래 가운데 공유 버튼을 눌러요',
      note: '안 보이면 화면을 살짝 아래로 내려요',
    },
  ],
  chrome: [
    {
      icon: SHARE,
      text: '주소 오른쪽의 공유 버튼을 눌러요',
      note: '안 보이면 화면을 살짝 아래로 내려요',
    },
  ],
  other: [{ icon: SHARE, text: '주소창 옆의 공유 버튼을 눌러요', note: '메뉴 안에 있기도 해요' }],
};
const IOS_STEPS: Step[] = [
  {
    icon: ADD,
    text: '「홈 화면에 추가」를 골라요',
    note: '안 보이면 「더 보기」를 누르거나 목록을 아래로 내려요',
  },
  { icon: DONE, text: '오른쪽 위 「추가」를 누르면 끝이에요' },
];

const STEPS: Record<'android' | 'in-app', Step[]> = {
  android: [
    { icon: MORE, text: '브라우저 메뉴를 열어요', note: '보통 화면 위나 아래 끝에 있어요' },
    { icon: ADD, text: '「홈 화면에 추가」를 골라요', note: '「앱 설치」로 보이기도 해요' },
    { icon: DONE, text: '「설치」나 「추가」를 누르면 끝이에요' },
  ],
  'in-app': [
    { icon: LINK, text: '아래에서 주소를 복사해요' },
    { icon: OPEN, text: 'Safari나 Chrome에 붙여 넣어 열어요' },
    { icon: ADD, text: '마이에서 「홈 화면에 추가」를 눌러요' },
  ],
};

// 브라우저의 막대를 그대로 그려 누를 곳을 짚어 준다. 같은 내용이 아래 단계에 글로 있다.
function BrowserBar({ menu }: { menu: ShareMenu }) {
  if (menu === 'other') return null;
  const spot = (d: string) => (
    <span className="install-bar-spot">
      <Glyph d={d} />
    </span>
  );
  if (menu === 'toolbar')
    return (
      <div className="install-bar" data-menu={menu} aria-hidden="true">
        <Glyph d={BACK} />
        <Glyph d={FORWARD} />
        {spot(SHARE)}
        <Glyph d={BOOK} />
        <Glyph d={TABS} />
      </div>
    );
  if (menu === 'chrome')
    return (
      <div className="install-bar" aria-hidden="true">
        <span className="install-bar-address" data-menu={menu}>
          <b>{location.host}</b>
          {spot(SHARE)}
        </span>
      </div>
    );
  return (
    <div className="install-bar" aria-hidden="true">
      <span className="install-bar-round">
        <Glyph d={BACK} />
      </span>
      <span className="install-bar-address">
        {menu === 'page-menu' && spot(PAGE_MENU)}
        <b>{location.host}</b>
        <Glyph d={RELOAD} />
      </span>
      {menu === 'more' ? (
        spot(DOTS)
      ) : (
        <span className="install-bar-round">
          <Glyph d={TABS} />
        </span>
      )}
    </div>
  );
}

export function InstallSheet({
  open,
  device,
  onClose,
}: {
  open: boolean;
  device: InstallDevice;
  onClose: () => void;
}) {
  // useAccount를 쓰면 안 된다. 비회원 화면에서 회원 조회가 다시 시작돼 화면이 로딩으로 바뀌고,
  // 이 시트가 사라졌다 나타나며 조회가 끝없이 반복된다. 이미 받아 둔 값만 읽는다.
  const member = useQueryClient().getQueryData(queryKeys.me.profile()) !== undefined;
  const [showToast, toast] = useToast();
  // PC에서는 브라우저가 설치 창을 띄울 수 있을 때만 메뉴가 보여 여기까지 거의 오지 않는다.
  const kind = device === 'desktop' ? 'android' : device;
  const menu = shareMenu(navigator.userAgent);
  const steps = kind === 'ios' ? [...SHARE_STEPS[menu], ...IOS_STEPS] : STEPS[kind];

  async function copy() {
    try {
      await navigator.clipboard.writeText(location.origin);
      showToast('주소를 복사했어요');
    } catch {
      showToast('주소를 복사하지 못했어요. 다시 시도해 주세요');
    }
  }

  return (
    <BottomSheet
      open={open}
      title={kind === 'in-app' ? '브라우저에서 열어 주세요' : '홈 화면에 추가하기'}
      closePlacement="footer"
      footer={kind === 'in-app' && <Button onClick={() => void copy()}>주소 복사하기</Button>}
      onClose={onClose}
    >
      <p className="install-lead">
        {kind === 'in-app'
          ? '지금 보는 화면에서는 홈 화면에 추가할 수 없어요.'
          : '앱처럼 아이콘을 눌러 바로 열 수 있어요.'}
      </p>
      {kind === 'ios' && <BrowserBar menu={menu} />}
      <ol className="install-steps">
        {steps.map(({ icon, text, note }) => (
          <li key={icon}>
            <span className="install-step-icon">
              <Glyph d={icon} />
            </span>
            <span>
              {text}
              {note && <small>{note}</small>}
            </span>
          </li>
        ))}
      </ol>
      {kind === 'ios' && (
        <p className="install-note">
          {member
            ? '추가한 앱에서 한 번 더 로그인하면 내 기록이 그대로 보여요.'
            : '로그인 없이 한 판결은 앱으로 이어지지 않을 수 있어요. 앱에서 로그인하고 판결하면 기록이 모여요.'}
        </p>
      )}
      {toast}
    </BottomSheet>
  );
}
