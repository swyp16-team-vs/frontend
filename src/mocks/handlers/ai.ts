import { http, HttpResponse } from 'msw';
import { requestSchema } from '@/api/ai/reasons';
const reasons = {
  A: ['처음 약속을 지켜야 해요', '미리 준비할 수 있었어요', '책임을 나누는 게 좋아요'],
  B: ['상황이 달라졌어요', '서로 부담이 적어요', '다른 방법도 있어요'],
  COMMON: [
    '처음 약속',
    '상황의 변화',
    '대화의 부족',
    '서로의 책임',
    '상대방에 대한 배려',
    '결과에 미친 영향',
  ],
};
export const aiHandlers = [
  http.post('/api/v1/ai/reason-suggestions', async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    if (body.scope === 'ITEM')
      return HttpResponse.json({
        data: {
          reasonOptions: [{ side: body.side, body: '새로 만든 이유예요' }],
          remainingToday: 13,
        },
      });
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) return HttpResponse.json({ code: 'INVALID_REQUEST' }, { status: 400 });
    // 제목에 「AI한도」·「AI실패」를 넣어 직접 적는 화면을 재현한다.
    if (parsed.data.title.includes('AI한도'))
      return HttpResponse.json({ code: 'AI_DAILY_LIMIT_EXCEEDED' }, { status: 429 });
    if (parsed.data.title.includes('AI실패'))
      return HttpResponse.json({ code: 'AI_GENERATION_FAILED' }, { status: 502 });
    const groups =
      parsed.data.judgeType === 'SCALE' ? (['COMMON'] as const) : (['A', 'B'] as const);
    return HttpResponse.json({
      data: {
        reasonOptions: groups.flatMap((side) => reasons[side].map((body) => ({ side, body }))),
        remainingToday: 14,
      },
    });
  }),
];
