// BE처럼 포인트를 쌓는다. 새로고침 전까지 유지한다.
export const mockPoints = {
  total: 837,
  toasts: [] as { totalPoints: number; items: { actionType: string; points: number }[] }[],
};

// 개발 중 비로그인 화면을 볼 때: localStorage.setItem('msw:guest', '1'). 지우면 다시 로그인 상태다.
export const mockGuest = () =>
  typeof localStorage !== 'undefined' && localStorage.getItem('msw:guest') === '1';
