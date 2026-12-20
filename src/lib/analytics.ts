// 기본은 비활성이다. 운영에서 동의 후 주입한 GA4 태그가 있을 때만 호출한다.
const events = [
  'poll_write_start',
  'poll_created',
  'vote_submitted',
  'share_copied',
  'signup_completed',
  'badge_opened',
] as const;
type EventName = (typeof events)[number];

type AnalyticsWindow = Window & {
  gtag?: (command: 'event', name: EventName, params: Record<string, string | boolean>) => void;
  judgevsAnalyticsConsent?: boolean;
};

export function track(name: EventName) {
  if (typeof window === 'undefined' || !events.includes(name)) return;
  const target: AnalyticsWindow = window;
  if (
    target.location.origin !== 'https://judgevs.com' ||
    target.judgevsAnalyticsConsent !== true ||
    target.navigator.doNotTrack === '1'
  )
    return;
  // 사연 제목, slug, ref, 원래 주소, 작성 내용은 이벤트에 포함하지 않는다.
  try {
    target.gtag?.('event', name, {
      page_location: target.location.origin + '/',
      page_title: '몇대몇',
      page_referrer: '',
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
  } catch {
    /* 측정 실패는 작업 완료를 막지 않는다. */
  }
}
