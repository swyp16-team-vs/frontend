import test from 'node:test';
import assert from 'node:assert/strict';
import config from '../next.config.ts';

// 백엔드 KakaoAuthService가 받는 복귀 주소. 이 밖의 값은 로그인을 거절한다.
const RETURN_PATH = /^(?:\/|\/polls(?:\/new|\/[A-Za-z0-9_-]+\/result)?)$/;

test('첫 판결 뒤 로그인하면 보던 사연의 결과로 돌아온다', async () => {
  const slug = 'jYuaCVXU5oPzL6Lk2f3Vfw';
  assert.match(`/polls/${slug}/result`, RETURN_PATH);
  const [rule] = await config.redirects();
  assert.equal(rule.source.replace(':slug', slug), `/polls/${slug}/result`);
  assert.equal(rule.destination.replace(':slug', slug), `/polls/${slug}?view=result`);
  assert.equal(rule.permanent, false);
});
