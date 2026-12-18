import { http, HttpResponse } from 'msw';
import { mockGuest } from '../session';
import { OTHER_REASON } from './poll';

const member = {
  nickname: '공정한 햄스터',
  imgProfile: 3,
  level: 4,
  levelName: '노련한 배심원',
  totalPoints: 837,
  nextLevelName: '명판관',
  pointsToNextLevel: 463,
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
  (judgeType === 'SCALE' ? ['COMMON'] : ['A', 'B']).flatMap((side) => [
    ...reasons.filter((r) => r.side === side),
    { side, body: OTHER_REASON, edited: false },
  ]);
function storyOf(poll: Mine): Story {
  const saved = stories.get(poll.slug);
  if (saved) return saved;
  const left = (Date.parse(poll.expiresAt) - Date.now()) / 3_600_000;
  const sides = poll.judgeType === 'SCALE' ? ['COMMON', 'COMMON', 'COMMON'] : ['A', 'A', 'B', 'B'];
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
      sides.map((side, i) => ({ side, body: '예시 이유 ' + (i + 1), edited: false })),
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

export const memberHandlers = [
  // 사연 등록. 하루 5건까지 받는다.
  http.post('/api/v1/polls', async ({ request }) => {
    if (signedOut(request)) return unauthorized();
    const key = request.headers.get('Idempotency-Key') ?? '';
    const raw = await request.text();
    const { title, category, judgeType, duration, reasonOptions, ...text } = JSON.parse(raw);
    const reply = (slug: string) =>
      HttpResponse.json(
        { data: { slug, privacyWarning: /01\d-?\d{4}-?\d{4}/.test(raw), reward: null } },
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
    return reply(slug);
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
