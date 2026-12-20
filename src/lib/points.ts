// 포인트 알림 문구. 「+12 포인트 (이유)」 형식이면 토스트가 동전을 붙인다.
export const pointText = (earned: number, reason: string) =>
  `+${earned.toLocaleString('ko-KR')} 포인트 (${reason})`;

export function updatedPointBalance(before: number, after: number) {
  return after > before ? `현재 ${after.toLocaleString('ko-KR')} 포인트` : null;
}

export function parsePointText(text: string) {
  if (/^현재 [\d,]+ 포인트$/.test(text)) return { amount: text, reason: null };
  const match = /^(\+[\d,]+ 포인트) \((.+)\)$/.exec(text);
  return match && { amount: match[1], reason: match[2] };
}
