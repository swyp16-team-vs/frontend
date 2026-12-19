// 등록 전 텍스트 검사의 요청과 응답. Node 테스트가 바로 읽도록 다른 파일에서는 타입만 가져온다.
import { z } from 'zod';
import type { EditForm } from '../poll/edit';

const FIELDS = ['title', 'optionA', 'optionB', 'body'] as const;

// 빈 칸은 서버가 받지 않는다.
export function textCheckRequest(form: EditForm) {
  return {
    texts: FIELDS.map((field) => ({ field, text: form[field].trim() })).filter(({ text }) => text),
  };
}
export type TextCheckRequest = ReturnType<typeof textCheckRequest>;

const responseSchema = z.object({
  data: z.object({
    results: z.array(z.object({ field: z.string(), profanityDetected: z.boolean() })),
  }),
});

// 욕설이 든 칸의 이름. 없으면 빈 배열이다.
export function profaneFields(value: unknown) {
  return responseSchema
    .parse(value)
    .data.results.filter(({ profanityDetected }) => profanityDetected)
    .map(({ field }) => field);
}
