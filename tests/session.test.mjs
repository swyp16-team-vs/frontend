import assert from 'node:assert/strict';
import test from 'node:test';
import { createSession } from '../src/api/session.ts';

const json = (status, body = {}) => Response.json(body, { status });
const issued = (accessToken) => json(200, { data: { accessToken } });

function setup(handle) {
  const calls = [];
  let queue = Promise.resolve();
  const session = createSession({
    send: async (path, init) => {
      const auth = new Headers(init.headers).get('Authorization');
      calls.push(auth ? path + ' ' + auth : path);
      return handle(path, auth, calls);
    },
    lock: (run) => (queue = queue.then(run, run)),
    fail: ({ status, body }) => Object.assign(new Error(body.code), { status }),
  });
  return { session, calls };
}

test('첫 요청 전에 토큰을 받고 Bearer로 보낸다', async () => {
  const { session, calls } = setup((path) => (path === '/auth/refresh' ? issued('a') : json(200)));
  await session.request('/members/me');
  await session.request('/polls/x');
  assert.deepEqual(calls, ['/auth/refresh', '/members/me Bearer a', '/polls/x Bearer a']);
});

test('동시에 요청해도 refresh는 한 번만 보낸다', async () => {
  const { session, calls } = setup((path) => (path === '/auth/refresh' ? issued('a') : json(200)));
  await Promise.all(['/a', '/b', '/c'].map((path) => session.request(path)));
  assert.equal(calls.filter((call) => call === '/auth/refresh').length, 1);
});

test('비회원은 토큰 없이 요청하고 다시 갱신하지 않는다', async () => {
  const { session, calls } = setup((path) =>
    path === '/auth/refresh' || path === '/members/me' ? json(401) : json(200),
  );
  await assert.rejects(session.request('/members/me'), { status: 401 });
  await session.request('/polls/x');
  assert.deepEqual(calls, ['/auth/refresh', '/members/me', '/polls/x']);
});

test('만료된 토큰은 갱신한 뒤 한 번만 다시 보낸다', async () => {
  let turn = 0;
  const { session, calls } = setup((path, auth) => {
    if (path === '/auth/refresh') return issued('t' + ++turn);
    return auth === 'Bearer t1' ? json(401) : json(200);
  });
  await Promise.all([session.request('/a'), session.request('/b')]);
  assert.equal(turn, 2);
  assert.equal(calls.filter((call) => call.endsWith('Bearer t2')).length, 2);

  const broken = setup((path) => (path === '/auth/refresh' ? issued('same') : json(401)));
  await assert.rejects(broken.session.request('/a'), { status: 401 });
  assert.equal(broken.calls.length, 4);
});

test('서버 오류는 비회원으로 바꾸지 않고 다음 요청에서 다시 확인한다', async () => {
  let down = true;
  const { session, calls } = setup((path) =>
    path === '/auth/refresh' ? (down ? json(503) : issued('a')) : json(200),
  );
  await assert.rejects(session.request('/polls/x/votes'), { status: 503 });
  assert.deepEqual(calls, ['/auth/refresh']);
  down = false;
  await session.request('/polls/x/votes');
  assert.equal(calls.at(-1), '/polls/x/votes Bearer a');
});

test('로그아웃은 갱신을 새로 시작하지 않는다', async () => {
  const { session, calls } = setup(() => new Response(null, { status: 204 }));
  await session.request('/auth/logout', { method: 'POST' });
  assert.deepEqual(calls, ['/auth/logout']);
});

test('다른 탭에서 계정을 바꾸면 기존 화면의 배지 처리를 새 계정으로 재시도하지 않는다', async () => {
  const token = (sub) =>
    'test.' + Buffer.from(JSON.stringify({ sub })).toString('base64url') + '.test';
  let member = '1';
  const { session, calls } = setup((path) =>
    path === '/auth/refresh' ? issued(token(member)) : json(401),
  );
  await assert.rejects(session.request('/rewards/me/badges/seen', { method: 'POST' }), {
    status: 401,
  });
  member = '2';
  await assert.rejects(session.request('/rewards/me/badges/toasts/claim', { method: 'POST' }), {
    message: 'ACCOUNT_CHANGED',
  });
  assert(!calls.some((call) => call.includes(token('2'))));
});
