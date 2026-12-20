import assert from 'node:assert/strict';
import test from 'node:test';
import { parsePointText, pointText } from '../src/lib/points.ts';

test('포인트 문구만 포인트와 이유로 나눈다', () => {
  assert.equal(pointText(9, '판결'), '+9 포인트 (판결)');
  assert.deepEqual(parsePointText(pointText(1200, '사연 등록')), {
    amount: '+1,200 포인트',
    reason: '사연 등록',
  });
  assert.equal(parsePointText('링크를 복사했어요'), null);
});
