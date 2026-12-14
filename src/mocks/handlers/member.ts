import { http, HttpResponse } from 'msw';

export const memberHandlers = [
  // 내 정보 조회
  http.get('/api/v1/members/me', () => {
    return HttpResponse.json({
      data: {
        nickname: '공정한 햄스터',
        profileImage: 'https://picsum.photos/seed/mock/96/96',
        level: 4,
        levelName: '노련한 배심원',
        totalPoints: 837,
        nextLevelName: '명판관',
        pointsToNextLevel: 463,
      },
    });
  }),

  // 닉네임 후보 발급
  http.get('/api/v1/members/me/nickname-candidates', () => {
    return HttpResponse.json({ data: { nicknameId: 1, nickname: '차분한 수달' } }, { status: 201 });
  }),

  // 닉네임 확정
  http.patch('/api/v1/members/me/nickname', () => {
    return HttpResponse.json({ data: { nickname: '차분한 수달' } });
  }),

  // 내가 올린 사연 개수 조회
  http.get('/api/v1/members/me/poll-counts', () => {
    return HttpResponse.json({ data: { pollCount: 3 } });
  }),

  // 회원 탈퇴
  http.delete('/api/v1/members/me', () => {
    return new HttpResponse(null, { status: 204 });
  }),
];
