import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {
  APP_BACKGROUND,
  appName,
  installDevice,
  shareMenu,
  shouldOfferInstall,
} from '../src/lib/pwa.ts';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const source = read('src/lib/service-worker.js');
const page = read('public/offline.html');
const tokens = read('tokens/tokens.css');

const ORIGIN = 'https://judgevs.com';

// 서비스워커를 브라우저 없이 실행한다.
function startWorker({ stored = {}, network, addFails = false } = {}) {
  const handlers = {};
  const cacheNames = new Map(Object.entries(stored));
  const calls = { claimed: 0, skipped: 0 };
  const caches = {
    open: async (name) => ({
      add: async (request) => {
        if (addFails) throw new Error('QuotaExceededError');
        cacheNames.set(name, request.url);
      },
    }),
    keys: async () => [...cacheNames.keys()],
    delete: async (name) => cacheNames.delete(name),
    match: async (path) => ([...cacheNames.values()].includes(path) ? 'offline page' : undefined),
  };
  vm.runInNewContext(source, {
    self: {
      addEventListener: (type, handler) => (handlers[type] = handler),
      location: { origin: ORIGIN },
      skipWaiting: async () => void calls.skipped++,
      clients: { claim: async () => void calls.claimed++ },
    },
    caches,
    fetch: network,
    URL,
    Request: class {
      constructor(url) {
        this.url = url;
      }
    },
    Response: { error: () => 'network error' },
  });
  return {
    calls,
    names: () => [...cacheNames.keys()],
    run: async (type) => {
      let waiting;
      handlers[type]({ waitUntil: (promise) => (waiting = promise) });
      await waiting;
    },
    // 처리하지 않고 브라우저에 맡기면 undefined다.
    navigate: (path, request = {}) => {
      let answer;
      handlers.fetch({
        request: { mode: 'navigate', method: 'GET', url: new URL(path, ORIGIN).href, ...request },
        respondWith: (promise) => (answer = promise),
      });
      return answer;
    },
  };
}
const offline = async () => {
  throw new TypeError('Failed to fetch');
};

test('연결이 끊긴 채 화면을 열면 저장해 둔 안내를 보여 준다', async () => {
  const worker = startWorker({ network: offline });
  await worker.run('install');
  assert.equal(await worker.navigate('/polls/abc'), 'offline page');
});

test('서버가 답하면 오류 응답도 그대로 보여 준다', async () => {
  for (const status of [200, 404, 500, 503]) {
    const worker = startWorker({ network: async () => ({ status }) });
    await worker.run('install');
    assert.equal((await worker.navigate('/')).status, status);
  }
});

test('API, 카카오 로그인, 다른 도메인, 화면 이동이 아닌 요청은 건드리지 않는다', () => {
  const worker = startWorker({ network: offline });
  assert.equal(worker.navigate('/api/v1/auth/kakao/start?returnTo=/polls/new'), undefined);
  assert.equal(worker.navigate('https://kauth.kakao.com/oauth/authorize'), undefined);
  assert.equal(worker.navigate('/', { method: 'POST' }), undefined);
  for (const mode of ['cors', 'no-cors', 'same-origin'])
    assert.equal(worker.navigate('/api/v1/polls', { mode }), undefined);
});

test('안내 화면이 지워졌으면 브라우저의 기본 오류로 돌아간다', async () => {
  assert.equal(await startWorker({ network: offline }).navigate('/'), 'network error');
});

test('안내 화면을 저장하지 못하면 설치하지 않는다', async () => {
  const worker = startWorker({ network: offline, addFails: true });
  await assert.rejects(worker.run('install'));
  assert.equal(worker.calls.skipped, 0);
});

test('새 버전은 예전 안내 화면만 지우고 다른 저장본은 남긴다', async () => {
  const worker = startWorker({
    network: offline,
    stored: { 'offline-old': '/offline.html', other: '/x' },
  });
  await worker.run('install');
  await worker.run('activate');
  assert.equal(worker.names().includes('offline-old'), false);
  assert.equal(worker.names().includes('other'), true);
  assert.equal(worker.names().length, 2);
  assert.equal(worker.calls.claimed, 1);
});

test('offline.html을 고치면 서비스워커의 VERSION도 바꾼다', () => {
  const version = createHash('sha256').update(page).digest('hex').slice(0, 8);
  assert.equal(source.match(/VERSION = '(\w+)'/)[1], version);
});

test('안내 화면은 다른 파일을 부르지 않는다', () => {
  assert.doesNotMatch(page, /<(link|img)\b|\bsrc=|url\(|@import/);
});

test('앱과 안내 화면의 색은 디자인 토큰과 같다', () => {
  const themes = (css) => {
    const start = css.search(/\[data-theme='dark'\] \{/);
    return [css.slice(0, start), css.slice(start)];
  };
  const value = (css, name) => css.match(new RegExp(name + ':\\s*([^;]+);'))?.[1];
  const [light, dark] = themes(tokens);
  assert.equal(APP_BACKGROUND.light, value(light, '--color-bg-arena'));
  assert.equal(APP_BACKGROUND.dark, value(dark, '--color-bg-arena'));
  const pages = themes(page);
  [light, dark].forEach((css, i) => {
    const names = [...pages[i].matchAll(/(--color-[\w-]+):/g)].map(([, name]) => name);
    assert.ok(names.length > 4);
    for (const name of names) assert.equal(value(pages[i], name), value(css, name), name);
  });
});

test('개발 서버의 앱은 이름으로 구별한다', () => {
  assert.equal(appName('https://judgevs.com'), '몇대몇');
  assert.equal(appName('https://dev.judgevs.com'), '몇대몇 DEV');
  assert.equal(appName('http://localhost:3000'), '몇대몇 DEV');
});

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';
test('기기와 앱 안의 브라우저를 구별한다', () => {
  const cases = [
    [IPHONE + ' Version/26.0 Mobile/15E148 Safari/604.1', 5, 'ios'],
    [IPHONE + ' CriOS/143.0 Mobile/15E148 Safari/604.1', 5, 'ios'],
    [IPHONE + ' Mobile/15E148 KAKAOTALK 26.1.0', 5, 'in-app'],
    [IPHONE + ' Mobile/15E148', 5, 'in-app'],
    [IPHONE + ' Mobile/15E148 Instagram 400.0', 5, 'in-app'],
    [MAC + ' Version/26.0 Safari/605.1.15', 5, 'ios'],
    [MAC + ' Version/26.0 Safari/605.1.15', 0, 'desktop'],
    [ANDROID + ' Chrome/143.0.0.0 Mobile Safari/537.36', 5, 'android'],
    [ANDROID + ' SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36', 5, 'android'],
    [
      ANDROID.replace('; K', '; SM-S921N; wv') + ' Chrome/143 Mobile Safari/537.36 KAKAOTALK',
      5,
      'in-app',
    ],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0 Safari/537.36', 10, 'desktop'],
  ];
  for (const [agent, touch, expected] of cases)
    assert.equal(installDevice(agent, touch), expected, agent);
});

test('아이폰은 Safari 버전에 맞는 공유 버튼 위치를 안내한다', () => {
  const safari = (version, device = 'iPhone; CPU iPhone OS 18_7 like Mac OS X') =>
    `Mozilla/5.0 (${device}) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${version} Mobile/15E148 Safari/604.1`;
  assert.equal(shareMenu(safari('27.2')), 'page-menu');
  assert.equal(shareMenu(safari('26.5')), 'more');
  assert.equal(shareMenu(safari('18.7')), 'toolbar');
  assert.equal(shareMenu(safari('27.0', 'iPad; CPU OS 18_7 like Mac OS X')), 'other');
  assert.equal(shareMenu(safari('27.0').replace('Version/27.0', 'CriOS/150.0.0.0')), 'other');
});

test('피드에서는 정한 조건을 모두 만족할 때만 설치를 권한다', () => {
  const android = {
    device: 'android',
    installed: false,
    promptable: true,
    member: false,
    votes: 3,
    closed: false,
    quiet: false,
  };
  const ios = { ...android, device: 'ios', promptable: false, member: true };
  assert.equal(shouldOfferInstall(android), true);
  assert.equal(shouldOfferInstall(ios), true);
  assert.equal(shouldOfferInstall({ ...android, promptable: false }), false);
  assert.equal(shouldOfferInstall({ ...ios, member: false }), false);
  for (const change of [{ installed: true }, { votes: 2 }, { closed: true }, { quiet: true }])
    for (const base of [android, ios])
      assert.equal(shouldOfferInstall({ ...base, ...change }), false);
  for (const device of ['in-app', 'desktop'])
    assert.equal(shouldOfferInstall({ ...android, device, member: true }), false);
});
