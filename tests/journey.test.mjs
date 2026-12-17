import { durationLabel } from '../src/components/poll/journey/verdict.ts';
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

import { parseFragment, storyFragment } from '../src/api/poll/draft.ts';
import { examples } from '../src/components/poll/journey/examples.ts';
import { readDrag, moods, strength, verdictLabel } from '../src/components/poll/journey/verdict.ts';
import { categories } from '../src/api/poll/schema.ts';
const topics = Object.values(categories);
test('여섯 주제의 예시 사연에 고유 링크와 유효한 선택지가 있다', () => {
  assert.equal(new Set(examples.map((s) => s.id)).size, 24);
  assert.equal(examples.length, 24);
  for (const topic of topics) assert.ok(examples.some((s) => s.category === topic));
  for (const example of examples) assert.equal(validateDraft(example, topics), null);
});
test('한글과 이모지를 공유하고 판결·의견 등 추가 필드는 제외한다', () => {
  const draft = { ...sample, body: '같이 먹을래요? 🍜 # & ?' };
  const hash = storyFragment({ ...draft, reasonsReviewed: true, opinion: '비공개' });
  assert.match(hash, /^#v1\.[\w-]+$/);
  assert.deepEqual(parseFragment(hash, topics), draft);
});
test('불완전한 링크, 잘못된 선택지와 과도한 길이를 거절한다', () => {
  for (const hash of [
    '',
    '#v1.!!',
    '#v1.YQ',
    '#v1.' + 'A'.repeat(8001),
    storyFragment({ ...sample, B: sample.A }),
  ])
    assert.equal(parseFragment(hash, topics), null);
  assert.equal(storyFragment({ ...sample, body: '한'.repeat(3000) }), null);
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

import {
  entries,
  deadline,
  editable,
  needsReasons,
  clearPollSession,
  publishedKey,
  ballotPrefix,
  reportPrefix,
  draftKey,
} from '../src/api/poll/draft.ts';
test('기존 한 건을 유지하고 손상된 관리 목록을 빈 목록으로 덮지 않는다', () => {
  assert.deepEqual(entries(null), []);
  assert.equal(entries(JSON.stringify(sample))[0].story.title, sample.title);
  assert.throws(() => entries('{'));
  assert.throws(() => entries('[{}]'));
});
test('첫 투표와 마감 시각부터 수정할 수 없다', () => {
  const entry = { id: 'a', story: sample, created: 100, votes: 0 };
  const end = 100 + 86400000;
  assert.equal(deadline(entry), end);
  assert.equal(editable(entry, end - 1), true);
  assert.equal(editable(entry, end), false);
  assert.equal(editable({ ...entry, votes: 1 }, 101), false);
});
test('기한과 카테고리만 바꾸면 이유를 유지하고 내용 변경 시 다시 검토한다', () => {
  assert.equal(needsReasons(sample, { ...sample, duration: '3일', category: '우정' }), false);
  for (const key of ['A', 'B', 'title', 'mode', 'body'])
    assert.ok(needsReasons(sample, { ...sample, [key]: '변경' }));
});
test('로그아웃은 사연·초안·판결·가림만 정리한다', () => {
  const storage = {
    other: 'keep',
    [publishedKey]: '1',
    [draftKey]: '2',
    [ballotPrefix + 'a']: '3',
    [reportPrefix + 'story:b']: '4',
    removeItem(k) {
      delete this[k];
    },
  };
  clearPollSession(storage);
  assert.deepEqual(Object.keys(storage), ['other', 'removeItem']);
});

import { loadStories, legacyPublishedKey } from '../src/api/poll/draft.ts';
test('구버전과 같은 내용의 새 사연도 별개로 표시하고 조회 시 쓰지 않는다', () => {
  const data = new Map([
    [legacyPublishedKey, JSON.stringify(sample)],
    [publishedKey, JSON.stringify([{ id: 'a', story: sample, created: 1, votes: 0 }])],
  ]);
  const store = {
    getItem: (k) => data.get(k) ?? null,
    setItem() {
      throw Error('quota');
    },
  };
  assert.deepEqual(
    loadStories(store).items.map((item) => item.id),
    ['a', 'v1'],
  );
  data.set(legacyPublishedKey, '{');
  assert.equal(loadStories(store).legacyError, true);
  assert.deepEqual(
    loadStories(store).items.map((item) => item.id),
    ['a'],
  );
  assert.equal(data.get(legacyPublishedKey), '{');
});

test('피드와 판결 카드의 기한 칩은 하루부터 D-day로 표시한다', () => {
  assert.deepEqual(['3시간', '6시간', '12시간', '24시간', '3일', '일주일'].map(durationLabel), [
    '3시간',
    '6시간',
    '12시간',
    'D-1',
    'D-3',
    'D-7',
  ]);
});
