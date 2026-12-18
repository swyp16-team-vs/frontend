// 판결 제출 오류 코드별 안내. 선택과 입력은 그대로 두고 다시 시도하게 한다.
// code가 없으면 서버에 닿지 못한 경우다.
export function voteErrorText(code?: string) {
  switch (code) {
    case undefined:
      return '연결이 끊겼어요. 다시 시도해 주세요.';
    case 'VOTE_OTHER_OPINION_REJECTED':
      return '기타 의견에 쓸 수 없는 표현이 있어요. 고쳐서 다시 제출해 주세요.';
    case 'VOTE_INVALID_REQUEST':
      return '고른 내용을 다시 확인해 주세요.';
    case 'VOTE_VOTER_KEY_REQUIRED':
      return '쿠키가 막혀 있어 판결을 저장할 수 없어요. 브라우저에서 쿠키를 허용하고 다시 시도해 주세요.';
    case 'VOTE_OWN_POLL':
      return '내 사연에는 판결할 수 없어요.';
    case 'VOTE_POLL_CLOSED':
      return '판결이 마감된 사연이에요.';
    case 'POLL_NOT_FOUND':
    case 'POLL_DELETED':
    case 'POLL_HIDDEN':
      return '볼 수 없는 사연이에요.';
    case 'VOTE_SUBMISSION_UNAVAILABLE':
      return '지금은 판결을 저장할 수 없어요. 잠시 후 다시 시도해 주세요.';
    default:
      return '판결을 저장하지 못했어요. 다시 시도해 주세요.';
  }
}
