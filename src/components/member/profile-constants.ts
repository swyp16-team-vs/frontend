// 서버가 주는 imgProfile(1~9)과 level(1~7)을 그림·이름으로 바꾸는 표.
// 색은 디자인 시안의 캐릭터 고유색이라 테마 토큰과 따로 둔다.
export type CharacterShape =
  'cloud' | 'dia' | 'sun' | 'ghost' | 'clover' | 'squish' | 'wave' | 'leaf' | 'ball';

export type ImageId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export const CHARACTERS: Record<
  ImageId,
  { shape: CharacterShape; name: string; color: string; background: string }
> = {
  1: { shape: 'cloud', name: '몽글', color: '#f59aa5', background: '#fad7db' },
  2: { shape: 'dia', name: '반듯', color: '#f5b841', background: '#f7de95' },
  3: { shape: 'sun', name: '반짝', color: '#ff9a5c', background: '#fbd5bf' },
  4: { shape: 'ghost', name: '포근', color: '#93bbea', background: '#d9e7f6' },
  5: { shape: 'clover', name: '단단', color: '#f07c84', background: '#f9d0d2' },
  6: { shape: 'squish', name: '말랑', color: '#9ea5f3', background: '#dcdef8' },
  7: { shape: 'wave', name: '물결', color: '#c6a2ea', background: '#ecddf8' },
  8: { shape: 'leaf', name: '새잎', color: '#b2d466', background: '#e8f2c6' },
  9: { shape: 'ball', name: '동글', color: '#7fb9be', background: '#cfe9eb' },
};

export const IMAGE_IDS = Object.keys(CHARACTERS).map(Number) as ImageId[];

// 가입 기본 이미지. 알 수 없는 값이 와도 빈 칸 대신 이 캐릭터를 보여 준다.
const DEFAULT_IMAGE: ImageId = 1;

export function toImageId(value: number | undefined): ImageId {
  return IMAGE_IDS.find((id) => id === value) ?? DEFAULT_IMAGE;
}

export const LEVELS = [
  { name: '견습 배심원', short: '견습', points: 0 },
  { name: '새내기 배심원', short: '새내기', points: 100 },
  { name: '성실 배심원', short: '성실', points: 300 },
  { name: '노련한 배심원', short: '노련한', points: 700 },
  { name: '명판관', short: '명판관', points: 1300 },
  { name: '대법관', short: '대법관', points: 2200 },
  { name: '몇대몇 솔로몬', short: '솔로몬', points: 3500 },
] as const;

type LevelInput = {
  level: number;
  totalPoints: number;
  nextLevelName?: string | null;
  pointsToNextLevel?: number | null;
};

// 서버가 준 남은 포인트를 먼저 쓰고, 없으면 위 표로 계산한다. 마지막 레벨은 next가 null이다.
export function levelProgress(profile: LevelInput) {
  const { level, totalPoints } = profile;
  const next = LEVELS[level];
  if (!next) return { percent: 100, next: null };

  const start = LEVELS[level - 1].points;
  const remaining = Math.max(0, profile.pointsToNextLevel ?? next.points - totalPoints);
  const earned = Math.max(0, totalPoints - start);
  const whole = earned + remaining;
  return {
    percent: whole ? Math.round((earned / whole) * 100) : 0,
    next: { name: profile.nextLevelName ?? next.name, remaining },
  };
}
