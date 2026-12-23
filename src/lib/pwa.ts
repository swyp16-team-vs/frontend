// 설치한 앱의 이름과 바탕색. 매니페스트와 meta 태그는 CSS 변수를 읽지 못해 값을 옮겨 적는다.
// tokens.css의 --color-bg-arena와 같은지 tests/pwa.test.mjs가 확인한다.
export const APP_BACKGROUND = { light: '#edf0f5', dark: '#0c0f14' } as const;

// 개발 서버에서 설치한 앱을 운영 앱과 구별한다.
export function appName(siteUrl: string) {
  return new URL(siteUrl).hostname === 'judgevs.com' ? '몇대몇' : '몇대몇 DEV';
}

export type InstallDevice = 'ios' | 'android' | 'in-app' | 'desktop';

// 카카오톡처럼 앱 안에 뜨는 브라우저에서는 홈 화면에 추가할 수 없거나 메뉴가 다르다.
const IN_APP =
  /KAKAOTALK|KAKAOSTORY|NAVER\(inapp|DaumApps|Instagram|FBAN|FBAV|FB_IAB|\bLine\/|Threads|Barcelona|everytimeApp|; wv\)/i;

export function installDevice(userAgent: string, touchPoints = 0): InstallDevice {
  // iPad의 Safari는 기본으로 Mac이라고 알린다.
  const ios =
    /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);
  if (IN_APP.test(userAgent)) return 'in-app';
  // iOS의 웹뷰는 사용자 에이전트에 Safari가 없다.
  if (ios) return /Safari\//.test(userAgent) ? 'ios' : 'in-app';
  return /Android/.test(userAgent) ? 'android' : 'desktop';
}

export type ShareMenu = 'page-menu' | 'more' | 'toolbar' | 'chrome' | 'other';

// 아이폰은 브라우저와 Safari의 버전마다 공유 버튼이 있는 곳이 다르다. 탭 배치를 바꾼 경우는 알 수 없어 기본 배치를 따른다.
// iOS 26부터 UA의 OS 버전은 18로 고정돼 Version/ 값을 본다.
export function shareMenu(userAgent: string): ShareMenu {
  if (/CriOS\//.test(userAgent)) return 'chrome';
  const version = Number(/Version\/(\d+)/.exec(userAgent)?.[1]);
  // Version/이 없으면 Safari가 아니다. iPad는 배치가 다르다.
  if (!/iPhone|iPod/.test(userAgent) || !version) return 'other';
  if (version >= 27) return 'page-menu';
  return version === 26 ? 'more' : 'toolbar';
}
