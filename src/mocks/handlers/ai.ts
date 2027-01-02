import { http, HttpResponse } from 'msw';
import { requestSchema } from '@/api/ai/reasons';
const reasons = {
  // 첫 이유는 BE가 AI에 요청하는 상한(40자)에 가깝다.
  A: [
    '금액보다 결혼 직전까지 숨겼다는 점이 앞으로의 믿음을 흔들 수 있어요',
    '미리 준비할 수 있었어요',
    '책임을 나누는 게 좋아요',
  ],
  B: ['상황이 달라졌어요', '서로 부담이 적어요', '다른 방법도 있어요'],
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
    // 제목·A·B·설명에 「AI한도」·「AI실패」를 넣어 직접 적는 화면을 재현한다.
    const { title, optionA, optionB, body: story } = parsed.data;
    const text = [title, optionA, optionB, story].join(' ');
    if (text.includes('AI한도'))
      return HttpResponse.json({ code: 'AI_DAILY_LIMIT_EXCEEDED' }, { status: 429 });
    if (text.includes('AI실패'))
      return HttpResponse.json({ code: 'AI_GENERATION_FAILED' }, { status: 502 });
    return HttpResponse.json({
      data: {
        // BE처럼 제목을 비워 보냈을 때만 만든다.
        title: title ? null : `${optionA}, ${optionB} 중 나라면 어느 쪽일까?`,
        reasonOptions: (['A', 'B'] as const).flatMap((side) =>
          reasons[side].map((body) => ({ side, body })),
        ),
        remainingToday: 14,
      },
    });
  }),
];
