import { http, HttpResponse } from 'msw';
import { mockGuest, mockPoints } from '../session';
import { OTHER_REASON } from './poll';

const member = {
  nickname: '공정한 햄스터',
  imgProfile: 3,
  level: 4,
  levelName: '노련한 배심원',
  get totalPoints() {
    return mockPoints.total;
  },
  nextLevelName: '명판관',
  get pointsToNextLevel() {
    return 1300 - mockPoints.total;
  },
};

const hours = (value: number) => new Date(Date.now() + value * 3_600_000).toISOString();
const polls = [
  ['회의 끝나자마자 퇴근, 눈치 봐야 할까?', 'WORK', 'SCALE', 0, 0, 0, 23, 'PUBLIC'],
  ['친구 생일 선물, 기프티콘일까 직접 고른 선물일까?', 'FRIEND', 'SCALE', 23, 14, 6, 3, 'PUBLIC'],
  ['더치페이 10원 단위까지 나눠야 할까?', 'FRIEND', 'BINARY', 0, 0, 0, 70, 'PENDING'],
  ['팀플 회의, 대면일까 온라인일까?', 'SCHOOL', 'BINARY', 37, 11, 26, -5, 'PUBLIC'],
  ['읽고 답 없는 친구, 다시 연락할까?', 'FRIEND', 'SCALE', 12, 0, 0, -30, 'HIDDEN'],
  ...Array.from(
    { length: 10 },
    (_, i) => [`지난 사연 ${i + 1}`, 'SCHOOL', 'BINARY', 10, 7, 3, -48 - i, 'PUBLIC'] as const,
  ),
  // AI 판결 생성에 실패한 사연. 다시 시도하면 6초 뒤에 만들어진다.
  ['약속에 10분 늦으면 꼭 사과해야 할까?', 'FRIEND', 'BINARY', 0, 0, 0, 47, 'PUBLIC'],
].map(([title, category, judgeType, voteCount, aCount, bCount, left, visibility], i) => ({
  slug: 'mine-' + (i + 1),
  title,
  category,
  judgeType,
  voteCount,
  result: { aCount, bCount },
  expiresAt: hours(Number(left)),
  closed: Number(left) < 0,
  visibility,
}));

// 내 사연 현황·수정·결과. 새로고침 전까지 고친 내용을 유지한다.
type Mine = (typeof polls)[number];
type Story = {
  optionA: string;
  optionB: string;
  body: string;
  createdAt: string;
  // Infinity면 생성에 실패한 상태다.
  aiReadyAt: number;
  aiRetries: number;
  reasonOptions: { side: string; body: string; edited: boolean }[];
};
const stories = new Map<string, Story>();
const DURATION_HOURS: Record<string, number> = {
  HOURS_3: 3,
  HOURS_6: 6,
  HOURS_12: 12,
  HOURS_24: 24,
  DAYS_3: 72,
  WEEK_1: 168,
};
const withOther = (reasons: Story['reasonOptions'], judgeType: unknown) =>
  ['A', 'B', 'COMMON'].flatMap((side) => [
    ...reasons.filter((r) => r.side === side),
    // 「기타」는 양자택일이면 A·B에 하나씩, 정도형이면 편 없이 하나다.
    ...((side === 'COMMON') === (judgeType === 'SCALE')
      ? [{ side, body: OTHER_REASON, edited: false }]
      : []),
  ]);
function storyOf(poll: Mine): Story {
  const saved = stories.get(poll.slug);
  if (saved) return saved;
  const left = (Date.parse(poll.expiresAt) - Date.now()) / 3_600_000;
  const story = {
    optionA: poll.slug === 'mine-1' ? '눈치 봐야 한다' : '먼저 챙긴 쪽',
    optionB: poll.slug === 'mine-1' ? '눈치 안 봐도 된다' : '기다린 쪽',
    body: '팀 회의가 6시 정각에 끝났어요. 한 사람은 맡은 일을 이미 끝내서 바로 퇴근했고, 다른 팀원은 회의 내용을 같이 정리하고 갈 줄 알았다며 서운해했어요.',
    createdAt: new Date(
      Date.parse(poll.expiresAt) - (left > 24 ? 72 : 24) * 3_600_000,
    ).toISOString(),
    aiReadyAt: poll.slug === 'mine-16' ? Infinity : 0,
    aiRetries: 3,
    reasonOptions: withOther(
      ['A', 'A', 'B', 'B'].map((side, i) => ({
        side,
        body: '예시 이유 ' + (i + 1),
        edited: false,
      })),
      poll.judgeType,
    ),
  };
  stories.set(poll.slug, story);
  return story;
}
function myDetail(poll: Mine) {
  const { aiReadyAt, aiRetries, ...story } = storyOf(poll);
  return {
    slug: poll.slug,
    title: poll.title,
    category: poll.category,
    judgeType: poll.judgeType,
    ...story,
    expiresAt: poll.expiresAt,
    closed: poll.closed,
    visibility: poll.visibility,
    voteCount: poll.voteCount,
    aiVerdictStatus:
      aiReadyAt === Infinity ? 'FAILED' : aiReadyAt > Date.now() ? 'PENDING' : 'READY',
    aiVerdictRetriesRemaining: poll.closed || poll.visibility !== 'PUBLIC' ? 0 : aiRetries,
    canEdit: poll.voteCount === 0 && !poll.closed && poll.visibility === 'PUBLIC',
  };
}
function myResult(poll: Mine) {
  const story = storyOf(poll);
  const { voteCount: total, result } = poll;
  const a = Number(result.aCount);
  const b = Number(result.bCount);
  const tie = Number(total) - a - b;
  const scale = poll.judgeType === 'SCALE';
  // 아래 분포(2·5·7점)의 평균이다. 양자택일은 득표 비율이다.
  const head = Math.round((scale ? b * 2 + tie * 5 + a * 7 : a * 10) / Math.max(1, Number(total)));
  return {
    poll: {
      slug: poll.slug,
      title: poll.title,
      category: '내 사연',
      judgeType: poll.judgeType,
      status: poll.closed ? 'CLOSED' : 'OPEN',
      closesAt: poll.expiresAt,
      options: { A: story.optionA, B: story.optionB },
    },
    totalVotes: total,
    humanResult: total
      ? {
          result: { A: head, B: 10 - head },
          sideCounts: scale ? { A: a, B: b, NEUTRAL: tie } : { A: a, B: b },
          ...(scale ? { distribution: [0, 0, b, 0, 0, tie, 0, a, 0, 0, 0] } : {}),
        }
      : null,
    myVote: null,
    reasonVoterCount: total ? 8 : 0,
    reasonResults: story.reasonOptions.map((r, i) => ({
      publicId: poll.slug + '-r' + i,
      side: r.side,
      body: r.body,
      selectedCount: total ? 1 : 0,
      percentage: total ? 25 : null,
    })),
    otherOpinionCount: total ? 1 : 0,
    otherOpinions: total
      ? [
          {
            publicId: poll.slug + '-o',
            side: 'A',
            nickname: '꼼꼼한 수달',
            body: '서로 먼저 물어봤으면 덜 서운했을 것 같아요.',
            createdAt: hours(-1),
          },
        ]
      : [],
    aiResult:
      story.aiReadyAt > Date.now()
        ? null
        : {
            ...(scale ? { score: 6 } : { side: 'A' }),
            body: '맡은 일을 끝냈다면 먼저 일어나도 괜찮아요. 다음에는 정리 방식을 미리 정해 두면 좋아요.',
          },
  };
}
const mine = (slug: unknown) => polls.find((poll) => poll.slug === slug);
const fail = (status: number, code: string) => HttpResponse.json({ code }, { status });

const unauthorized = () =>
  HttpResponse.json(
    { error: { code: 'AUTH_REQUIRED', message: '로그인이 필요해요.' } },
    { status: 401 },
  );
// BE처럼 Bearer가 없으면 비회원이다.
const signedOut = (request: Request) => mockGuest() || !request.headers.has('Authorization');

// 텍스트 검사 차단을 재현한다. 「차단」이 든 칸을 거절한다.
function moderate(content: Record<string, string>, reasons: Story['reasonOptions'] = []) {
  const blocked = [
    ...Object.entries(content),
    ...reasons.map((r, i) => [`reasonOptions[${i}].body`, r.body] as const),
  ].filter(([, value]) => value?.includes('차단'));
  if (!blocked.length) return null;
  return HttpResponse.json(
    {
      code: 'MODERATION_PROFANITY_DETECTED',
      errors: blocked.map(([field]) => ({ field, message: '욕설이나 혐오 표현이 들어 있어요' })),
    },
    { status: 400 },
  );
}
// 같은 키는 먼저 등록한 사연을 돌려준다.
const created = new Map<string, { slug: string; body: string }>();

// 개발 전용. 서버 V17과 같은 순서로 잠금 상태, 확인, 1회 알림을 재현한다.
const samples = [
  ['시작', '첫 판결', '모든 배심원의 시작', '첫 판결을 내렸어요.'],
  ['시작', '첫 사연', '이번엔 내가 물어볼 차례', '첫 사연을 올렸어요.'],
  ['시작', '첫 공유', '혼자 보기 아까운 사연', '판결 링크를 처음 공유했어요.'],
  ['몰입', '몰입 배심원', '멈출 수가 없어', '쉬지 않고 5건을 연속으로 판결했어요.'],
  ['몰입', '열혈 배심원', '세 자릿수의 무게', '판결 100건을 달성했어요.'],
  ['몰입', '백전노장', '산전수전 다 겪은 판사', '판결 500건을 달성했어요.'],
  ['성실', '근거 장인', '판결엔 이유가 있다', '이유를 골라 10번 판결했어요.'],
  ['성실', '꼼꼼 배심원', '끝까지 읽는 사람', '사연을 끝까지 읽고 8번 판결했어요.'],
  ['성실', '한마디 장인', '선택지로는 부족해', '기타 의견을 10번 남겼어요.'],
  ['관점', '용기 있는 한 표', '모두가 아니라고 해도', '마감 기준 소수 의견에 5번 섰어요.'],
  ['관점', '민심 리더', '민심을 읽는 눈', '마감 기준 다수와 같은 편에 10번 섰어요.'],
  ['관점', '균형 감각', '어느 쪽도 기울지 않게', '5:5 판결을 3번 했어요.'],
  ['AI', 'AI와 통한 사이', '기계와 마음이 통했다', 'AI 판결과 같은 쪽에 10번 섰어요.'],
  ['AI', 'AI에 맞선 배심원', '사람만 아는 것이 있다', 'AI 판결과 다른 쪽에 10번 섰어요.'],
  ['카테고리', '우정 지킴이', '친구 사이 일이라면', '우정 사연을 30건 판결했어요.'],
  ['카테고리', '연애박사', '연애 상담은 나에게', '연애 사연을 30건 판결했어요.'],
  ['카테고리', '가족 상담가', '집안일은 집 밖에서', '가족 사연을 30건 판결했어요.'],
  ['카테고리', '학교 반장', '교실의 평화', '학교 사연을 30건 판결했어요.'],
  ['카테고리', '직장 멘토', '회사 일, 남 일 같지 않아', '직장 사연을 30건 판결했어요.'],
  ['카테고리', '일상 결정러', '점심 메뉴의 신', '일상 사연을 30건 판결했어요.'],
  ['카테고리', '올라운더', '가리는 사연이 없다', '6개 카테고리를 모두 판결했어요.'],
  ['출석', '개근 배심원', '하루도 빠짐없이', '7일 연속 출석했어요.'],
  ['출석', '새벽 판사', '잠 못 드는 밤의 재판', '새벽에 10건을 판결했어요.'],
  ['글쓴이', '인기 사연가', '모두가 궁금해한 이야기', '내 사연이 30표를 받았어요.'],
  ['글쓴이', '공유 메신저', '배심원을 모셔 온 사람', '내가 공유한 링크로 10표가 들어왔어요.'],
  ['글쓴이', '고민 많은 사람', '물어볼 게 많은 요즘', '사연을 5개 올렸어요.'],
];
let seen = false;
let notified = false;
const badgePath = '/api/v1/rewards/me/badges';
export const memberHandlers = [
  http.post('/api/v1/rewards/me/points/toasts/claim', ({ request }) => {
    if (signedOut(request)) return unauthorized();
    return HttpResponse.json({ data: { toasts: mockPoints.toasts.splice(0) } });
  }),
  http.get(badgePath, ({ request }) => {
    if (signedOut(request)) return unauthorized();
    const badges = samples.map(([category, name, hint, description], i) => ({
      badgeId: i + 1,
      category,
      ...(i < 3
        ? { isEarned: true, status: 'EARNED', isSeen: seen || i > 0, name, description }
        : { isEarned: false, isSeen: false, status: 'LOCKED', hint }),
    }));
    return HttpResponse.json({
      data: { totalCount: badges.length, earnedCount: 3, unseenCount: seen ? 0 : 1, badges },
    });
  }),
  http.post(badgePath + '/seen', ({ request }) => {
    if (signedOut(request)) return unauthorized();
    seen = true;
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(badgePath + '/toasts/claim', ({ request }) => {
    if (signedOut(request)) return unauthorized();
    const badges = notified ? [] : [{ badgeId: 1, name: samples[0][1] }];
    notified = true;
    return HttpResponse.json({ data: { badges } });
  }),
  // 사연 등록. 하루 5건까지 받는다.
  http.post('/api/v1/polls', async ({ request }) => {
    if (signedOut(request)) return unauthorized();
    const key = request.headers.get('Idempotency-Key') ?? '';
    const raw = await request.text();
    const { title, category, judgeType, duration, reasonOptions, ...text } = JSON.parse(raw);
    const reply = (slug: string, earnedPoints?: number) =>
      HttpResponse.json(
        {
          data: {
            slug,
            privacyWarning: /01\d-?\d{4}-?\d{4}/.test(raw),
            // 같은 키로 다시 보낸 요청에는 보상이 없다.
            reward:
              earnedPoints === undefined
                ? null
                : { earnedPoints, levelUp: false, unlockedBadges: [] },
          },
        },
        { status: 201 },
      );
    const sent = created.get(key);
    if (sent)
      return sent.body === raw ? reply(sent.slug) : fail(422, 'COMMON_IDEMPOTENCY_KEY_REUSED');
    if (created.size >= 5) return fail(429, 'POLL_DAILY_LIMIT_EXCEEDED');
    const blocked = moderate({ title, ...text }, reasonOptions);
    if (blocked) return blocked;
    if (title.includes('무의미')) return fail(400, 'MODERATION_MEANINGLESS_CONTENT');

    const slug = 'new-' + (created.size + 1);
    created.set(key, { slug, body: raw });
    polls.unshift({
      slug,
      title,
      category,
      judgeType,
      voteCount: 0,
      result: { aCount: 0, bCount: 0 },
      expiresAt: hours(DURATION_HOURS[duration]),
      closed: false,
      visibility: 'PUBLIC',
    });
    stories.set(slug, {
      ...text,
      createdAt: new Date().toISOString(),
      aiReadyAt: Date.now() + 6_000,
      aiRetries: 3,
      reasonOptions: withOther(reasonOptions, judgeType),
    });
    // 하루 두 번째 사연까지만 20점을 준다.
    const earned = created.size <= 2 ? 20 : 0;
    mockPoints.total += earned;
    return reply(slug, earned);
  }),

  // 내 정보 조회
  http.get('/api/v1/members/me', ({ request }) =>
    signedOut(request) ? unauthorized() : HttpResponse.json({ data: member }),
  ),

  // 프로필 이미지 변경. 새로고침 전까지 바뀐 값을 유지한다.
  http.patch('/api/v1/members/me', async ({ request }) => {
    if (signedOut(request)) return unauthorized();
    const { img_profile } = (await request.json()) as { img_profile: number };
    member.imgProfile = img_profile;
    return HttpResponse.json({ data: { imgProfile: img_profile } });
  }),

  // 내 사연 목록
  http.get('/api/v1/members/me/polls', ({ request }) => {
    if (signedOut(request)) return unauthorized();
    const query = new URL(request.url).searchParams;
    const page = Number(query.get('page') ?? 0);
    const size = Number(query.get('size') ?? 10);
    const status = query.get('status');
    const matched = polls.filter(({ closed }) => !status || closed === (status === 'CLOSED'));
    const closedCount = polls.filter(({ closed }) => closed).length;
    return HttpResponse.json({
      data: matched.slice(page * size, (page + 1) * size),
      meta: {
        page,
        size,
        totalElements: matched.length,
        openCount: polls.length - closedCount,
        closedCount,
        hasNext: (page + 1) * size < matched.length,
      },
    });
  }),

  // 내 사연 현황
  http.get('/api/v1/members/me/polls/:slug', ({ params, request }) => {
    if (signedOut(request)) return unauthorized();
    const poll = mine(params.slug);
    return poll ? HttpResponse.json({ data: myDetail(poll) }) : fail(404, 'POLL_NOT_FOUND');
  }),

  // 내 사연 결과·수정·공유. 내 사연이 아니면 poll.ts의 핸들러로 넘긴다.
  http.get('/api/v1/polls/:slug/result', ({ params }) => {
    const poll = mine(params.slug);
    return poll && HttpResponse.json({ data: myResult(poll) });
  }),
  http.patch('/api/v1/polls/:slug', async ({ params, request }) => {
    const poll = mine(params.slug);
    if (!poll) return;
    if (signedOut(request)) return unauthorized();
    if (poll.voteCount) return fail(409, 'POLL_HAS_VOTES');
    if (poll.closed) return fail(409, 'POLL_ALREADY_CLOSED');
    const { duration, reasonOptions, title, category, judgeType, ...text } =
      (await request.json()) as Record<string, string> & { reasonOptions?: Story['reasonOptions'] };
    const content = { title, judgeType, ...text };
    const contentChanged = Object.values(content).some((value) => value !== undefined);
    if (contentChanged && !reasonOptions) return fail(400, 'COMMON_VALIDATION_FAILED');
    const blocked = moderate(content, reasonOptions);
    if (blocked) return blocked;
    const story = storyOf(poll);
    if (duration) {
      const expiresAt = Date.parse(story.createdAt) + DURATION_HOURS[duration] * 3_600_000;
      if (expiresAt <= Date.now()) return fail(400, 'POLL_DURATION_ALREADY_PASSED');
      poll.expiresAt = new Date(expiresAt).toISOString();
    }
    if (title) poll.title = title;
    if (category) poll.category = category;
    if (judgeType) poll.judgeType = judgeType;
    Object.assign(story, text);
    if (reasonOptions) story.reasonOptions = withOther(reasonOptions, poll.judgeType);
    if (contentChanged) story.aiReadyAt = Date.now() + 6_000;
    return HttpResponse.json({ data: { ...myDetail(poll), privacyWarning: false } });
  }),
  // 내 사연 삭제
  http.delete('/api/v1/polls/:slug', ({ params, request }) => {
    const poll = mine(params.slug);
    if (!poll) return;
    if (signedOut(request)) return unauthorized();
    polls.splice(polls.indexOf(poll), 1);
    return new HttpResponse(null, { status: 204 });
  }),
  http.post('/api/v1/polls/:slug/ai-verdict/retries', ({ params, request }) => {
    const poll = mine(params.slug);
    if (!poll) return;
    if (signedOut(request)) return unauthorized();
    const story = storyOf(poll);
    if (story.aiReadyAt <= Date.now()) return fail(409, 'AI_VERDICT_NOT_RETRYABLE');
    if (poll.closed) return fail(409, 'POLL_ALREADY_CLOSED');
    if (story.aiReadyAt === Infinity) {
      if (!story.aiRetries) return fail(429, 'AI_VERDICT_RETRY_LIMIT_EXCEEDED');
      story.aiRetries -= 1;
      story.aiReadyAt = Date.now() + 6_000;
    }
    return HttpResponse.json(
      {
        data: { slug: poll.slug, aiVerdictStatus: 'PENDING', remainingRetries: story.aiRetries },
      },
      { status: 202 },
    );
  }),
  http.post('/api/v1/polls/:slug/share-tokens', ({ params }) => {
    const poll = mine(params.slug);
    if (!poll) return;
    if (poll.visibility !== 'PUBLIC') return fail(404, 'POLL_HIDDEN');
    return HttpResponse.json({ data: { token: 'mock-' + poll.slug, unlockedBadges: [] } });
  }),

  // 닉네임 후보 발급
  http.get('/api/v1/members/me/nickname-candidates', ({ request }) => {
    if (signedOut(request)) return unauthorized();
    const pick = (words: string[]) => words[Math.floor(Math.random() * words.length)];
    const nickname =
      pick(['차분한', '꼼꼼한', '다정한', '꾸준한']) +
      ' ' +
      pick(['수달', '너구리', '쿼카', '판다']);
    return HttpResponse.json({ data: { nickname } });
  }),

  // 닉네임 확정
  http.patch('/api/v1/members/me/nickname', async ({ request }) => {
    if (signedOut(request)) return unauthorized();
    const { nickname } = (await request.json()) as { nickname: string };
    member.nickname = nickname;
    return HttpResponse.json({ data: { nickname } });
  }),

  // 회원 탈퇴
  http.delete('/api/v1/members/me', async ({ request }) => {
    if (signedOut(request)) return unauthorized();
    const { confirmation } = (await request.json()) as { confirmation?: string };
    if (confirmation !== '탈퇴')
      return HttpResponse.json({ code: 'MEMBER_WITHDRAWAL_CONFIRMATION_INVALID' }, { status: 400 });
    localStorage.setItem('msw:guest', '1');
    return new HttpResponse(null, { status: 204 });
  }),
];
