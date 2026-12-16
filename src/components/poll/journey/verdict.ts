import type { Draft } from '@/api/poll/draft';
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

export function swipeScore(dx: number, dy: number, width: number, scale: boolean) {
  if (width <= 0 || Math.abs(dx) < width * 0.16 || Math.abs(dx) <= Math.abs(dy)) return null;
  return scale ? Math.max(0, Math.min(10, Math.round(5 - (10 * dx) / width))) : dx < 0 ? 10 : 0;
}

// 작성자 화면과 배심원 결과가 같은 예시를 보여 주도록 한다.
export function sampleDecision(story: Draft) {
  const side = story.title.length % 2 === 0 ? 'A' : 'B';
  const score = story.mode === 'SCALE' ? (side === 'A' ? 7 : 3) : side === 'A' ? 10 : 0;
  return {
    side,
    label: story.mode === 'SCALE' ? ratio(score) : side + '편',
    reason: (story.reasons.COMMON ?? story.reasons[side]).find((r) => r.trim()) ?? story[side],
  };
}

export function durationLabel(duration: Draft['duration']) {
  if (duration === '24시간') return 'D-1';
  if (duration === '3일') return 'D-3';
  if (duration === '일주일') return 'D-7';
  return duration;
}
