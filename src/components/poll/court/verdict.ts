// 판결 화면의 판정 규칙. Node 테스트가 바로 읽도록 import를 두지 않는다.
export function leaning(score: number) {
  return score === 5 ? null : score > 5 ? 'A' : 'B';
}

export function ratio(score: number) {
  return score + ':' + (10 - score);
}

export function opinionValid(value: string) {
  return Array.from(value.trim()).length >= 10;
}

// Figma 「판결탭」 오버레이 규칙. 시계 방향으로 비율이 바뀐다.
// 12시 5:5, 11시 6:4, 9시 7:3, 8시 8:2, 7시 9:1, 7시 반 10:0, 6시 패스. 오른쪽은 대칭.
// 각도는 오른쪽 0°, 위 90°이며 반시계로 늘어난다.
const zones = [
  { from: 75, to: 105, score: 5 },
  { from: 105, to: 140, score: 6 },
  { from: 140, to: 188, score: 7 },
  { from: 188, to: 214, score: 8 },
  { from: 214, to: 236, score: 9 },
  { from: 236, to: 258, score: 10 },
  { from: 258, to: 282, score: null },
  { from: 282, to: 304, score: 0 },
  { from: 304, to: 326, score: 1 },
  { from: 326, to: 352, score: 2 },
  { from: 352, to: 400, score: 3 },
  { from: 40, to: 75, score: 4 },
] as const;
// 이만큼 밀어야 판결하고, 패스는 더 길게 내려야 한다. 그보다 짧으면 안내만 보여 준다.
export const dragCommit = 70;
export const dragShow = 14;
const passCommit = dragCommit * 1.6;

export type DragRead =
  { kind: 'score'; score: number; ready: boolean } | { kind: 'pass'; ready: boolean };

export function readDrag(dx: number, dy: number, binary: boolean): DragRead | null {
  const distance = Math.hypot(dx, dy);
  if (distance < dragShow) return null;
  let angle = (Math.atan2(-dy, dx) * 180) / Math.PI;
  if (angle < 0) angle += 360;
  const zone = zones.find(
    (z) => (angle >= z.from && angle < z.to) || (angle + 360 >= z.from && angle + 360 < z.to),
  );
  if (!zone || zone.score === null) return { kind: 'pass', ready: distance >= passCommit };
  if (binary) {
    // 양자택일은 가로로 밀 때만 고른다. 세로로 기울면 아무것도 고르지 않는다.
    if (Math.abs(dy) > Math.abs(dx) * 1.2) return null;
    return { kind: 'score', score: dx < 0 ? 10 : 0, ready: Math.abs(dx) >= dragCommit };
  }
  return { kind: 'score', score: zone.score, ready: distance >= dragCommit };
}

export type Mood = 'basic' | 'smile' | 'laugh' | 'sulk' | 'frown';
// 기운 쪽은 웃고 다른 쪽은 삐친다. 8:2부터는 더 크게 웃고 찡그린다. 5:5는 둘 다 웃는다.
export function moods(score: number | null): { A: Mood; B: Mood } {
  if (score === null) return { A: 'basic', B: 'basic' };
  if (score === 5) return { A: 'smile', B: 'smile' };
  const strong = Math.abs(score - 5) >= 3;
  const win: Mood = strong ? 'laugh' : 'smile';
  const lose: Mood = strong ? 'frown' : 'sulk';
  return score > 5 ? { A: win, B: lose } : { A: lose, B: win };
}

// 강도 막대에서 켜지는 칸 수. 5:5와 패스에는 막대가 없다.
export function strength(score: number) {
  return Math.abs(score - 5);
}

export function verdictLabel(score: number, binary: boolean) {
  if (binary) return leaning(score) + '편 선택';
  if (score === 5) return '5:5 팽팽하게 판결';
  return ratio(score) + ' ' + leaning(score) + '편으로 판결';
}
