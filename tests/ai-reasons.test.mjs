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
    category: 'DAILY',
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
test('전체 응답은 섞인 순서에서도 편별로 복원한다', () => {
  const result = readSuggestions(response(['B', 'A', 'A', 'B', 'B', 'A'], 0));
  assert.deepEqual(result.reasons.A, ['이유 1', '이유 2', '이유 5']);
  assert.equal(result.remainingToday, 0);
});
test('제목을 비우면 AI가 만든 제목을 읽고, 제목이 이상해도 이유는 살린다', () => {
  assert.equal(requestSchema.parse({ ...request, title: undefined }).title, undefined);
  const sides = ['A', 'A', 'A', 'B', 'B', 'B'];
  const titled = (title) => {
    const value = response(sides);
    return readSuggestions({ data: { ...value.data, title } });
  };
  assert.equal(titled('어느 쪽이 나을까?').title, '어느 쪽이 나을까?');
  for (const title of [null, undefined, '가', 'x'.repeat(101)]) {
    assert.equal(titled(title).title, null);
    assert.equal(titled(title).reasons.A.length, 3);
  }
});
test('불완전하거나 편이 없는 응답은 기존 이유를 교체하지 못한다', () => {
  for (const input of [
    null,
    response([]),
    response(['A', 'B', 'A', 'B', 'B', 'B']),
    response(Array(6).fill('COMMON')),
    response(['A', 'A', 'A', 'B', 'B', 'B'], -1),
  ])
    assert.throws(() => readSuggestions(input));
});
