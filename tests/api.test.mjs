import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { KakaoSignupRequestSchema } from '../src/api/auth/schema.ts';
import {
  ConfirmNicknameRequestSchema,
  MemberProfileSchema,
  ChangeProfileImageRequestSchema,
} from '../src/api/member/schema.ts';
import {
  categories,
  pollListSchema,
  pollDetailSchema,
  pollPreviewSchema,
  nextPollSchema,
  todayVoteCountSchema,
  myPollListSchema,
  createPollResponseSchema,
} from '../src/api/poll/schema.ts';

const meta = { totalCount: 0, nextCursor: null, hasNext: false };
const story = {
  slug: 'example',
  title: '약속 시간',
  category: 'FRIEND',
  expiresAt: '2026-12-14T10:00:00+09:00',
  closed: false,
};

test('빈 피드와 첫 페이지의 카테고리 집계를 읽는다', () => {
  const first = { ...meta, categoryCounts: { FRIEND: 0, DAILY: 2, HOBBY: 0 } };
  assert.deepEqual(pollListSchema.parse({ data: [], meta: first }), { data: [], meta: first });
  // 다음 페이지에서는 집계가 null이다.
  const next = { ...meta, categoryCounts: null };
  assert.equal(pollListSchema.parse({ data: [], meta: next }).meta.categoryCounts, null);
});

const card = { ...story, voteCount: 12, viewerState: 'VOTABLE', result: null };

test('판결·결과 화면에서 쓰는 카테고리 아이콘 파일이 모두 있다', () => {
  for (const name of Object.values(categories))
    assert.ok(existsSync(new URL(`../public/court/cat-${name}.svg`, import.meta.url)), name);
});

test('서버가 주는 모든 카테고리의 사연을 읽는다', () => {
  const data = ['FRIEND', 'LOVE', 'FAMILY', 'SCHOOL', 'WORK', 'DAILY', 'HOBBY', 'HUMOR', 'ETC'].map(
    (category) => ({ ...card, judgeType: 'BINARY', category }),
  );
  assert.deepEqual(pollListSchema.parse({ data, meta }).data, data);
});

test('두 판결 유형과 다음 페이지 커서를 읽는다', () => {
  const page = {
    data: ['BINARY', 'SCALE'].map((judgeType) => ({ ...card, judgeType })),
    meta: { totalCount: 3, nextCursor: 'a+b=', hasNext: true },
  };
  assert.deepEqual(pollListSchema.parse(page), page);
});

test('알 수 없는 카테고리와 음수 건수는 정상 목록으로 취급하지 않는다', () => {
  assert.equal(
    pollListSchema.safeParse({ data: [{ ...card, category: 'NEW', judgeType: 'SCALE' }], meta })
      .success,
    false,
  );
  assert.equal(
    pollListSchema.safeParse({ data: [], meta: { ...meta, totalCount: -1 } }).success,
    false,
  );
});

test('미리보기와 달리 상세에는 판결 유형과 조회자 상태가 필요하다', () => {
  const data = { ...story, optionA: '찬성', optionB: '반대', body: '내용' };
  assert.deepEqual(pollPreviewSchema.parse({ data }).data, data);
  const detail = {
    ...data,
    judgeType: 'SCALE',
    createdAt: '2026-12-13T10:00:00Z',
    voteCount: 0,
    viewerState: 'VOTABLE',
    reasonOptions: [{ publicId: 'Rq5TnW8cLd2KxYb7MpHjAe', side: 'COMMON', body: '기타' }],
  };
  assert.deepEqual(pollDetailSchema.parse({ data: detail }).data, detail);
  for (const key of ['judgeType', 'viewerState', 'reasonOptions']) {
    const rest = { ...detail };
    delete rest[key];
    assert.equal(pollDetailSchema.safeParse({ data: rest }).success, false, key);
  }
  assert.equal(
    pollDetailSchema.safeParse({ data: { ...detail, viewerState: 'PASSED' } }).success,
    false,
  );
});

test('목록 카드의 결과는 투표 전 null이고 음수 표는 거부한다', () => {
  const voted = {
    ...card,
    judgeType: 'BINARY',
    viewerState: 'VOTED',
    result: { aCount: 3, bCount: 1 },
  };
  assert.deepEqual(pollListSchema.parse({ data: [voted], meta }).data[0].result, {
    aCount: 3,
    bCount: 1,
  });
  assert.equal(
    pollListSchema.safeParse({
      data: [{ ...voted, result: { aCount: -1, bCount: 0 } }],
      meta,
    }).success,
    false,
  );
});

test('다음 사연 없음과 잘못된 링크를 구분한다', () => {
  assert.equal(nextPollSchema.parse({ data: null }).data, null);
  assert.equal(nextPollSchema.safeParse({ data: { slug: '' } }).success, false);
});

test('가입 약관 항목의 동의는 true여야 한다', () => {
  const signup = (agreed) => ({ agreements: [{ type: 'TERMS', version: 'v1', agreed }] });
  assert.equal(KakaoSignupRequestSchema.safeParse(signup(true)).success, true);
  assert.equal(KakaoSignupRequestSchema.safeParse(signup(false)).success, false);
});

test('닉네임 확정에는 후보로 받은 닉네임을 보낸다', () => {
  assert.equal(ConfirmNicknameRequestSchema.safeParse({ nickname: '차분한 수달' }).success, true);
  assert.equal(ConfirmNicknameRequestSchema.safeParse({ nickname: ' ' }).success, false);
});

test('최고 레벨은 다음 레벨이 없고 7을 초과할 수 없다', () => {
  const data = {
    nickname: '예시',
    imgProfile: 9,
    level: 7,
    levelName: '예시',
    totalPoints: 100,
    nextLevelName: null,
    pointsToNextLevel: null,
  };
  assert.deepEqual(MemberProfileSchema.parse({ data }).data, data);
  assert.equal(MemberProfileSchema.safeParse({ data: { ...data, level: 8 } }).success, false);
});

test('회원 API는 숫자 프로필과 최고 레벨의 생략된 다음 등급을 허용한다', () => {
  const data = {
    nickname: '예시',
    imgProfile: 3,
    level: 4,
    levelName: '노련한 배심원',
    totalPoints: 837,
    nextLevelName: '명판관',
    pointsToNextLevel: 463,
  };
  assert.deepEqual(MemberProfileSchema.parse({ data }).data, data);
  for (const imgProfile of [0, 10, '3', 1.5]) {
    assert.equal(MemberProfileSchema.safeParse({ data: { ...data, imgProfile } }).success, false);
  }
  const max = {
    nickname: '예시',
    imgProfile: 1,
    level: 7,
    levelName: '최고 등급',
    totalPoints: 3000,
  };
  assert.equal(MemberProfileSchema.parse({ data: max }).data.nextLevelName, undefined);
});

test('프로필 이미지는 img_profile 1~9만 보낸다', () => {
  for (const [img_profile, ok] of [
    [1, true],
    [9, true],
    [0, false],
    [10, false],
    ['3', false],
  ]) {
    assert.equal(ChangeProfileImageRequestSchema.safeParse({ img_profile }).success, ok);
  }
});

test('내 사연 목록은 상태별 개수와 공개 상태를 읽는다', () => {
  const list = {
    data: [
      {
        slug: 'mine',
        title: '약속 시간',
        category: story.category,
        judgeType: 'SCALE',
        voteCount: 3,
        result: { aCount: 1, bCount: 1 },
        expiresAt: story.expiresAt,
        closed: false,
        visibility: 'PENDING',
      },
    ],
    meta: { page: 0, size: 10, totalElements: 1, openCount: 1, closedCount: 0, hasNext: false },
  };
  assert.equal(myPollListSchema.parse(list).data[0].visibility, 'PENDING');
  const empty = { ...list.data[0], voteCount: 0, result: null };
  assert.equal(myPollListSchema.parse({ ...list, data: [empty] }).data[0].result, null);
  const negative = { ...list, meta: { ...list.meta, openCount: -1 } };
  assert.equal(myPollListSchema.safeParse(negative).success, false);
});

test('혼합 배포 중 이전 프로필 문자열을 허용하고 잘못된 숫자 ID는 거부한다', () => {
  const data = { nickname: '예시', level: 4, levelName: '배심원', totalPoints: 837 };
  assert.equal(MemberProfileSchema.safeParse({ data }).success, false);
  assert.equal(
    MemberProfileSchema.safeParse({ data: { ...data, profileImage: '' } }).success,
    true,
  );
  assert.equal(
    MemberProfileSchema.safeParse({ data: { ...data, profileImage: '', imgProfile: 0 } }).success,
    false,
  );
});

test('하루 판결 건수는 명세의 data.voteCount를 읽고 음수·옛 필드는 거절한다', () => {
  assert.equal(todayVoteCountSchema.parse({ data: { voteCount: 785 } }).data.voteCount, 785);
  assert.equal(todayVoteCountSchema.parse({ data: { voteCount: 0 } }).data.voteCount, 0);
  assert.equal(todayVoteCountSchema.safeParse({ data: { voteCount: -1 } }).success, false);
  assert.equal(todayVoteCountSchema.safeParse({ data: { count: 785 } }).success, false);
});

test('등록 보상은 서버 값을 쓰고 재전송 때는 다시 지급된 것으로 읽지 않는다', () => {
  const data = { slug: 'mine', privacyWarning: false };
  const reward = { earnedPoints: 12, levelUp: false };
  assert.deepEqual(
    createPollResponseSchema.parse({ data: { ...data, reward } }).data.reward,
    reward,
  );
  assert.equal(
    createPollResponseSchema.parse({ data: { ...data, reward: null } }).data.reward,
    null,
  );
});
