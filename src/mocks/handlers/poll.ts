import { http, HttpResponse, passthrough } from 'msw';
import { mockGuest, mockPoints } from '../session';
import type { PollCategory } from '@/api/poll/schema';
import { voteRequestSchema, type VoteRequest } from '@/api/vote/schema';

// 판결 API(투표 제출·결과·기타 의견·패스)와 사연 신고를 BE 구현과 같은 형태로 돌려주는 예시 응답이다.
// 실제 사연과 섞이지 않게 msw-로 시작하는 slug만 응답하고 나머지는 실제 서버로 보낸다.
// 브라우저 worker와 개발 서버(instrumentation)가 같은 핸들러를 쓰지만 판결 상태는 각자 메모리에 둔다.

const hour = 3_600_000;
// BE ReasonOptions.OTHER_REASON
export const OTHER_REASON = '기타: 자유로운 의견';
type Seed = {
  title: string;
  category: PollCategory;
  categoryLabel: string;
  judgeType: 'BINARY' | 'SCALE';
  optionA: string;
  optionB: string;
  body: string;
  expiresIn: number;
  reasons: { side: 'A' | 'B' | 'COMMON'; body: string }[];
  // 정도형은 0~10점별, 양자택일은 [B, A] 표 수.
  base: number[];
  ai: { score?: number; side?: 'A' | 'B'; body: string } | null;
  // 내 사연으로 보이는 예시.
  author?: true;
};

const seeds: Record<string, Seed> = {
  'msw-binary': {
    title: '단톡방 공지, 읽고 답이 없으면 서운해도 될까?',
    category: 'FRIEND',
    categoryLabel: '우정',
    judgeType: 'BINARY',
    optionA: '서운할 만하다',
    optionB: '바쁠 수도 있다',
    body: '모임 날짜를 정하려고 단톡방에 공지를 올렸어요. 다섯 명 중 세 명이 읽고도 하루 넘게 답이 없었어요.\n급한 일은 아니었지만 저만 애쓰는 것 같아 서운했는데, 친구는 다들 바빴을 거라고 해요.',
    expiresIn: 5 * hour,
    reasons: [
      // BE가 AI에 요청하는 상한(40자)과 저장 상한(100자)에 가까운 이유.
      {
        side: 'A',
        body: '모임을 준비하는 사람은 답을 기다리느라 다음 일을 아무것도 정하지 못해요',
      },
      { side: 'A', body: '준비하는 사람만 애쓰게 돼요' },
      { side: 'A', body: '날짜를 빨리 정해야 했어요' },
      { side: 'A', body: OTHER_REASON },
      {
        side: 'B',
        body: '회사에서 급한 일을 처리하는 중이었거나 가족과 중요한 시간을 보내고 있었을 수도 있어서, 하루 정도는 먼저 재촉하지 않고 기다려 주는 편이 서로에게 훨씬 편하고 좋다고 생각해요',
      },
      { side: 'B', body: '급한 일이 아니었어요' },
      { side: 'B', body: '읽고 나중에 답하려 했을 수 있어요' },
      { side: 'B', body: OTHER_REASON },
    ],
    base: [92, 214],
    ai: null,
  },
  'msw-scale': {
    title: '조별 과제, 마지막 수정은 발표자가 맡아야 할까?',
    category: 'SCHOOL',
    categoryLabel: '학교',
    judgeType: 'SCALE',
    optionA: '각자 고쳐야 한다',
    optionB: '발표자가 맡아야 한다',
    body: '네 명이 자료를 나눠 만들었는데 발표 전날 밤 오류가 여러 개 보였어요.\n발표자인 제가 밤새 다 고쳤는데, 다들 원래 발표자가 마지막 정리를 하는 거라고 해요.',
    expiresIn: 3 * 24 * hour,
    reasons: [
      { side: 'A', body: '각자 만든 자료는 내용을 가장 잘 아는 사람이 끝까지 고치는 게 맞아요' },
      { side: 'A', body: '자료 만든 사람이 내용을 잘 알아요' },
      { side: 'A', body: '혼자 밤새우는 건 불공평해요' },
      { side: 'B', body: '발표자가 흐름을 잡아야 해요' },
      { side: 'B', body: '한 사람이 고치면 더 빨라요' },
      { side: 'B', body: '마지막 정리도 발표 준비예요' },
      { side: 'COMMON', body: OTHER_REASON },
    ],
    base: [1, 1, 1, 2, 5, 9, 25, 26, 16, 10, 4],
    ai: {
      score: 6,
      body: '역할을 나눴다면 각자 맡은 부분을 끝까지 챙기는 게 공정해요. 다만 발표 흐름에 맞춘 마지막 손질은 발표자가 하기 좋아요.',
    },
  },
  // A·B 구분 전에 올린 정도형 사연.
  'msw-closed': {
    title: '회식 2차, 빠지면 눈치 보일까?',
    category: 'WORK',
    categoryLabel: '직장',
    judgeType: 'SCALE',
    optionA: '눈치 볼 필요 없다',
    optionB: '분위기상 남는 게 낫다',
    body: '입사 3개월 차예요. 1차가 끝나고 팀장님이 2차를 가자고 하셨는데, 다음 날 일찍 일정이 있어 먼저 들어갔어요.',
    expiresIn: -2 * hour,
    reasons: [
      { side: 'COMMON', body: '일정은 미리 말하면 돼요' },
      { side: 'COMMON', body: '1차까지는 함께했어요' },
      { side: 'COMMON', body: '아직 신입이라 조심스러워요' },
      { side: 'COMMON', body: OTHER_REASON },
    ],
    base: [0, 1, 2, 3, 6, 8, 14, 21, 18, 9, 6],
    ai: {
      score: 7,
      body: '1차에 함께했고 사정을 말했다면 먼저 일어나도 괜찮아요. 처음이라면 다음 날 짧게 인사를 건네면 좋아요.',
    },
  },
  'msw-mine': {
    title: '주말 늦잠, 깨우지 않는 게 배려일까?',
    category: 'DAILY',
    categoryLabel: '일상',
    judgeType: 'BINARY',
    optionA: '깨우지 않는다',
    optionB: '약속한 시간엔 깨운다',
    body: '주말 아침에 같이 장을 보기로 했는데 동생이 자고 있어서 깨우지 않았어요.',
    expiresIn: 20 * hour,
    reasons: [
      { side: 'A', body: OTHER_REASON },
      { side: 'B', body: OTHER_REASON },
    ],
    base: [3, 7],
    ai: null,
    author: true,
  },
};

// 피드가 이어 붙는 모습을 볼 수 있게 위의 예시를 바탕으로 사연을 늘린다. 다섯 번째마다 마감이다.
const samples = [
  ['FRIEND', '우정', '친구가 빌려 간 책, 먼저 돌려 달라고 해도 될까?'],
  ['SCHOOL', '학교', '도서관 자리, 가방만 두고 가도 괜찮을까?'],
  ['WORK', '직장', '점심은 꼭 팀이랑 같이 먹어야 할까?'],
  ['DAILY', '일상', '엘리베이터에서 이웃에게 먼저 인사해야 할까?'],
  ['HOBBY', '취미', '같이 보기로 한 드라마, 먼저 봐도 될까?'],
  ['HUMOR', '유머', '평생 여름과 평생 겨울, 하나만 고른다면?'],
  ['ETC', '기타', '마지막 남은 한 조각, 물어보고 먹어야 할까?'],
] as const;
for (let i = 1; i <= 36; i++) {
  const [category, categoryLabel, title] = samples[i % samples.length];
  const base = seeds[i % 5 === 0 ? 'msw-closed' : i % 2 ? 'msw-binary' : 'msw-scale'];
  seeds['msw-more-' + String(i).padStart(2, '0')] = {
    ...base,
    category,
    categoryLabel,
    title: `${title} (${i})`,
  };
}

const order = Object.keys(seeds);
const created = Date.now() - hour;
const id = (slug: string, i: number) => (slug + '-r' + i).padEnd(22, 'x').slice(0, 22);
const ballots = new Map<string, VoteRequest>();

const problem = (status: number, code: string, detail: string) =>
  HttpResponse.json(
    { type: 'about:blank', title: code, status, detail, code, errors: [] },
    { status },
  );

const closed = (seed: Seed) => seed.expiresIn < 0;
const expires = (seed: Seed) => new Date(created + hour + seed.expiresIn).toISOString();

function viewerState(slug: string, seed: Seed) {
  if (seed.author) return 'AUTHOR';
  if (closed(seed)) return 'CLOSED';
  return ballots.has(slug) ? 'VOTED' : 'VOTABLE';
}

function counts(slug: string, seed: Seed) {
  const list = [...seed.base];
  const vote = ballots.get(slug);
  if (vote?.score !== undefined) list[vote.score]++;
  if (vote?.side) list[vote.side === 'A' ? 1 : 0]++;
  return list;
}

function detail(slug: string, seed: Seed) {
  const c = counts(slug, seed);
  return {
    slug,
    title: seed.title,
    category: seed.category,
    judgeType: seed.judgeType,
    optionA: seed.optionA,
    optionB: seed.optionB,
    body: seed.body,
    createdAt: new Date(created).toISOString(),
    expiresAt: expires(seed),
    closed: closed(seed),
    voteCount: c.reduce((s, n) => s + n, 0),
    viewerState: viewerState(slug, seed),
    reasonOptions: seed.reasons.map((r, i) => ({ publicId: id(slug, i), ...r })),
  };
}

// 목록의 카드. 판결하기 전에는 결과를 주지 않는다.
function card(slug: string) {
  const seed = seeds[slug];
  const c = counts(slug, seed);
  const scale = seed.judgeType === 'SCALE';
  const sum = (list: number[]) => list.reduce((s, n) => s + n, 0);
  const state = viewerState(slug, seed);
  return {
    slug,
    title: seed.title,
    category: seed.category,
    judgeType: seed.judgeType,
    expiresAt: expires(seed),
    closed: closed(seed),
    voteCount: sum(c),
    viewerState: state,
    result:
      state === 'VOTABLE'
        ? null
        : {
            aCount: scale ? sum(c.slice(6)) : c[1],
            bCount: scale ? sum(c.slice(0, 5)) : c[0],
          },
  };
}

const opinions = [
  {
    side: 'A',
    nickname: '꼼꼼한 수달',
    body: '각자 맡은 부분은 끝까지 책임지는 게 맞아요.',
    ago: 2,
  },
  {
    side: 'B',
    nickname: '느긋한 고양이',
    body: '흐름은 맡은 사람이 제일 잘 알아서 고치는 게 빨라요.',
    ago: 5,
  },
  {
    side: 'NEUTRAL',
    nickname: '성실한 너구리',
    body: '서로 먼저 물어봤으면 덜 서운했을 것 같아요.',
    ago: 9,
  },
  {
    side: 'A',
    nickname: '다정한 판다',
    body: '하루 정도는 기다려 주는 여유도 필요해 보여요.',
    ago: 20,
  },
] as const;

// 정도형 사연에는 「더 보기」를 볼 수 있게 한 쪽(20개)을 넘긴다.
const more = Array.from({ length: 20 }, (_, i) => ({
  side: (['A', 'B', 'NEUTRAL'] as const)[i % 3],
  nickname: '배심원 ' + (i + 1),
  body: '이어 보기를 확인하는 예시 의견이에요. ' + (i + 1) + '번째예요.',
  ago: 21 + i,
}));

function opinionList(slug: string) {
  const vote = ballots.get(slug);
  const mine = vote?.otherOpinion
    ? [{ side: side(vote), nickname: '나', body: vote.otherOpinion, ago: 0 }]
    : [];
  return [...mine, ...opinions, ...(slug === 'msw-scale' ? more : [])].map((o, i) => ({
    publicId: id(slug, 100 + i),
    side: o.side,
    nickname: o.nickname,
    body: o.body,
    createdAt: new Date(Date.now() - o.ago * hour).toISOString(),
  }));
}

function side(vote: VoteRequest) {
  if (vote.side) return vote.side;
  const score = vote.score ?? 5;
  return score === 5 ? 'NEUTRAL' : score > 5 ? 'A' : 'B';
}

function result(slug: string, seed: Seed) {
  const c = counts(slug, seed);
  const scale = seed.judgeType === 'SCALE';
  const total = c.reduce((s, n) => s + n, 0);
  const a = scale ? c.slice(6).reduce((s, n) => s + n, 0) : c[1];
  const b = scale ? c.slice(0, 5).reduce((s, n) => s + n, 0) : c[0];
  const tie = scale ? c[5] : 0;
  // 정도형은 평균 점수, 양자택일은 득표 비율을 반올림한다.
  const head = scale
    ? Math.round(c.reduce((sum, n, score) => sum + n * score, 0) / Math.max(1, total))
    : Math.round((a * 10) / Math.max(1, total));
  const vote = ballots.get(slug);
  const reasons = seed.reasons
    .map((r, i) => ({ ...r, publicId: id(slug, i), selectedCount: Math.max(2, 40 - i * 5) }))
    .map((r) => ({
      ...r,
      selectedCount: r.selectedCount + (vote?.reasonPublicIds?.includes(r.publicId) ? 1 : 0),
    }));
  // 정도형은 모든 이유를 한 목록으로 센다.
  const groupTotal = (s: string) =>
    reasons.filter((r) => scale || r.side === s).reduce((n, r) => n + r.selectedCount, 0);
  const list = opinionList(slug);
  return {
    poll: {
      slug,
      title: seed.title,
      category: seed.categoryLabel,
      judgeType: seed.judgeType,
      status: closed(seed) ? 'CLOSED' : 'OPEN',
      closesAt: expires(seed),
      options: { A: seed.optionA, B: seed.optionB },
    },
    totalVotes: total,
    humanResult: total
      ? {
          result: { A: head, B: 10 - head },
          sideCounts: scale ? { A: a, B: b, NEUTRAL: tie } : { A: a, B: b },
          ...(scale
            ? {
                sidePercentages: {
                  A: a + b ? Math.round((a * 1000) / (a + b)) / 10 : 0,
                  B: a + b ? Math.round((b * 1000) / (a + b)) / 10 : 0,
                  NEUTRAL: Math.round((tie * 1000) / total) / 10,
                },
                distribution: c,
              }
            : {}),
        }
      : null,
    myVote: vote
      ? {
          side: side(vote),
          selectedReasons: reasons
            .filter((r) => vote.reasonPublicIds?.includes(r.publicId))
            .map((r) => ({ publicId: r.publicId, body: r.body })),
        }
      : null,
    reasonVoterCount: 214,
    reasonResults: reasons
      .sort((x, y) => y.selectedCount - x.selectedCount)
      .map((r) => ({
        publicId: r.publicId,
        side: r.side,
        body: r.body,
        ...(scale ? { selectedCount: r.selectedCount } : {}),
        percentage: Math.round((r.selectedCount * 1000) / groupTotal(r.side)) / 10,
      })),
    otherOpinionCount: list.length,
    otherOpinions: list.slice(0, 3),
    aiResult: seed.ai,
  };
}

const find = (slug: string | readonly string[]) =>
  typeof slug === 'string' && slug.startsWith('msw-') ? seeds[slug] : undefined;
const notFound = () => problem(404, 'POLL_NOT_FOUND', '사연을 찾을 수 없어요.');

export const pollHandlers = [
  // 피드와 판결 탭의 목록. 이어 붙는 모습을 볼 수 있게 BE처럼 size(기본 10)개씩 준다.
  // 연애·가족은 빈 주제다.
  http.get('*/api/v1/polls', ({ request }) => {
    const query = new URL(request.url).searchParams;
    const cursor = query.get('cursor');
    if (cursor && !seeds[cursor])
      return problem(400, 'POLL_INVALID_CURSOR', '목록을 처음부터 다시 불러와 주세요.');
    const category = query.get('category');
    const matched = order.filter(
      (slug) =>
        (!category || seeds[slug].category === category) &&
        (query.get('openOnly') !== 'true' || !closed(seeds[slug])),
    );
    const rest = cursor
      ? matched.filter((slug) => order.indexOf(slug) > order.indexOf(cursor))
      : matched;
    const page = rest.slice(0, Number(query.get('size') ?? 10));
    const hasNext = rest.length > page.length;
    return HttpResponse.json({
      data: page.map(card),
      meta: {
        nextCursor: hasNext ? page.at(-1) : null,
        hasNext,
        totalCount: matched.length,
        categoryCounts: cursor ? null : {},
      },
    });
  }),
  http.post('*/api/v1/reports', async ({ request }) => {
    const { targetType, targetId } = (await request.clone().json()) as Record<string, string>;
    if (!targetId?.startsWith('msw-')) return passthrough();
    if (
      targetType === 'OPINION'
        ? !targetId.includes('-r')
        : targetType !== 'POLL' || !seeds[targetId]
    )
      return problem(404, 'REPORT_TARGET_NOT_FOUND', '신고할 수 없는 대상이에요.');
    return HttpResponse.json(
      { data: { targetType, targetId, reportedAt: new Date().toISOString() } },
      { status: 201 },
    );
  }),
  http.post('*/api/v1/polls/:slug/share-tokens', ({ params }) => {
    const slug = params.slug as string;
    if (!slug.startsWith('msw-')) return passthrough();
    if (!seeds[slug]) return notFound();
    return HttpResponse.json({ data: { token: 'mock-' + slug, unlockedBadges: [] } });
  }),
  http.get('*/api/v1/polls/:slug', ({ params }) => {
    const slug = params.slug as string;
    if (!slug.startsWith('msw-')) return passthrough();
    // 삭제·숨김 안내를 볼 때 쓰는 주소.
    if (slug === 'msw-deleted') return problem(404, 'POLL_DELETED', '삭제된 사연입니다.');
    if (slug === 'msw-hidden') return problem(404, 'POLL_HIDDEN', '볼 수 없는 사연입니다.');
    const seed = find(slug);
    return seed
      ? HttpResponse.json(
          { data: detail(slug, seed) },
          { headers: { 'X-Experiment-Group': slug === 'msw-scale' ? 'B' : 'A' } },
        )
      : notFound();
  }),
  http.get('*/api/v1/polls/:slug/next', ({ params }) => {
    const slug = params.slug as string;
    if (!slug.startsWith('msw-')) return passthrough();
    const next = order
      .slice(order.indexOf(slug) + 1)
      .find((s) => !ballots.has(s) && !closed(seeds[s]));
    return HttpResponse.json({ data: next ? { slug: next } : null });
  }),
  http.get('*/api/v1/polls/:slug/result', ({ params }) => {
    const slug = params.slug as string;
    if (!slug.startsWith('msw-')) return passthrough();
    const seed = find(slug);
    if (!seed) return notFound();
    if (viewerState(slug, seed) === 'VOTABLE')
      return problem(403, 'VOTE_RESULT_NOT_AVAILABLE', '판결을 마치면 결과를 볼 수 있어요.');
    return HttpResponse.json({ data: result(slug, seed) });
  }),
  http.get('*/api/v1/polls/:slug/result/other-opinions', ({ params, request }) => {
    const slug = params.slug as string;
    if (!slug.startsWith('msw-')) return passthrough();
    const seed = find(slug);
    if (!seed) return notFound();
    if (viewerState(slug, seed) === 'VOTABLE')
      return problem(403, 'VOTE_RESULT_NOT_AVAILABLE', '판결을 마치면 기타 의견을 볼 수 있어요.');
    const cursor = new URL(request.url).searchParams.get('cursor');
    const list = opinionList(slug);
    const at = cursor === null ? 0 : list.findIndex((o) => o.publicId === cursor) + 1;
    if (cursor !== null && !at)
      return problem(400, 'VOTE_OTHER_OPINIONS_INVALID_QUERY', '유효하지 않은 커서예요.');
    const page = list.slice(at, at + 20);
    return HttpResponse.json({
      data: { totalCount: list.length, otherOpinions: page },
      meta: { nextCursor: list.length > at + 20 ? page[19].publicId : null },
    });
  }),
  http.post('*/api/v1/polls/:slug/votes', async ({ params, request }) => {
    const slug = params.slug as string;
    if (!slug.startsWith('msw-')) return passthrough();
    const seed = find(slug);
    if (!seed) return notFound();
    if (closed(seed)) return problem(409, 'VOTE_POLL_CLOSED', '판결이 마감된 사연이에요.');
    if (ballots.has(slug)) return problem(409, 'VOTE_ALREADY_EXISTS', '이미 판결한 사연이에요.');
    const parsed = voteRequestSchema.safeParse(await request.json());
    const binary = seed.judgeType === 'BINARY';
    if (!parsed.success || binary !== (parsed.data.side !== undefined))
      return problem(400, 'VOTE_INVALID_REQUEST', '요청 형식이 올바르지 않아요.');
    // 텍스트 검사 차단을 재현한다.
    if (parsed.data.otherOpinion?.includes('차단'))
      return problem(422, 'VOTE_OTHER_OPINION_REJECTED', '기타 의견에 쓸 수 없는 표현이 있어요.');
    ballots.set(slug, parsed.data);
    // 회원만 쌓인다. 응답에는 적립 포인트가 없다.
    if (!mockGuest() && request.headers.has('Authorization')) {
      const { fullRead, reasonPublicIds, otherOpinion } = parsed.data;
      const items = [{ actionType: 'VOTE', points: 5 }];
      if (fullRead) items.push({ actionType: 'VOTE_FULL_READ', points: 2 });
      if (reasonPublicIds?.length) items.push({ actionType: 'VOTE_REASON', points: 2 });
      if (otherOpinion) items.push({ actionType: 'VOTE_OTHER_OPINION', points: 3 });
      const totalPoints = items.reduce((sum, item) => sum + item.points, 0);
      mockPoints.total += totalPoints;
      mockPoints.toasts.push({ totalPoints, items });
    }
    return HttpResponse.json({ data: result(slug, seed) }, { status: 201 });
  }),
  http.post('*/api/v1/polls/:slug/passes', ({ params }) => {
    const slug = params.slug as string;
    if (!slug.startsWith('msw-')) return passthrough();
    const seed = find(slug);
    if (!seed) return notFound();
    if (closed(seed)) return problem(409, 'VOTE_POLL_CLOSED', '판결이 마감된 사연이에요.');
    if (ballots.has(slug)) return problem(409, 'VOTE_ALREADY_EXISTS', '이미 판결한 사연이에요.');
    return new HttpResponse(null, { status: 204 });
  }),
];
