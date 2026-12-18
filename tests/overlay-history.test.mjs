import test from 'node:test';
import assert from 'node:assert/strict';
import { createOverlayHistory } from '../src/components/ui/overlay-history.ts';

// 브라우저처럼 go()는 나중에 끝나고, popstate는 등록한 순서대로 받는다.
function browser(start = [{ url: '/', state: null }]) {
  const entries = start.map(({ url, state }) => ({ url: 'http://x' + url, state }));
  let at = entries.length - 1;
  const listeners = [];
  const location = {
    get href() {
      return entries[at].url;
    },
  };
  const resolve = (url) => new URL(url ?? location.href, location.href).href;
  const history = {
    get state() {
      return entries[at].state;
    },
    pushState(state, _, url) {
      entries.splice(at + 1, Infinity, { url: resolve(url), state });
      at += 1;
    },
    replaceState(state, _, url) {
      entries[at] = { url: resolve(url), state };
    },
    go(delta) {
      setTimeout(() => {
        if (!entries[at + delta]) return;
        at += delta;
        let stopped = false;
        const event = { stopImmediatePropagation: () => (stopped = true) };
        for (const listener of listeners) if (!stopped) listener(event);
      }, 5);
    },
  };
  const router = [];
  const win = {
    history,
    location,
    navigator: { userActivation: { hasBeenActive: true } },
    addEventListener: (_, listener) => listeners.push(listener),
  };
  const overlays = createOverlayHistory(win);
  listeners.push(() => router.push(location.href));
  const path = (url) => url.replace('http://x', '');
  return {
    win,
    overlays,
    router,
    paths: () => entries.map(({ url }) => path(url)),
    here: () => [at, path(location.href)],
    async back() {
      history.go(-1);
      await settle();
    },
  };
}
const settle = () => new Promise((done) => setTimeout(done, 40));

function sheet(b, name, log, { stay = false } = {}) {
  const close = b.overlays.open(() => {
    log.push(name);
    if (!stay) close();
  });
  return close;
}

test('뒤로 가면 맨 위 창만 닫히고 페이지는 그대로다', async () => {
  const b = browser();
  const log = [];
  sheet(b, '결과', log);
  sheet(b, '의견', log);
  await settle();
  assert.deepEqual(b.here(), [1, '/']);
  await b.back();
  assert.deepEqual(log, ['의견']);
  assert.deepEqual(b.here(), [1, '/'], '남은 창을 위해 다시 앞으로 온다');
  await b.back();
  assert.deepEqual(log, ['의견', '결과']);
  assert.deepEqual(b.here(), [0, '/']);
  assert.deepEqual(b.router, [], '라우터는 이 이동을 모른다');
});

test('버튼으로 닫으면 쌓은 기록도 되돌린다', async () => {
  const b = browser([
    { url: '/a', state: null },
    { url: '/b', state: null },
  ]);
  const close = sheet(b, '시트', []);
  await settle();
  close();
  await settle();
  assert.deepEqual(b.here(), [1, '/b']);
  await b.back();
  assert.deepEqual(b.here(), [0, '/a'], '헛된 뒤로 가기가 없다');
  assert.deepEqual(b.router, ['http://x/a']);
});

test('저장 중이라 닫히지 않는 창은 뒤로 가도 남는다', async () => {
  const b = browser();
  const log = [];
  sheet(b, '저장', log, { stay: true });
  await settle();
  await b.back();
  await b.back();
  assert.deepEqual(log, ['저장', '저장']);
  assert.deepEqual(b.here(), [1, '/']);
});

test('창에서 다른 화면으로 가면 쌓은 기록 자리에 들어간다', async () => {
  const b = browser();
  const close = sheet(b, '필터', []);
  await settle();
  b.win.history.pushState({ __NA: true }, '', '/polls');
  close();
  await settle();
  assert.deepEqual(b.paths(), ['/', '/polls']);
  assert.deepEqual(b.here(), [1, '/polls']);
});

test('닫는 중에 이동해도 순서가 섞이지 않는다', async () => {
  const b = browser();
  const close = sheet(b, '필터', []);
  await settle();
  close();
  await new Promise((done) => setTimeout(done, 3));
  b.win.history.pushState({ __NA: true }, '', '/polls');
  await settle();
  assert.deepEqual(b.paths(), ['/', '/polls']);
  assert.deepEqual(b.here(), [1, '/polls']);
});

test('창이 바뀌기만 하면 기록은 하나다', async () => {
  const b = browser();
  const close = sheet(b, '메뉴', []);
  await settle();
  close();
  sheet(b, '신고', []);
  await settle();
  assert.deepEqual(b.here(), [1, '/']);
  assert.equal(b.paths().length, 2);
});

test('같은 주소를 다시 쓰는 라우터가 표시를 지우지 않는다', async () => {
  const b = browser();
  const log = [];
  sheet(b, '시트', log);
  await settle();
  b.win.history.replaceState({ __NA: true }, '', '/');
  await b.back();
  assert.deepEqual(log, ['시트']);
  assert.deepEqual(b.here(), [0, '/']);
});

test('창 없이 남은 기록으로 돌아오면 건너뛴다', async () => {
  const first = browser();
  sheet(first, '시트', []);
  await settle();
  const b = browser([
    { url: '/', state: null },
    { url: '/', state: first.win.history.state },
  ]);
  await settle();
  assert.deepEqual(b.here(), [0, '/']);
});

test('사용자가 열지 않은 창은 기록을 쌓지 않는다', async () => {
  const b = browser();
  b.win.navigator.userActivation.hasBeenActive = false;
  sheet(b, '공유 결과', []);
  await settle();
  assert.equal(b.paths().length, 1);
});
