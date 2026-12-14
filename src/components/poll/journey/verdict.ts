export function leaning(score: number) {
  return score === 5 ? null : score > 5 ? 'A' : 'B';
}

export function ratio(score: number) {
  return score + ':' + (10 - score);
}

export function opinionValid(value: string) {
  return Array.from(value.trim()).length >= 10;
}

// 배심원 예시 20명과 이번 선택을 합친 분포. 인덱스는 A에 준 점수다.
export function practiceResult(scale: boolean, score: number) {
  const counts = scale ? [1, 1, 1, 2, 1, 2, 3, 4, 2, 2, 1] : [8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12];
  counts[score]++;
  const total = counts.reduce((sum, n) => sum + n, 0);
  const mean = counts.reduce((sum, n, i) => sum + n * i, 0) / total;
  return { counts, total, mean, percent: Math.round(mean * 10) };
}
