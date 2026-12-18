import { http, HttpResponse } from 'msw';
import { mockGuest } from '../session';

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

const unauthorized = () =>
  HttpResponse.json(
    { error: { code: 'AUTH_REQUIRED', message: '로그인이 필요해요.' } },
    { status: 401 },
  );
// BE처럼 Bearer가 없으면 비회원이다.
const signedOut = (request: Request) => mockGuest() || !request.headers.has('Authorization');

export const memberHandlers = [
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
