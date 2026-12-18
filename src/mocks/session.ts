// 개발 중 비로그인 화면을 볼 때: localStorage.setItem('msw:guest', '1'). 지우면 다시 로그인 상태다.
export const mockGuest = () =>
  typeof localStorage !== 'undefined' && localStorage.getItem('msw:guest') === '1';
