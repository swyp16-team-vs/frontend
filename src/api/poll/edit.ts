// 내 사연 수정 규칙. Node 테스트가 바로 읽도록 타입 외의 import를 두지 않는다.
import type { MyPollDetail, PollCategory } from './schema';

const HOUR = 3_600_000;

export const DURATIONS = [
  { value: 'HOURS_3', label: '3시간', hours: 3 },
  { value: 'HOURS_6', label: '6시간', hours: 6 },
  { value: 'HOURS_12', label: '12시간', hours: 12 },
  { value: 'HOURS_24', label: '24시간', hours: 24 },
  { value: 'DAYS_3', label: '3일', hours: 72 },
  { value: 'WEEK_1', label: '7일', hours: 168 },
] as const;
export type PollDuration = (typeof DURATIONS)[number]['value'];

export type ReasonSlot = {
  side: 'A' | 'B' | 'COMMON';
  body: string;
  // AI가 만든 원문. 그대로 쓰면 edited가 false다.
  ai: string | null;
};

export type EditForm = {
  title: string;
  // 새 사연은 카테고리와 판결 방식을 고르기 전이면 null이다.
  category: PollCategory | null;
  judgeType: 'BINARY' | 'SCALE' | null;
  // 응답에는 기한 선택지가 없어 등록·마감 시각으로 찾는다. 맞는 값이 없으면 null이다.
  duration: PollDuration | null;
  optionA: string;
  optionB: string;
  body: string;
};

export type EditPollRequest = {
  title?: string;
  category?: PollCategory;
  judgeType?: 'BINARY' | 'SCALE';
  duration?: PollDuration;
  optionA?: string;
  optionB?: string;
  body?: string;
  reasonOptions?: { side: ReasonSlot['side']; body: string; edited: boolean }[];
};

export function toEditForm(poll: MyPollDetail): EditForm {
  const span = Date.parse(poll.expiresAt) - Date.parse(poll.createdAt);
  const match = DURATIONS.find(({ hours }) => Math.abs(span - hours * HOUR) < 60_000);
  return {
    title: poll.title,
    category: poll.category,
    judgeType: poll.judgeType,
    duration: match?.value ?? null,
    optionA: poll.optionA,
    optionB: poll.optionB,
    body: poll.body,
  };
}

// 기한은 저장한 때가 아니라 처음 올린 때부터 센다.
export function durationPassed(createdAt: string, hours: number, now: number) {
  return Date.parse(createdAt) + hours * HOUR <= now;
}

// 서버처럼 공백과 줄바꿈만 다른 문구는 바뀌지 않은 것으로 본다.
const normalize = (value: string) => value.replace(/\s+/g, ' ').trim();

export function editChanges(before: EditForm, after: EditForm) {
  const content: EditPollRequest = {};
  for (const key of ['title', 'optionA', 'optionB', 'body'] as const)
    if (normalize(before[key]) !== normalize(after[key])) content[key] = after[key].trim();
  if (after.judgeType && before.judgeType !== after.judgeType) content.judgeType = after.judgeType;

  const rest: EditPollRequest = {};
  if (after.category && before.category !== after.category) rest.category = after.category;
  if (after.duration && before.duration !== after.duration) rest.duration = after.duration;

  return {
    patch: { ...content, ...rest },
    // 내용이 바뀌면 이유 선택지와 AI 판결을 새로 만든다.
    contentChanged: Object.keys(content).length > 0,
    changed: Object.keys(content).length + Object.keys(rest).length > 0,
  };
}

// 서버처럼 이모지도 한 글자로 센다.
export const textSize = (value: string) => Array.from(value.trim()).length;
const size = textSize;

// 직접 쓴 이유와 AI가 만든 이유 모두 BE의 저장 상한을 따른다. AI에는 BE가 40자 이내로 요청한다.
export const REASON_MAX = 100;

const validTitle = (title: string) => size(title) >= 2 && size(title) <= 100;
const ownTitle = (title: string, aiTitle: string) => !!title.trim() && title.trim() !== aiTitle;

// AI에 보낼 제목. 비우면 AI가 제목도 만든다. 작성자가 직접 쓴 제목만 보내 그대로 지킨다.
export const titleForAi = (title: string, aiTitle: string) =>
  ownTitle(title, aiTitle) && validTitle(title) ? title.trim() : undefined;

// AI 제목을 받은 뒤의 제목. 작성자가 쓰던 제목은 덮어쓰지 않는다.
export const titleAfterAi = (title: string, aiTitle: string, made: string | null) =>
  made && !ownTitle(title, aiTitle) ? made : title;

export type EditErrors = {
  title?: string;
  category?: string;
  judgeType?: string;
  options?: string;
  body?: string;
};

export function editErrors(form: EditForm): EditErrors {
  const errors: EditErrors = {};
  if (!size(form.title)) errors.title = '제목을 적어 주세요';
  else if (size(form.title) < 2) errors.title = '제목을 두 글자 이상 적어 주세요';
  else if (size(form.title) > 100) errors.title = '제목은 100자까지 적을 수 있어요';
  if (!form.category) errors.category = '카테고리를 골라 주세요';
  if (!form.judgeType) errors.judgeType = '판결 방식을 골라 주세요';
  if (!size(form.optionA) || !size(form.optionB)) errors.options = 'A·B를 모두 적어 주세요';
  else if (size(form.optionA) > 100 || size(form.optionB) > 100)
    errors.options = 'A와 B는 각각 100자까지 적을 수 있어요';
  else if (normalize(form.optionA) === normalize(form.optionB))
    errors.options = 'A와 B를 다르게 적어 주세요';
  if (size(form.body) > 3000) errors.body = '설명은 3,000자까지 적을 수 있어요';
  return errors;
}

// 서버가 거절한 칸. 이유는 slots의 위치로 적는다. 값을 고치면 오류를 지우도록 거절된 값도 함께 둔다.
type RejectedField = 'title' | 'optionA' | 'optionB' | 'body' | 'duration' | number;
export type Rejected = { field: RejectedField; value: string | null };

const STORY_FIELDS = ['title', 'optionA', 'optionB', 'body', 'duration'] as const;

const valueOf = (field: RejectedField, form: EditForm, slots: ReasonSlot[]) =>
  typeof field === 'number' ? (slots[field]?.body.trim() ?? null) : form[field];

export function rejectedFields(names: string[], form: EditForm, slots: ReasonSlot[]): Rejected[] {
  // 빈 이유는 보내지 않으므로 서버가 센 순서를 화면의 칸으로 되돌린다.
  const sent = slots.flatMap((slot, i) => (slot.body.trim() ? [i] : []));
  return names.flatMap((name) => {
    const index = /^reasonOptions\[(\d+)\]/.exec(name)?.[1];
    const field =
      index === undefined ? STORY_FIELDS.find((key) => key === name) : sent[Number(index)];
    return field === undefined ? [] : [{ field, value: valueOf(field, form, slots) }];
  });
}

export function stillRejected(rejected: Rejected[], form: EditForm, slots: ReasonSlot[]) {
  return rejected
    .filter(({ field, value }) => valueOf(field, form, slots) === value)
    .map(({ field }) => field);
}

// 「바다를」「산을」. 한글로 끝나지 않으면 둘 다 적는다.
export function withObject(word: string) {
  const code = (word.at(-1)?.charCodeAt(0) ?? 0) - 0xac00;
  if (code < 0 || code > 11_171) return word + '을(를)';
  return word + (code % 28 ? '을' : '를');
}

// 지운 칸은 보내지 않는다. 「기타」는 서버가 붙인다.
export function reasonPayload(slots: ReasonSlot[]) {
  return slots
    .map(({ side, body, ai }) => ({ side, body: body.trim(), edited: body.trim() !== ai }))
    .filter(({ body }) => body);
}

export function blankReasons(): ReasonSlot[] {
  return (['A', 'A', 'A', 'B', 'B', 'B'] as const).map((side) => ({ side, body: '', ai: null }));
}

// 전화번호·주민등록번호·이메일 형식. 저장은 막지 않고 알려 주기만 한다.
const PRIVATE = [
  /01[016789][- ]?\d{3,4}[- ]?\d{4}/,
  /\d{6}[- ]?[1-4]\d{6}/,
  /[\w.-]+@[A-Za-z0-9.-]+\.[A-Za-z]+/,
];
export function hasPrivateInfo(texts: string[]) {
  return texts.some((text) => PRIVATE.some((pattern) => pattern.test(text)));
}
