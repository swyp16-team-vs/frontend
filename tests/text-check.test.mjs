import test from 'node:test';
import assert from 'node:assert/strict';
import { profaneFields, textCheckRequest } from '../src/api/moderation/text-check.ts';

const form = {
  title: ' 점심 메뉴 ',
  category: 'DAILY',
  judgeType: 'BINARY',
  duration: 'HOURS_24',
  optionA: '국수',
  optionB: '덮밥',
  body: '  ',
};

test('적은 칸만 앞뒤 공백을 빼고 검사한다', () => {
  assert.deepEqual(textCheckRequest(form), {
    texts: [
      { field: 'title', text: '점심 메뉴' },
      { field: 'optionA', text: '국수' },
      { field: 'optionB', text: '덮밥' },
    ],
  });
});

test('욕설이 든 칸만 고르고 개인정보 경고는 막지 않는다', () => {
  const result = (field, profanityDetected, privacyWarning) => ({
    field,
    profanityDetected,
    privacyWarning,
  });
  const reply = (results) => ({ data: { passed: false, privacyWarning: true, results } });
  assert.deepEqual(
    profaneFields(reply([result('title', true, false), result('body', false, true)])),
    ['title'],
  );
  assert.deepEqual(profaneFields(reply([result('title', false, false)])), []);
  assert.throws(() => profaneFields({ data: {} }));
});
