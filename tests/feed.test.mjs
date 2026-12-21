import test from 'node:test';
import { ratio } from '../src/components/poll/court/verdict.ts';
import assert from 'node:assert/strict';
import {
  cardState,
  feedHref,
  feedParams,
  nextFeedCursor,
  shareOfA,
  visiblePolls,
} from '../src/api/poll/feed.ts';

const now = Date.parse('2026-12-18T12:00:00Z');
const poll = (slug, viewerState = 'VOTABLE', extra = {}) => ({
  slug,
  viewerState,
  closed: viewerState === 'CLOSED',
  expiresAt: '2026-12-19T12:00:00Z',
  voteCount: 0,
  result: null,
  ...extra,
});
const slugs = (list) => list.map(({ slug }) => slug);

test('주제와 판결 가능 필터가 주소에 함께 남는다', () => {
  assert.equal(feedHref({}), '/');
  assert.equal(feedHref({ category: 'LOVE' }), '/?category=LOVE');
  assert.equal(feedHref({ category: 'LOVE', open: true }), '/?category=LOVE&open=1');
});
test('다음 쪽이 있을 때만 이어 읽고, 같은 커서를 되풀이하지 않는다', () => {
  assert.equal(nextFeedCursor({ hasNext: true, nextCursor: 'b' }), 'b');
  assert.equal(nextFeedCursor({ hasNext: true, nextCursor: 'b' }, 'a'), 'b');
  assert.equal(nextFeedCursor({ hasNext: false, nextCursor: null }, 'b'), undefined);
  assert.equal(nextFeedCursor({ hasNext: true, nextCursor: null }), undefined);
  assert.equal(nextFeedCursor({ hasNext: true, nextCursor: 'b' }, 'b'), undefined);
});
test('필터를 켰을 때만 마감 전 사연을 요청한다', () => {
  assert.equal(feedParams({}), 'size=10');
  assert.equal(
    feedParams({ category: 'WORK', open: true, cursor: 'x' }),
    'size=10&category=WORK&openOnly=true&cursor=x',
  );
});
test('저장해 둔 목록이라도 기한이 지났으면 마감으로 본다', () => {
  assert.equal(cardState(poll('a'), now), 'VOTABLE');
  assert.equal(cardState(poll('a', 'VOTED'), now), 'VOTED');
  assert.equal(cardState(poll('a', 'AUTHOR'), now), 'AUTHOR');
  assert.equal(cardState(poll('a', 'CLOSED'), now), 'CLOSED');
  assert.equal(
    cardState(poll('a', 'VOTABLE', { expiresAt: '2026-12-18T12:00:00Z' }), now),
    'CLOSED',
  );
});
test('필터를 켜면 판결한 사연·내 사연·마감을 빼고, 신고한 사연은 늘 뺀다', () => {
  const list = [
    poll('open'),
    poll('voted', 'VOTED'),
    poll('mine', 'AUTHOR'),
    poll('closed', 'CLOSED'),
    poll('reported'),
  ];
  const at = { now, reported: ['reported'] };
  assert.deepEqual(slugs(visiblePolls(list, { ...at, open: false })), [
    'open',
    'voted',
    'mine',
    'closed',
  ]);
  assert.deepEqual(slugs(visiblePolls(list, { ...at, open: true })), ['open']);
  assert.deepEqual(visiblePolls([list[1]], { ...at, open: true }), []);
});
test('결과가 공개되지 않았거나 표가 없으면 비율을 만들지 않는다', () => {
  const share = (voteCount, result) => shareOfA({ voteCount, result });
  assert.equal(share(5, null), null);
  assert.equal(share(0, { aCount: 0, bCount: 0 }), null);
  assert.equal(share(3, { aCount: 2, bCount: 1 }), 7);
  assert.equal(share(3, { aCount: 0, bCount: 3 }), 0);
  // 정도형에서 모두 5점을 주면 편별 표가 없다.
  assert.equal(share(2, { aCount: 0, bCount: 0 }), 5);
});

test('판결 수와 무관하게 목록과 상세가 같은 10점 비율을 표시한다', () => {
  for (const aCount of [0, 4, 5, 10]) {
    const bCount = 10 - aCount;
    const score = shareOfA({ voteCount: 4, result: { aCount, bCount } });
    assert.equal(ratio(score), `${aCount}:${bCount}`);
  }
});
