import assert from 'node:assert/strict';
import test from 'node:test';
import {
  blankReasons,
  durationPassed,
  editChanges,
  editErrors,
  hasPrivateInfo,
  reasonPayload,
  rejectedFields,
  stillRejected,
  textSize,
  titleAfterAi,
  titleForAi,
  toEditForm,
  withObject,
} from '../src/api/poll/edit.ts';
import {
  blankForm,
  createRequest,
  draftText,
  isBlank,
  requestFor,
  restoreComposer,
} from '../src/api/poll/create.ts';
import { categorySchema } from '../src/api/poll/schema.ts';
import { readSuggestion, reasonItemRequest } from '../src/api/ai/reasons.ts';

const poll = {
  title: '회의 끝나고 바로 퇴근',
  category: 'WORK',
  judgeType: 'SCALE',
  optionA: '바로 나간 사람',
  optionB: '남은 팀원',
  body: '6시에 끝났어요.',
  createdAt: '2026-12-18T00:00:00Z',
  expiresAt: '2026-12-19T00:00:00Z',
};
const form = toEditForm(poll);

test('등록·마감 시각으로 기한을 찾고 맞는 값이 없으면 비워 둔다', () => {
  assert.equal(form.duration, 'HOURS_24');
  assert.equal(toEditForm({ ...poll, expiresAt: '2026-12-18T05:00:00Z' }).duration, null);
});

test('기한은 처음 올린 때부터 세어 이미 지난 값은 고를 수 없다', () => {
  const now = Date.parse('2026-12-18T06:00:00Z');
  assert.equal(durationPassed(poll.createdAt, 6, now), true);
  assert.equal(durationPassed(poll.createdAt, 12, now), false);
});

test('카테고리와 기한만 바꾸면 이유를 새로 만들지 않는다', () => {
  assert.deepEqual(editChanges(form, { ...form, category: 'DAILY', duration: 'DAYS_3' }), {
    patch: { category: 'DAILY', duration: 'DAYS_3' },
    contentChanged: false,
    changed: true,
  });
});

test('바뀐 내용만 보내고 공백만 다른 문구는 그대로 본다', () => {
  assert.equal(editChanges(form, { ...form, body: ' 6시에  끝났어요.\n' }).changed, false);
  const { patch, contentChanged } = editChanges(form, { ...form, title: ' 새 제목 ' });
  assert.deepEqual(patch, { title: '새 제목' });
  assert.equal(contentChanged, true);
  assert.equal(editChanges(form, { ...form, judgeType: 'BINARY' }).contentChanged, true);
});

test('서버와 같은 길이 제한을 먼저 확인한다', () => {
  assert.deepEqual(editErrors(form), {});
  assert.ok(editErrors({ ...form, title: '가' }).title);
  assert.ok(editErrors({ ...form, optionB: ' ' }).options);
  assert.ok(editErrors({ ...form, optionB: form.optionA + ' ' }).options);
  assert.ok(editErrors({ ...form, body: 'x'.repeat(3001) }).body);
  assert.deepEqual(editErrors({ ...form, optionA: '🍊'.repeat(100) }), {});
});

test('지운 이유는 빼고 고친 이유만 edited로 보낸다', () => {
  assert.deepEqual(
    reasonPayload([
      { side: 'A', body: '그대로', ai: '그대로' },
      { side: 'A', body: ' 고침 ', ai: '원문' },
      { side: 'B', body: ' ', ai: '원문' },
    ]),
    [
      { side: 'A', body: '그대로', edited: false },
      { side: 'A', body: '고침', edited: true },
    ],
  );
  assert.deepEqual(
    blankReasons().map(({ side }) => side),
    ['A', 'A', 'A', 'B', 'B', 'B'],
  );
});

test('이유 하나만 다시 만들 때 같은 쪽 응답만 받는다', () => {
  const request = reasonItemRequest({ scope: 'ALL' }, 'A', [{ side: 'B', body: '이유' }]);
  assert.equal(request.scope, 'ITEM');
  const value = { data: { remainingToday: 1, reasonOptions: [{ side: 'A', body: '새 이유' }] } };
  assert.equal(readSuggestion(value, 'A'), '새 이유');
  assert.throws(() => readSuggestion(value, 'B'));
});

test('개인정보 형식을 알아본다', () => {
  assert.equal(hasPrivateInfo(['연락은 010-1234-5678']), true);
  assert.equal(hasPrivateInfo(['6시 정각에 끝났어요']), false);
});

test('서버가 알려 준 칸을 화면의 칸으로 바꾸고, 고치면 오류를 지운다', () => {
  const slots = ['첫째', ' ', '셋째'].map((body) => ({ side: 'COMMON', body, ai: null }));
  // 빈 이유는 보내지 않아서 서버의 1번이 화면의 세 번째 칸이다.
  const rejected = rejectedFields(
    ['title', 'reasonOptions[1].body', 'reasonOptions', 'unknown'],
    form,
    slots,
  );
  assert.deepEqual(stillRejected(rejected, form, slots), ['title', 2]);
  assert.deepEqual(stillRejected(rejected, { ...form, title: '새 제목' }, slots), [2]);
  slots[2] = { ...slots[2], body: '고친 이유' };
  assert.deepEqual(stillRejected(rejected, form, slots), ['title']);
});

test('새 사연은 고르지 않은 칸을 시안 문구로 알려 준다', () => {
  assert.equal(blankForm().duration, 'HOURS_24');
  assert.deepEqual(editErrors(blankForm()), {
    title: '제목을 적어 주세요',
    category: '카테고리를 골라 주세요',
    judgeType: '판결 방식을 골라 주세요',
    options: 'A·B를 모두 적어 주세요',
  });
});

test('등록 요청은 앞뒤 공백을 빼고 모든 칸을 보낸다', () => {
  const reasons = [{ side: 'COMMON', body: '이유', edited: false }];
  assert.deepEqual(createRequest({ ...form, title: ' 제목 ', body: ' ' }, reasons), {
    title: '제목',
    category: 'WORK',
    judgeType: 'SCALE',
    duration: 'HOURS_24',
    optionA: '바로 나간 사람',
    optionB: '남은 팀원',
    body: '',
    reasonOptions: reasons,
  });
  assert.throws(() => createRequest(blankForm(), []));
});

test('같은 내용은 같은 키로, 바뀐 내용은 새 키로 등록한다', () => {
  let n = 0;
  const uuid = () => 'key-' + ++n;
  const first = requestFor(null, { title: '가나' }, uuid);
  assert.equal(requestFor(first, { title: '가나' }, uuid), first);
  assert.equal(requestFor(first, { title: '다라' }, uuid).key, 'key-2');
});

test('초안은 이유와 등록 키까지 되살리고, 비었거나 깨진 값은 버린다', () => {
  const draft = {
    form: { ...blankForm(), title: '쓰던 제목' },
    slots: [{ side: 'A', body: '고친 이유', ai: '원문' }],
    generatedFor: 'x',
    aiTitle: 'AI 제목',
    request: { key: 'k', body: '{}' },
  };
  assert.deepEqual(restoreComposer(draftText(draft)), draft);
  assert.equal(isBlank(blankForm()), true);
  assert.equal(isBlank(draft.form), false);
  for (const raw of [null, '{', '{}', draftText({ ...draft, form: blankForm() })])
    assert.equal(restoreComposer(raw), null);
});

test('선택지 끝 글자에 맞는 조사를 붙인다', () => {
  assert.deepEqual(['바다', '산', 'MT'].map(withObject), ['바다를', '산을', 'MT을(를)']);
});

test('피드에서 읽는 모든 카테고리를 작성 초안에서도 되살린다', () => {
  for (const category of categorySchema.options) {
    const draft = {
      form: { ...blankForm(), title: '제목', category },
      slots: [],
      generatedFor: '',
      aiTitle: '',
      request: null,
    };
    assert.deepEqual(restoreComposer(draftText(draft)), draft, category);
  }
});

test('작성자가 쓴 제목은 지키고, 비었거나 AI가 쓴 그대로면 새로 받는다', () => {
  for (const title of ['', ' ', 'AI 제목', ' AI 제목 ']) {
    assert.equal(titleForAi(title, 'AI 제목'), undefined);
    assert.equal(titleAfterAi(title, 'AI 제목', '새 제목'), '새 제목');
  }
  assert.equal(titleForAi(' 내가 쓴 제목 ', 'AI 제목'), '내가 쓴 제목');
  assert.equal(titleAfterAi('내가 쓴 제목', 'AI 제목', '새 제목'), '내가 쓴 제목');
  // 서버가 받지 않는 길이면 보내지 않지만 쓰던 글은 지우지 않는다.
  for (const title of ['가', 'x'.repeat(101)]) {
    assert.equal(titleForAi(title, ''), undefined);
    assert.equal(titleAfterAi(title, '', '새 제목'), title);
  }
  assert.equal(titleAfterAi('AI 제목', 'AI 제목', null), 'AI 제목');
});

test('글자 수는 서버처럼 이모지도 하나로 센다', () => {
  assert.equal(textSize(' 🍊🍊 가 '), 4);
});

test('AI 제목이 생기기 전에 저장한 초안도 되살린다', () => {
  const old = { form: { ...blankForm(), title: '쓰던 제목' }, slots: [], generatedFor: '' };
  assert.equal(restoreComposer(JSON.stringify({ ...old, request: null })).aiTitle, '');
});
