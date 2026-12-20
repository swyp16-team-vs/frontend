import assert from 'node:assert/strict';
import test from 'node:test';
import { parsePointText, pointText, updatedPointBalance } from '../src/lib/points.ts';

test('포인트 문구만 포인트와 이유로 나눈다', () => {
  assert.equal(pointText(9, '판결'), '+9 포인트 (판결)');
  assert.deepEqual(parsePointText(pointText(1200, '사연 등록')), {
    amount: '+1,200 포인트',
    reason: '사연 등록',
  });
  assert.equal(parsePointText('링크를 복사했어요'), null);
});

test('다른 적립과 섞인 잔액 증가를 판결 보상으로 표시하지 않는다', () => {
  const message = updatedPointBalance(1190, 1202);
  assert.equal(message, '현재 1,202 포인트');
  assert.deepEqual(parsePointText(message), { amount: message, reason: null });
  assert.equal(updatedPointBalance(12, 12), null);
  assert.equal(updatedPointBalance(12, 10), null);
});
