import { http, HttpResponse } from 'msw';

// 등록의 텍스트 검사와 같이 「차단」이 든 칸을 욕설로 본다. 「검사실패」는 서버 오류를 낸다.
export const moderationHandlers = [
  http.post('/api/v1/moderation/text-checks', async ({ request }) => {
    const { texts } = (await request.json()) as { texts: { field: string; text: string }[] };
    if (texts.some(({ text }) => text.includes('검사실패')))
      return HttpResponse.json({ code: 'COMMON_INTERNAL_ERROR' }, { status: 500 });
    const results = texts.map(({ field, text }) => ({
      field,
      profanityDetected: text.includes('차단'),
      privacyWarning: /01\d-?\d{4}-?\d{4}/.test(text),
    }));
    return HttpResponse.json({
      data: {
        passed: !results.some((r) => r.profanityDetected),
        privacyWarning: results.some((r) => r.privacyWarning),
        results,
      },
    });
  }),
];
