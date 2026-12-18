import assert from 'node:assert/strict';
import test from 'node:test';

// Node의 테스트 파일별 프로세스에서 CI와 같은 빌드 조건을 만든다.
delete process.env.BACKEND_INTERNAL_URL;
delete process.env.NEXT_PUBLIC_SITE_URL;
const { getServerEnv } = await import('../src/env.server.ts');

test('서버 모듈을 먼저 읽을 수 있고 실제 요청 시 누락된 주소를 거부한다', () => {
  assert.throws(() => getServerEnv(), /BACKEND_INTERNAL_URL/);
});

test('배포된 서버는 같은 도메인의 공개 API를 사용한다', () => {
  process.env.BACKEND_INTERNAL_URL = 'http://localhost:8080';
  for (const site of ['https://dev.judgevs.com', 'https://judgevs.com']) {
    process.env.NEXT_PUBLIC_SITE_URL = site;
    assert.equal(getServerEnv().BACKEND_INTERNAL_URL, site);
  }
});

test('그 밖의 주소는 BACKEND_INTERNAL_URL을 그대로 쓴다', () => {
  for (const site of ['http://localhost:3000', 'https://judgevs.com.example', '']) {
    process.env.NEXT_PUBLIC_SITE_URL = site;
    assert.equal(getServerEnv().BACKEND_INTERNAL_URL, 'http://localhost:8080');
  }
});
