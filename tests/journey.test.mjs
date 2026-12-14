import test from 'node:test';
import assert from 'node:assert/strict';
import { blankDraft, restoreDraft, validateDraft } from '../src/api/poll/draft.ts';
import {
  leaning,
  opinionValid,
  practiceResult,
  ratio,
} from '../src/components/poll/journey/verdict.ts';

const sample = { ...blankDraft(), title: '저녁 메뉴', category: '일상', A: '짜장면', B: '짬뽕' };
test('초안은 기본 24시간이며 변경한 기한과 수정한 이유도 복원한다', () => {
  assert.equal(blankDraft().duration, '24시간');
  const draft = { ...sample, duration: '3일', reasons: { A: ['선호하는 메뉴'], B: [] } };
  assert.deepEqual(restoreDraft(JSON.stringify(draft)), draft);
});
test('깨진 저장값과 유효하지 않은 기한을 복원하지 않는다', () => {
  for (const raw of [null, 'null', '{', JSON.stringify({ ...sample, duration: '무기한' })])
    assert.equal(restoreDraft(raw), null);
});
test('빈 선택지·같은 선택지·한 글자 제목·알 수 없는 카테고리를 거부한다', () => {
  for (const patch of [{ A: ' ' }, { B: ' 짜장면 ' }, { title: ' 가 ' }, { category: '기타' }])
    assert.ok(validateDraft({ ...sample, ...patch }, ['일상']));
  assert.equal(validateDraft(sample, ['일상']), null);
});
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
test('예시 분포에 내 판결 한 건만 합산하고 원본을 변경하지 않는다', () => {
  const a = practiceResult(false, 10);
  assert.equal(a.total, 21);
  assert.equal(a.counts[10], 13);
  assert.equal(a.percent, 62);
  assert.equal(practiceResult(false, 0).counts[10], 12);
  const result = practiceResult(true, 7);
  assert.equal(result.total, 21);
  assert.equal(result.counts[7], 5);
  assert.equal(result.mean, result.counts.reduce((sum, n, i) => sum + i * n, 0) / 21);
});
