// 등록하기 전 사연의 초안. 로그인하고 돌아와도 남도록 localStorage에 둔다.
export const composerKey = 'poll:draft:v2';

// 로그아웃·탈퇴 때 다음 사람이 보지 않도록 지운다.
export function clearDraft(storage: Storage) {
  storage.removeItem(composerKey);
}
