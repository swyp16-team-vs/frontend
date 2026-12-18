import test from 'node:test';
import assert from 'node:assert/strict';
import { clearDraft, composerKey } from '../src/api/poll/draft.ts';
import {
  leaning,
  moods,
  opinionValid,
  ratio,
  readDrag,
  strength,
  verdictLabel,
} from '../src/components/poll/court/verdict.ts';

test('A가 왼쪽이고 중립일 때는 특정 편의 이유를 표시하지 않는다', () => {
  assert.equal(ratio(7), '7:3');
  assert.equal(leaning(7), 'A');
  assert.equal(leaning(5), null);
  assert.equal(leaning(0), 'B');
});
test('기타 의견은 양끝 공백을 제외하고 10자부터 제출한다', () => {
  assert.equal(opinionValid(' 123456789 '), false);
  assert.equal(opinionValid('123456789가'), true);
});
test('양자택일은 가로로 밀어 A·B를 고르고 짧은 이동과 세로 기울기는 무시한다', () => {
  assert.deepEqual(readDrag(-80, 4, true), { kind: 'score', score: 10, ready: true });
  assert.deepEqual(readDrag(80, 4, true), { kind: 'score', score: 0, ready: true });
  assert.deepEqual(readDrag(40, 0, true), { kind: 'score', score: 0, ready: false });
  assert.equal(readDrag(10, 0, true), null);
  assert.equal(readDrag(60, -100, true), null);
});
test('정도형은 방향으로 비율을 고르고 아래로 끝까지 내리면 패스한다', () => {
  assert.equal(readDrag(0, -80, false).score, 5);
  assert.equal(readDrag(-80, 0, false).score, 7);
  assert.equal(readDrag(80, 0, false).score, 3);
  assert.equal(readDrag(-50, 50, false).score, 9);
  assert.equal(readDrag(50, 50, false).score, 1);
  assert.deepEqual(readDrag(0, 80, false), { kind: 'pass', ready: false });
  assert.deepEqual(readDrag(0, 120, true), { kind: 'pass', ready: true });
  assert.equal(readDrag(-40, 0, false).ready, false);
});
test('기운 쪽은 웃고 8:2부터 크게 웃으며 강도 칸과 라벨이 비율을 따른다', () => {
  assert.deepEqual(moods(null), { A: 'basic', B: 'basic' });
  assert.deepEqual(moods(5), { A: 'smile', B: 'smile' });
  assert.deepEqual(moods(6), { A: 'smile', B: 'sulk' });
  assert.deepEqual(moods(8), { A: 'laugh', B: 'frown' });
  assert.deepEqual(moods(1), { A: 'frown', B: 'laugh' });
  assert.equal(strength(10), 5);
  assert.equal(strength(4), 1);
  assert.equal(verdictLabel(10, false), '10:0 A편으로 판결');
  assert.equal(verdictLabel(5, false), '5:5 팽팽하게 판결');
  assert.equal(verdictLabel(3, false), '3:7 B편으로 판결');
  assert.equal(verdictLabel(0, true), 'B편 선택');
});
test('로그아웃은 사연 초안만 지운다', () => {
  const data = new Map([
    [composerKey, '1'],
    ['poll:reported', '2'],
  ]);
  clearDraft({ removeItem: (key) => data.delete(key) });
  assert.deepEqual([...data.keys()], ['poll:reported']);
});
