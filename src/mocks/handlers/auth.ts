import { http, HttpResponse } from 'msw';

// 401 → refresh → retry 시나리오: 첫 호출만 401, 이후 200
let pingCallCount = 0;

// TODO: GET /api/v1/members/me 실제 엔드포인트 개발 완료 후 제거
export const authHandlers = [
  http.get('/api/v1/members/me', () => {
    return HttpResponse.json({
      data: { id: 'mock-001', nickname: '공정한 햄스터' },
    });
  }),

  http.post('/api/v1/auth/kakao/signup', () => {
    return HttpResponse.json(
      { data: { returnTo: '/', nickname: '공정한 햄스터' } },
      { status: 201 },
    );
  }),

  http.post('/api/v1/auth/logout', () => {
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('/api/v1/auth/refresh', () => {
    return new HttpResponse(null, { status: 204 });
  }),

  // dev 전용: 401 → refresh → retry 흐름 검증용
  http.get('/api/v1/_test/ping', () => {
    pingCallCount += 1;
    if (pingCallCount === 1) {
      return HttpResponse.json({ code: 'UNKNOWN' }, { status: 401 });
    }
    pingCallCount = 0; // 다음 테스트를 위해 리셋
    return HttpResponse.json({ data: 'pong' });
  }),
];
