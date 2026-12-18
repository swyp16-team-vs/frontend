import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CHARACTERS,
  IMAGE_IDS,
  LEVELS,
  levelProgress,
  toImageId,
} from '../src/components/member/profile-constants.ts';

test('이미지 번호 1~9는 시안 순서의 캐릭터다', () => {
  assert.deepEqual(
    IMAGE_IDS.map((id) => CHARACTERS[id].name),
    ['몽글', '반듯', '반짝', '포근', '단단', '말랑', '물결', '새잎', '동글'],
  );
  assert.equal(toImageId(9), 9);
  assert.equal(toImageId(undefined), 1);
  assert.equal(toImageId(10), 1);
});

test('진행률은 현재 레벨 시작점부터 다음 레벨까지다', () => {
  assert.equal(LEVELS.length, 7);
  assert.deepEqual(levelProgress({ level: 2, totalPoints: 160, pointsToNextLevel: 140 }), {
    percent: 30,
    next: { name: '성실 배심원', remaining: 140 },
  });
  assert.equal(levelProgress({ level: 1, totalPoints: 0 }).percent, 0);
});

test('레벨이 포인트보다 늦게 올라도 남은 포인트가 음수가 되지 않는다', () => {
  for (const pointsToNextLevel of [null, -60]) {
    const { percent, next } = levelProgress({ level: 1, totalPoints: 160, pointsToNextLevel });
    assert.equal(percent, 100);
    assert.equal(next.remaining, 0);
  }
});

test('마지막 레벨은 다음 레벨이 없다', () => {
  assert.deepEqual(levelProgress({ level: 7, totalPoints: 3578 }), { percent: 100, next: null });
});
