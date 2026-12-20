import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { badgeListSchema, badgePreview, claimedSchema } from '../src/api/member/badges.ts';

const earned = {
  badgeId: 1,
  category: '시작',
  status: 'EARNED',
  isEarned: true,
  isSeen: true,
  name: '첫 판결',
  description: '판결했어요',
};
const locked = {
  badgeId: 2,
  category: '시작',
  status: 'LOCKED',
  isEarned: false,
  isSeen: false,
  hint: '물어볼 차례',
  name: '숨김',
  description: '숨김',
};
const data = {
  totalCount: 3,
  earnedCount: 2,
  unseenCount: 1,
  badges: [locked, earned, { ...earned, badgeId: 3, isSeen: false }],
};

test('잠금 조건과 이름을 숨기고 미확인 배지를 먼저 보여 준다', () => {
  const { badges } = badgeListSchema.parse({ data }).data;
  assert.equal(badges[0].name, undefined);
  assert.equal(badges[0].description, undefined);
  assert.deepEqual(
    badgePreview(badges).map((x) => x.badgeId),
    [3, 1, 2],
  );
  assert.equal(badges[0].badgeId, 2);
});
test('중복 ID와 집계 불일치는 거부하고 빈 수령 결과는 허용한다', () => {
  for (const patch of [
    { unseenCount: 2 },
    { badges: [locked, earned, { ...earned, isSeen: false }] },
  ]) {
    assert.equal(badgeListSchema.safeParse({ data: { ...data, ...patch } }).success, false);
  }
  assert.deepEqual(claimedSchema.parse({ data: { badges: [] } }).data.badges, []);
});
test('배지 26종은 획득과 잠금 그림을 각각 가진다', () => {
  const svg = readFileSync(new URL('../public/badges.svg', import.meta.url), 'utf8');
  assert.doesNotMatch(svg, /NaN|undefined|<script|<foreignObject|<image/);
  for (let i = 1; i <= 26; i++)
    for (const suffix of ['', '-locked']) assert(svg.includes(`id="badge-${i}${suffix}"`));
});
