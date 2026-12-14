// 등록·투표 계약이 확정될 때까지 개발 환경에서만 예시를 제공한다.
export const journeyEnabled =
  process.env.NODE_ENV === 'development' ||
  process.env.NEXT_PUBLIC_SITE_URL === 'https://dev.judgevs.com';
