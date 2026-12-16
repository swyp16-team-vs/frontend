// 개발용 이벤트 계약. GA 속성과 동의 정책 확정 전에는 외부 전송하지 않는다.
type Action =
  | 'write_start'
  | 'write_complete'
  | 'login_prompt'
  | 'publish'
  | 'edit'
  | 'delete'
  | 'share'
  | 'copy_link'
  | 'shared_open'
  | 'vote'
  | 'vote_cancel'
  | 'pass'
  | 'next'
  | 'reason'
  | 'opinion'
  | 'hide_story'
  | 'hide_opinion';
export function record(action: Action, method?: 'swipe' | 'button' | 'slider' | 'neutral') {
  window.dispatchEvent(
    new CustomEvent('poll:demo', { detail: { event: action, method, demo: true } }),
  );
}
