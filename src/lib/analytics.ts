// 운영에서 설정과 개별 동의가 모두 있을 때만 태그를 로드한다.
const id = process.env.NEXT_PUBLIC_GA_ID ?? '';
const consentKey = 'judgevs:analytics:' + id;
const origin = 'https://judgevs.com';
const safeFields = {
  page_location: origin + '/',
  page_title: '몇대몇',
  page_referrer: '',
  allow_google_signals: false,
  allow_ad_personalization_signals: false,
};
const events = [
  'poll_write_start',
  'poll_created',
  'vote_submitted',
  'poll_passed',
  'share_copied',
  'signup_completed',
  'badge_opened',
] as const;
type EventName = (typeof events)[number];
// 이벤트에 덧붙일 수 있는 값. 정해진 선택지만 두고 자유 입력은 받지 않는다.
type Detail = { pass_method: 'button' | 'swipe' | 'keyboard' };

// 기기 식별값은 읽지 않는다. 서버가 부여한 두 값만 브라우저 메모리에 둔다.
type Group = 'A' | 'B';
let group: Group | undefined;
const listeners = new Set<() => void>();
export const getGroup = () => group;
export function subscribeGroup(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function receiveGroup(value: string | null) {
  if (typeof window === 'undefined' || (value !== 'A' && value !== 'B') || value === group) return;
  group = value;
  listeners.forEach((notify) => notify());
}

type AnalyticsWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  dataLayer?: unknown[];
  judgevsAnalyticsConsent?: boolean;
};

export function canMeasure() {
  return (
    typeof window !== 'undefined' &&
    window.location.origin === origin &&
    /^G-[A-Z0-9]{6,20}$/.test(id) &&
    window.navigator.doNotTrack !== '1'
  );
}

export function consented() {
  try {
    return canMeasure() && localStorage.getItem(consentKey) === 'yes';
  } catch {
    return false;
  }
}

const consentListeners = new Set<() => void>();
export function listenConsent(listener: () => void) {
  consentListeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    consentListeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function setConsent(allow: boolean) {
  if (!canMeasure()) return;
  try {
    if (allow) localStorage.setItem(consentKey, 'yes');
    else localStorage.removeItem(consentKey);
  } catch {
    if (allow) return;
  }
  syncTag();
  consentListeners.forEach((notify) => notify());
}

export function syncTag() {
  const allow = consented();
  if (!canMeasure()) return;
  const target: AnalyticsWindow = window;
  if (target.judgevsAnalyticsConsent === allow) return;
  target.judgevsAnalyticsConsent = allow;
  Reflect.set(target, `ga-disable-${id}`, !allow);
  if (target.gtag) {
    target.gtag('consent', 'update', { analytics_storage: allow ? 'granted' : 'denied' });
    return;
  }
  if (!allow) return;
  const queue = (target.dataLayer ??= []);
  target.gtag = function () {
    // gtag.js는 배열 대신 arguments를 읽는다.
    // eslint-disable-next-line prefer-rest-params
    queue.push(arguments);
  };
  target.gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  target.gtag('js', new Date());
  target.gtag('config', id, { ...safeFields, send_page_view: false });
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.appendChild(script);
}

export function track(name: EventName, detail?: Detail) {
  if (typeof window === 'undefined' || !events.includes(name)) return;
  const target: AnalyticsWindow = window;
  if (
    target.location.origin !== origin ||
    target.judgevsAnalyticsConsent !== true ||
    target.navigator.doNotTrack === '1'
  )
    return;
  // 사연 제목, slug, ref, 원래 주소, 작성 내용은 이벤트에 포함하지 않는다.
  try {
    target.gtag?.('event', name, {
      ...(group && { experiment_group: group }),
      ...(detail && { pass_method: detail.pass_method }),
      ...safeFields,
    });
  } catch {
    /* 측정 실패는 작업 완료를 막지 않는다. */
  }
}
