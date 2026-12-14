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
for (const path of ['/', '/?category=FRIEND']) {
  const html = await (await read(path)).text();
  if (
    !html.includes('aria-label="사연 카테고리"') ||
    (!(
      html.includes('aria-label="예시 사연"') && html.includes('/polls/new?practice=1&amp;case=')
    ) &&
      !html.includes('이 카테고리에 사연이 없어요.') &&
      !html.includes('class="poll-browse-card ')) ||
    html.includes('사연을 불러오지 못했어요.')
  ) {
    throw new Error(path + ' 피드 결과 확인 실패');
  }
}
console.log('dev 상태·목록 API·전체/우정 피드 확인 완료. 전체 사연 수', meta.totalCount);
