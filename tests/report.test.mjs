import assert from 'node:assert/strict';
import test from 'node:test';
import { reportBody } from '../src/api/report/reasons.ts';

test('기타 의견은 사연 slug 대신 의견 publicId와 전용 사유로 신고한다', () => {
  for (const reason of ['ABUSIVE_LANGUAGE', 'PRIVACY_EXPOSURE', 'SPAM', 'OFF_TOPIC']) {
    assert.deepEqual(reportBody('OPINION', 'op1', reason), {
      targetType: 'OPINION',
      targetId: 'op1',
      reason,
    });
  }
  assert.throws(() => reportBody('POLL', 'slug', 'SPAM'));
  assert.throws(() => reportBody('OPINION', 'op1', 'PROHIBITED_TOPIC'));
  assert.throws(() => reportBody('OPINION', '', 'SPAM'));
});
