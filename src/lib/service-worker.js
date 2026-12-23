// 연결이 끊겼을 때 보여 줄 안내 화면 한 장만 저장한다. 사연·회원 정보와 API 응답은 저장하지 않는다.
// 이 파일에 문제가 생기면 지우지 말고, 저장본을 지우고 registration.unregister()를 부르는 내용으로 바꿔 배포한다.
// 파일만 지우면 이미 등록된 기기에는 예전 것이 남는다.

// offline.html을 고치면 이 값도 바꿔야 기기에 저장된 화면이 바뀐다. tests/pwa.test.mjs가 확인한다.
const VERSION = '1b69bf98';
const PREFIX = 'offline-';
const CACHE = PREFIX + VERSION;
const PAGE = '/offline.html';

self.addEventListener('install', (event) => {
  // 저장하지 못하면 설치가 실패하고, 화면은 서비스워커 없이 지금처럼 동작한다.
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(PAGE, { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// navigation preload는 켜지 않는다. 건드리지 않기로 한 카카오 로그인 이동까지 미리 요청할 수 있다.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  // 늘 서버를 먼저 부른다. 4xx·5xx도 서버의 응답이므로 그대로 보여 준다.
  event.respondWith(
    fetch(request).catch(async () => {
      const page = await caches.match(PAGE).catch(() => undefined);
      return page ?? Response.error();
    }),
  );
});
