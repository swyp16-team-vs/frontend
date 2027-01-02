// 새 사연의 초안과 등록 요청. Node 테스트가 바로 읽도록 다른 파일에서는 타입만 가져온다.
import { z } from 'zod';
import type { EditForm, EditPollRequest, ReasonSlot } from './edit';

export function blankForm(): EditForm {
  return {
    title: '',
    category: null,
    judgeType: null,
    duration: 'HOURS_24',
    optionA: '',
    optionB: '',
    body: '',
  };
}

export function isBlank(form: EditForm) {
  return (
    !form.category &&
    !form.judgeType &&
    ![form.title, form.optionA, form.optionB, form.body].some((value) => value.trim())
  );
}

export type CreatePollRequest = Required<EditPollRequest>;

export function createRequest(
  form: EditForm,
  reasonOptions: CreatePollRequest['reasonOptions'],
): CreatePollRequest {
  const { category, judgeType, duration } = form;
  if (!category || !judgeType || !duration) throw new Error('Incomplete story');
  return {
    title: form.title.trim(),
    category,
    judgeType,
    duration,
    optionA: form.optionA.trim(),
    optionB: form.optionB.trim(),
    body: form.body.trim(),
    reasonOptions,
  };
}

// 응답을 못 받고 다시 보내도 두 번 등록되지 않게, 내용이 같으면 같은 키를 쓴다.
export type SentRequest = { key: string; body: string };
export function requestFor(
  previous: SentRequest | null,
  request: CreatePollRequest,
  uuid: () => string,
): SentRequest {
  const body = JSON.stringify(request);
  return previous?.body === body ? previous : { key: uuid(), body };
}

const composerSchema = z.object({
  form: z.object({
    title: z.string(),
    category: z
      .enum(['FRIEND', 'LOVE', 'FAMILY', 'SCHOOL', 'WORK', 'DAILY', 'HOBBY', 'HUMOR', 'ETC'])
      .nullable(),
    judgeType: z.enum(['BINARY', 'SCALE']).nullable(),
    duration: z.enum(['HOURS_3', 'HOURS_6', 'HOURS_12', 'HOURS_24', 'DAYS_3', 'WEEK_1']),
    optionA: z.string(),
    optionB: z.string(),
    body: z.string(),
  }),
  slots: z
    .array(
      z.object({
        side: z.enum(['A', 'B', 'COMMON']),
        body: z.string(),
        ai: z.string().nullable(),
      }),
    )
    .max(6),
  // 이유를 만들 때 쓴 내용. 지금 내용과 같으면 AI를 다시 부르지 않는다.
  generatedFor: z.string(),
  // AI가 만든 제목. 지금 제목과 같으면 작성자가 고치지 않은 것이다. 예전 초안에는 없다.
  aiTitle: z.string().default(''),
  request: z.object({ key: z.string(), body: z.string() }).nullable(),
});
export type ComposerDraft = {
  form: EditForm;
  slots: ReasonSlot[];
  generatedFor: string;
  aiTitle: string;
  request: SentRequest | null;
};

export const draftText = (draft: ComposerDraft) => JSON.stringify(draft);

export function restoreComposer(raw: string | null): ComposerDraft | null {
  if (!raw) return null;
  try {
    const draft = composerSchema.safeParse(JSON.parse(raw)).data;
    return draft && !isBlank(draft.form) ? draft : null;
  } catch {
    return null;
  }
}
