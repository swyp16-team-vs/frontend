import test from 'node:test';
import assert from 'node:assert/strict';
import { readSuggestions, requestSchema } from '../src/api/ai/reasons.ts';
const request = {
  title: ' 내일 메뉴 ',
  optionA: '국수',
  optionB: '덮밥',
  judgeType: 'BINARY',
  scope: 'ALL',
  body: '점심',
  category: 'DAILY',
};
const response = (sides, remainingToday = 1) => ({
  data: { remainingToday, reasonOptions: sides.map((side, i) => ({ side, body: '이유 ' + i })) },
});
test('전체 생성에는 분석용 입력만 보낸다', () => {
  assert.deepEqual(requestSchema.parse(request), {
    title: '내일 메뉴',
    judgeType: 'BINARY',
    optionA: '국수',
    optionB: '덮밥',
    scope: 'ALL',
    body: '점심',
  });
  assert.ok(requestSchema.safeParse({ ...request, optionA: '🍊'.repeat(100) }).success);
  for (const patch of [{ title: '가' }, { optionB: '🍊'.repeat(101) }, { body: 'x'.repeat(3001) }])
    assert.equal(requestSchema.safeParse({ ...request, ...patch }).success, false);
});
test('양자택일 응답은 섞인 순서에서도 편별로 복원한다', () => {
  const result = readSuggestions(response(['B', 'A', 'A', 'B', 'B', 'A'], 0), 'BINARY');
  assert.deepEqual(result.reasons.A, ['이유 1', '이유 2', '이유 5']);
  assert.equal(result.remainingToday, 0);
});
test('정도형은 공통 이유 6개로 읽는다', () => {
  const { reasons } = readSuggestions(response(Array(6).fill('COMMON')), 'SCALE');
  assert.equal(reasons.COMMON.length, 6);
  assert.deepEqual([reasons.A, reasons.B], [[], []]);
});
test('불완전하거나 다른 방식의 응답은 기존 이유를 교체하지 못한다', () => {
  for (const input of [
    null,
    response([]),
    response(['A', 'B', 'A', 'B', 'B', 'B']),
    response(Array(6).fill('COMMON')),
    response(['A', 'A', 'A', 'B', 'B', 'B'], -1),
  ])
    assert.throws(() => readSuggestions(input, 'BINARY'));
});
