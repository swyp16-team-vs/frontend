import assert from 'node:assert/strict';
import test from 'node:test';
import {
  otherOpinionsSchema,
  voteRequestSchema,
  voteResultSchema,
} from '../src/api/vote/schema.ts';
import {
  deadlineLabel,
  fromVoteResult,
  isOtherReason,
  reasonChoices,
  timeAgo,
  toVoteRequest,
} from '../src/components/poll/court/model.ts';
import { voteErrorText } from '../src/components/poll/court/vote-error.ts';

const now = Date.parse('2026-12-17T09:00:00Z');

// BE의 VoteResultResponse와 같은 형태다.
const scaleResult = {
  poll: {
    slug: 'k3JfQ9xYp2LmVb7TnA4sWe',
    title: '조별과제, 마지막 수정은 발표자가 맡아야할까',
    category: '학교',
    judgeType: 'SCALE',
    status: 'OPEN',
    closesAt: '2026-12-12T18:00:00+09:00',
    options: { A: '각자 고쳐야한다', B: '발표자가 맡아야한다' },
  },
  totalVotes: 100,
  humanResult: {
    result: { A: 7, B: 3 },
    sideCounts: { A: 81, B: 10, NEUTRAL: 9 },
    sidePercentages: { A: 89.0, B: 11.0, NEUTRAL: 9.0 },
    distribution: [1, 1, 1, 2, 5, 9, 25, 26, 16, 10, 4],
  },
  myVote: {
    side: 'A',
    selectedReasons: [{ publicId: 'Rq5TnW8cLd2KxYb7MpHjAe', body: '역할을 미리 나눴어요' }],
  },
  reasonVoterCount: 214,
  reasonResults: [
    {
      publicId: 'Rq5TnW8cLd2KxYb7MpHjAe',
      side: 'COMMON',
      body: '역할을 미리 나눴어요',
      selectedCount: 55,
      percentage: 21,
    },
  ],
  otherOpinionCount: 10,
  otherOpinions: [
    {
      publicId: 'Op5TnW8cLd2KxYb7MpHjAe',
      side: 'NEUTRAL',
      nickname: '꼼꼼한 수달',
      body: '각자 맡은 부분은 끝까지 책임지는 게 맞아요.',
      createdAt: '2026-12-17T07:00:00Z',
    },
  ],
  aiResult: { score: 4, body: '역할 경계를 지키는 게 공정해요.' },
};

const binaryResult = {
  ...scaleResult,
  poll: { ...scaleResult.poll, judgeType: 'BINARY', status: 'CLOSED' },
  humanResult: { result: { A: 7, B: 3 }, sideCounts: { A: 214, B: 92 } },
  myVote: null,
  reasonResults: [
    { publicId: 'a1', side: 'A', body: '역할을 미리 나눴어요', percentage: 40.0 },
    { publicId: 'b1', side: 'B', body: '마지막 확인은 발표자 몫이에요', percentage: null },
  ],
  aiResult: null,
};

test('정도형·양자택일 결과를 읽는다', () => {
  const scale = voteResultSchema.parse({ data: scaleResult }).data;
  assert.equal(scale.otherOpinions[0].publicId, 'Op5TnW8cLd2KxYb7MpHjAe');
  assert.equal(scale.humanResult.distribution.length, 11);
  const binary = voteResultSchema.parse({ data: binaryResult }).data;
  assert.equal(binary.humanResult.distribution, undefined);
  assert.equal(binary.myVote, null);
});

test('투표가 없으면 사람 판결 집계가 null이고, 분포는 11칸이어야 한다', () => {
  const empty = { ...scaleResult, totalVotes: 0, humanResult: null, myVote: null };
  assert.equal(voteResultSchema.parse({ data: empty }).data.humanResult, null);
  const short = { ...scaleResult.humanResult, distribution: [1, 2, 3] };
  assert.equal(
    voteResultSchema.safeParse({ data: { ...scaleResult, humanResult: short } }).success,
    false,
  );
});

test('투표 요청은 side와 score 중 하나만, 이유 ID는 겹치지 않게 보낸다', () => {
  const base = { inputMethod: 'BUTTON', fullRead: false };
  assert.equal(voteRequestSchema.safeParse({ ...base, side: 'A' }).success, true);
  assert.equal(voteRequestSchema.safeParse({ ...base, score: 7 }).success, true);
  assert.equal(voteRequestSchema.safeParse({ ...base, side: 'A', score: 7 }).success, false);
  assert.equal(voteRequestSchema.safeParse(base).success, false);
  assert.equal(voteRequestSchema.safeParse({ ...base, score: 11 }).success, false);
  assert.equal(
    voteRequestSchema.safeParse({ ...base, side: 'B', reasonPublicIds: ['x', 'x'] }).success,
    false,
  );
});

test('기타 의견 목록은 전체 개수와 다음 커서를 읽는다', () => {
  const data = { totalCount: 21, otherOpinions: scaleResult.otherOpinions };
  const parsed = otherOpinionsSchema.parse({ data, meta: { nextCursor: 'op20' } });
  assert.equal(parsed.totalCount, 21);
  assert.equal(parsed.items[0].nickname, '꼼꼼한 수달');
  assert.equal(parsed.nextCursor, 'op20');
  // 목록이 빠진 응답을 빈 목록으로 보여 주지 않는다.
  const broken = { data: { totalCount: 21 }, meta: { nextCursor: null } };
  assert.equal(otherOpinionsSchema.safeParse(broken).success, false);
});

test('서버가 붙인 기타 선택지만 알아보고 결과에서는 「기타」로 줄인다', () => {
  assert.equal(isOtherReason('기타: 자유로운 의견'), true);
  assert.equal(isOtherReason('기타 치는 게 취미예요'), false);
  const other = { publicId: 'o1', body: '기타: 자유로운 의견' };
  const data = voteResultSchema.parse({
    data: {
      ...scaleResult,
      myVote: { side: 'A', selectedReasons: [other] },
      reasonResults: [{ ...other, side: 'COMMON', selectedCount: 1, percentage: 100 }],
    },
  }).data;
  const view = fromVoteResult(data, now);
  assert.deepEqual(view.mine.reasons, [{ side: 'COMMON', body: '기타' }]);
  assert.equal(view.reasons[0].body, '기타');
});

test('쿠키가 막혔거나 서버가 잠시 멈추면 무엇을 할지 알려 준다', () => {
  assert.match(voteErrorText('VOTE_VOTER_KEY_REQUIRED'), /쿠키/);
  assert.match(voteErrorText('VOTE_SUBMISSION_UNAVAILABLE'), /잠시 후/);
  assert.match(voteErrorText(undefined), /연결이 끊겼어요/);
});

test('남은 시간 칩은 분·시간·D-day로 줄이고 6시간 미만은 임박이다', () => {
  const at = (ms) => new Date(now + ms).toISOString();
  const hour = 3_600_000;
  assert.deepEqual(deadlineLabel(at(41 * 60_000), now), { text: '41분', soon: true });
  assert.deepEqual(deadlineLabel(at(5 * hour), now), { text: '5시간', soon: true });
  assert.deepEqual(deadlineLabel(at(6 * hour), now), { text: '6시간', soon: false });
  assert.deepEqual(deadlineLabel(at(4.5 * 24 * hour), now), { text: 'D-5', soon: false });
  assert.deepEqual(deadlineLabel(at(-hour), now), { text: '마감', soon: false });
  assert.deepEqual(deadlineLabel(at(hour), now, true), { text: '마감', soon: false });
});

test('결과 응답을 결과 시트 형태로 바꾸고 5:5 의견은 편 없이 둔다', () => {
  const data = voteResultSchema.parse({ data: scaleResult }).data;
  const view = fromVoteResult(data, now, { score: 8, opinion: '직접 쓴 의견이에요.' });
  assert.equal(view.head, 7);
  assert.deepEqual([view.a, view.b, view.tie], [81, 10, 9]);
  assert.equal(view.aPct, 89);
  assert.deepEqual(view.mine, {
    side: 'A',
    score: 8,
    reasons: [{ side: 'COMMON', body: '역할을 미리 나눴어요' }],
    opinion: '직접 쓴 의견이에요.',
  });
  assert.equal(view.opinions[0].side, null);
  assert.equal(view.opinions[0].time, '2시간 전');
  assert.deepEqual(view.ai, { score: 4, body: '역할 경계를 지키는 게 공정해요.' });
  // 다시 열면 정도형 점수를 모른다.
  assert.equal(fromVoteResult(data, now).mine.score, null);
});

test('양자택일 결과는 분포 없이 편 점수로 읽고, 내 판결이 없으면 mine이 null이다', () => {
  const data = voteResultSchema.parse({ data: binaryResult }).data;
  const view = fromVoteResult(data, now);
  assert.equal(view.counts, null);
  assert.equal(view.mine, null);
  assert.equal(view.ai, null);
  assert.equal(view.reasons[1].pct, null);
  const voted = fromVoteResult({ ...data, myVote: { side: 'B', selectedReasons: [] } }, now);
  assert.equal(voted.mine.score, 0);
});

test('고른 이유는 publicId로, 기타 의견을 적으면 서버의 기타 선택지도 함께 보낸다', () => {
  const story = {
    title: '',
    category: '학교',
    mode: 'SCALE',
    A: 'A',
    B: 'B',
    body: '',
    left: { text: 'D-1', soon: false },
    reasons: { A: [], B: [], COMMON: ['첫째', '둘째'] },
    reasonIds: { A: [], B: [], COMMON: ['c1', 'c2'] },
    otherIds: { COMMON: 'c-other' },
  };
  const submission = {
    score: 7,
    method: 'slider',
    reasons: [{ side: 'COMMON', body: '둘째', id: 'c2' }],
    side: 'A',
    opinion: '',
    fullRead: true,
  };
  assert.deepEqual(toVoteRequest(story, submission), {
    inputMethod: 'SLIDER',
    score: 7,
    reasonPublicIds: ['c2'],
    fullRead: true,
  });
  const withOpinion = toVoteRequest(
    story,
    { ...submission, opinion: '열 글자가 넘는 의견이에요' },
    'sh_1',
  );
  assert.deepEqual(withOpinion.reasonPublicIds, ['c2', 'c-other']);
  assert.equal(withOpinion.ref, 'sh_1');
  const binary = toVoteRequest(
    { ...story, mode: 'BINARY', otherIds: { A: 'a-other', B: 'b-other' } },
    {
      ...submission,
      score: 0,
      method: 'swipe',
      side: 'B',
      reasons: [{ side: 'B', body: '이유', id: 'b1' }],
    },
  );
  assert.deepEqual(binary, {
    inputMethod: 'SWIPE',
    side: 'B',
    reasonPublicIds: ['b1'],
    fullRead: true,
  });
  assert.equal(voteRequestSchema.safeParse(binary).success, true);
});

test('작성 시각은 방금 전·분·시간·일 전으로 보여 준다', () => {
  const ago = (ms) => timeAgo(new Date(now - ms).toISOString(), now);
  assert.deepEqual(
    [ago(10_000), ago(5 * 60_000), ago(3 * 3_600_000), ago(50 * 3_600_000)],
    ['방금 전', '5분 전', '3시간 전', '2일 전'],
  );
});

test('정도형 전원 중립이면 A와 B를 모두 0%로 표시한다', () => {
  const view = fromVoteResult(
    {
      ...scaleResult,
      humanResult: { ...scaleResult.humanResult, sideCounts: { A: 0, B: 0, NEUTRAL: 100 } },
    },
    now,
  );
  assert.deepEqual([view.aPct, view.bPct, view.tie], [0, 0, 100]);
});

const sided = {
  mode: 'SCALE',
  reasons: { A: ['가', ' '], B: ['나'] },
  reasonIds: { A: ['a1', 'a2'], B: ['b1'] },
  otherIds: { COMMON: 'c-other' },
};

test('정도형은 고른 편부터 양쪽 이유를 모두 보여 주고, 양자택일은 고른 편만 보여 준다', () => {
  const ids = (story, side) => reasonChoices(story, side).map(({ id }) => id);
  assert.deepEqual(ids(sided, 'A'), ['a1', 'b1']);
  assert.deepEqual(ids(sided, 'B'), ['b1', 'a1']);
  assert.deepEqual(ids(sided, null), ['a1', 'b1']);
  assert.deepEqual(ids({ ...sided, mode: 'BINARY' }, 'B'), ['b1']);
  assert.deepEqual(ids({ ...sided, mode: 'BINARY' }, null), []);
  // A/B 구분 전에 올린 정도형 사연.
  const old = { ...sided, reasons: { A: [], B: [], COMMON: ['다'] }, reasonIds: undefined };
  assert.deepEqual(reasonChoices(old, 'B'), [{ side: 'COMMON', body: '다', id: undefined }]);
});

test('정도형은 양쪽 이유와 기타를 함께 보낸다', () => {
  for (const [score, side] of [
    [8, 'A'],
    [5, null],
    [2, 'B'],
  ])
    assert.deepEqual(
      toVoteRequest(sided, {
        score,
        side,
        method: 'slider',
        reasons: reasonChoices(sided, 'A'),
        opinion: '열 글자가 넘는 의견이에요',
        fullRead: false,
      }).reasonPublicIds,
      ['a1', 'b1', 'c-other'],
    );
});

test('내가 고른 이유는 내 판결이 아니라 이유의 편을 따른다', () => {
  const reason = { publicId: 'b1', body: '반대편 이유' };
  const data = voteResultSchema.parse({
    data: {
      ...scaleResult,
      myVote: { side: 'A', selectedReasons: [reason] },
      reasonResults: [{ ...reason, side: 'B', selectedCount: 1, percentage: 100 }],
    },
  }).data;
  assert.deepEqual(fromVoteResult(data, now).mine.reasons, [{ side: 'B', body: '반대편 이유' }]);
});
