import { pollListSchema } from '../src/api/poll/schema.ts';

async function read(path) {
  const response = await fetch(new URL(path, 'https://dev.judgevs.com'), {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (response.status !== 200) throw new Error(path + ' HTTP ' + response.status);
  return response;
}

await read('/healthz');
const { meta } = pollListSchema.parse(await (await read('/api/v1/polls?size=1')).json());
for (const path of ['/', '/?category=FRIEND', '/?open=1']) {
  const html = await (await read(path)).text();
  const listed = html.includes('class="service-card"') || html.includes('class="feed-empty"');
  if (
    !html.includes('aria-label="사연 카테고리"') ||
    !listed ||
    html.includes('사연을 불러오지 못했어요.') ||
    // 예전 체험판의 예시 사연이 다시 나오면 안 된다.
    html.includes('예시 사연')
  ) {
    throw new Error(path + ' 피드 결과 확인 실패');
  }
}
// 홈 화면에 설치하는 데 필요한 파일. 서비스워커를 보관하면 고친 내용이 늦게 반영된다.
const manifest = await (await read('/manifest.webmanifest')).json();
for (const { src } of manifest.icons) await read(src);
await read('/offline.html');
const worker = await read('/_next/static/service-worker/sw.js');
if (
  worker.headers.get('service-worker-allowed') !== '/' ||
  !worker.headers.get('cache-control')?.includes('no-store')
) {
  throw new Error('서비스워커 응답 헤더 확인 실패');
}
console.log(
  'dev 상태·목록 API·전체/우정/판결 가능 피드·앱 설치 파일 확인 완료. 전체 사연 수',
  meta.totalCount,
);
