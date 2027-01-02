'use client';

import { useEffect, useRef, useState } from 'react';
import { suggestReason, suggestReasons } from '@/api/ai/api';
import { reasonItemRequest, requestSchema } from '@/api/ai/reasons';
import { ApiError } from '@/api/error';
import { findProfanity } from '@/api/moderation/api';
import { textCheckRequest } from '@/api/moderation/text-check';
import {
  blankReasons,
  editErrors,
  REASON_MAX,
  rejectedFields,
  stillRejected,
  textSize,
  titleAfterAi,
  titleForAi,
  type EditForm,
  type ReasonSlot,
  type Rejected,
} from '@/api/poll/edit';
import { useToast } from '../../ui/toast';
import type { FormErrors } from './fields';

const AI_TIMEOUT_MS = 30_000;
const CHECK_TIMEOUT_MS = 5_000;
const DURATION_PASSED = '이미 지난 기한이에요. 더 긴 기한을 골라 주세요';

// 서버가 문제 있는 칸을 알려 줬을 때 그 칸 아래에 보여 줄 문구.
function fieldError(code: string) {
  if (code === 'MODERATION_PROFANITY_DETECTED')
    return '욕설이나 혐오 표현이 들어 있어요. 고쳐 주세요';
  if (code === 'MODERATION_MEANINGLESS_CONTENT')
    return '내용을 이해하기 어려워요. 조금 더 자세히 적어 주세요';
  return '이 내용은 저장할 수 없어요. 다시 확인해 주세요';
}

// 짧은 시간에 많이 눌러 막힌 것(같은 429)은 잠시 뒤 다시 만들 수 있다.
const overLimit = (error: unknown) =>
  error instanceof ApiError && error.code === 'AI_DAILY_LIMIT_EXCEEDED';

export type AiState = 'ready' | 'limit' | 'failed';
export type EditorStart = {
  form: EditForm;
  slots: ReasonSlot[];
  generatedFor: string;
  aiTitle?: string;
};

// 사연 올리기와 고치기가 함께 쓰는 1·2단계 상태와 AI 이유 만들기.
export function useStoryEditor({
  start,
  titleByAi = false,
  needsReasons,
  beforeGenerate,
  explain,
}: {
  start: () => EditorStart;
  // 새 사연은 제목도 AI가 만들어 2단계에서 확인한다. 고치기는 이미 있는 제목을 1단계에서 고친다.
  titleByAi?: boolean;
  // 이 내용으로 이유를 새로 만들어야 하는지. 고치기에서 기한만 바꾸면 false다.
  needsReasons: (form: EditForm) => boolean;
  // AI 횟수를 쓰기 전에 확인할 것. false면 멈춘다.
  beforeGenerate?: (signal: AbortSignal) => Promise<boolean>;
  explain: (error: unknown) => string;
}) {
  const [initial] = useState(start);
  const [form, setForm] = useState(initial.form);
  const [step, setStep] = useState<'form' | 'loading' | 'reasons'>('form');
  const [tried, setTried] = useState<'form' | 'reasons' | null>(null);
  const [slots, setSlots] = useState(initial.slots);
  // 이유를 만들 때 쓴 내용. 그대로면 「이전」에 다녀와도 고친 이유를 지키고 AI를 다시 부르지 않는다.
  const [generatedFor, setGeneratedFor] = useState(initial.generatedFor);
  const [aiTitle, setAiTitle] = useState(initial.aiTitle ?? '');
  const [ai, setAi] = useState<AiState>('ready');
  const [busy, setBusy] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState('');
  const [rejected, setRejected] = useState<{ fields: Rejected[]; message: string }>({
    fields: [],
    message: '',
  });
  const [showToast, toast] = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);
  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    scrollRef.current?.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const contentKey = (form: EditForm) =>
    JSON.stringify([
      titleByAi ? null : form.title,
      form.judgeType,
      form.optionA,
      form.optionB,
      form.body,
    ]);
  const contentChanged = needsReasons(form);
  const denied = stillRejected(rejected.fields, form, slots);
  const formErrors = (checked: typeof tried): FormErrors => {
    const own = checked ? editErrors(form) : {};
    const message = (field: (typeof denied)[number]) =>
      denied.includes(field) ? rejected.message : undefined;
    const sideA = message('optionA');
    const sideB = message('optionB');
    // 새 사연의 제목은 2단계에만 있다. 등록을 누르기 전에는 비어 있어도 오류로 보이지 않는다.
    const titleError = (error?: string) =>
      titleByAi && step !== 'reasons' ? undefined : (error ?? message('title'));
    return {
      ...own,
      title: titleError(checked === 'reasons' || !titleByAi ? own.title : undefined),
      body: own.body ?? message('body'),
      options: own.options ?? sideA ?? sideB,
      side: own.options || (sideA && sideB) ? undefined : sideA ? 'A' : 'B',
      duration: message('duration'),
    };
  };
  const errors = formErrors(tried);
  const reasonError = (index: number) =>
    textSize(slots[index].body) > REASON_MAX
      ? `이유는 ${REASON_MAX}자까지 적을 수 있어요`
      : denied.includes(index)
        ? rejected.message
        : undefined;

  function focusInvalid() {
    requestAnimationFrame(() =>
      scrollRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')
        ?.focus(),
    );
  }

  // 서버가 거절한 칸을 표시하고 그 칸이 있는 단계를 연다. 칸을 모르면 false다.
  function reject(error: unknown) {
    if (!(error instanceof ApiError) || error.status !== 400) return false;
    const passed = error.code === 'POLL_DURATION_ALREADY_PASSED';
    const names = passed ? ['duration'] : error.errors.map(({ field }) => field);
    const fields = rejectedFields(names, form, slots);
    if (!fields.length) return false;
    setRejected({ fields, message: passed ? DURATION_PASSED : fieldError(error.code) });
    // 이유, 새 사연의 제목, 정도형의 답은 2단계에서 고치고 나머지는 1단계에서 고친다.
    const here = fields.every(
      ({ field }) =>
        typeof field === 'number' ||
        (titleByAi && field === 'title') ||
        (form.judgeType === 'SCALE' && (field === 'optionA' || field === 'optionB')),
    );
    setStep(contentChanged && here && step !== 'form' ? 'reasons' : 'form');
    return true;
  }
  // 확인창이 닫히며 초점을 돌려준 다음에 거절된 칸으로 옮긴다.
  useEffect(() => {
    if (!rejected.fields.length) return;
    const timer = setTimeout(focusInvalid, 0);
    return () => clearTimeout(timer);
  }, [rejected]);

  const signal = (timeout = AI_TIMEOUT_MS) => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    return {
      own: controller.signal,
      timed: AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)]),
    };
  };
  const aiRequest = () =>
    requestSchema.parse({
      title: titleByAi ? titleForAi(form.title, aiTitle) : form.title,
      category: form.category ?? undefined,
      optionA: form.optionA,
      optionB: form.optionB,
      judgeType: form.judgeType,
      body: form.body,
      scope: 'ALL',
    });

  // AI를 부르거나 로그인하러 가기 전에 욕설을 먼저 찾는다. 걸리면 그 칸에 표시하고 false다.
  // 검사하지 못했으면 막지 않는다. 등록할 때 서버가 같은 검사를 다시 한다.
  async function passesTextCheck() {
    if (checking) return false;
    const { own, timed } = signal(CHECK_TIMEOUT_MS);
    setChecking(true);
    try {
      // 1단계에서는 아직 보이지 않는 제목을 검사하지 않는다.
      const shown = titleByAi && step === 'form' ? { ...form, title: '' } : form;
      const fields = await findProfanity(textCheckRequest(shown), timed);
      if (own.aborted) return false;
      if (!fields.length) return true;
      return !reject(
        new ApiError(
          400,
          'MODERATION_PROFANITY_DETECTED',
          undefined,
          fields.map((field) => ({ field })),
        ),
      );
    } catch {
      return !own.aborted;
    } finally {
      setChecking(false);
    }
  }

  async function generate() {
    const { own, timed } = signal();
    setStep('loading');
    setProblem('');
    try {
      if (beforeGenerate && !(await beforeGenerate(own))) return;
      if (own.aborted) return;
      const { reasons, title } = await suggestReasons(aiRequest(), timed);
      if (own.aborted) return;
      if (titleByAi && title) {
        setForm((current) => ({ ...current, title: titleAfterAi(current.title, aiTitle, title) }));
        setAiTitle(title);
      }
      setSlots(
        (['A', 'B'] as const).flatMap((side) =>
          reasons[side].map((body) => ({ side, body, ai: body })),
        ),
      );
      setAi('ready');
    } catch (error) {
      if (own.aborted) return;
      if (error instanceof ApiError && (error.status === 401 || error.status === 404)) {
        setStep('form');
        setProblem(explain(error));
        return;
      }
      if (error instanceof ApiError && error.status === 400) {
        if (!reject(error)) {
          setStep('form');
          setProblem('내용을 다시 확인해 주세요.');
        }
        return;
      }
      // 이미 적은 이유가 있으면 지우지 않고 고쳐 쓰게 한다.
      // 예전 정도형 초안의 공통 이유는 양자택일에 쓸 수 없다.
      setSlots((list) =>
        list.some(
          ({ side, body }) => (side !== 'COMMON' || form.judgeType === 'SCALE') && body.trim(),
        )
          ? list
          : blankReasons(),
      );
      setAi(overLimit(error) ? 'limit' : 'failed');
    }
    setGeneratedFor(contentKey(form));
    setStep('reasons');
  }

  function valid() {
    const checked = step === 'reasons' ? 'reasons' : 'form';
    setTried(checked);
    setProblem('');
    const found = { ...formErrors(checked), side: undefined };
    // 다시 만들면 바뀔 제목과 이유는 막지 않는다.
    if (titleByAi && stale) found.title = undefined;
    const reasonDenied =
      step === 'reasons' && !stale && slots.some((_, index) => reasonError(index));
    if (!Object.values(found).some(Boolean) && !reasonDenied) return true;
    focusInvalid();
    return false;
  }

  // 2단계에서 답을 바꾸면 이유도 그 답에 맞춰 새로 만든 뒤 저장한다.
  const stale = contentChanged && ai !== 'limit' && generatedFor !== contentKey(form);
  // 1단계에서 넘어간다. 이유를 만들 때와 내용이 같으면 AI를 다시 부르지 않는다.
  function openReasons() {
    if (generatedFor === contentKey(form)) setStep('reasons');
    else void generate();
  }

  async function regenerate(index: number) {
    if (busy !== null) return;
    // 서버는 이유 하나를 다시 만들 때 제목을 꼭 받는다.
    if (editErrors(form).title) {
      showToast('제목을 먼저 확인해 주세요');
      return;
    }
    const { own, timed } = signal();
    setBusy(index);
    try {
      const kept = slots
        .filter((slot, i) => i !== index && slot.body.trim())
        .map(({ side, body }) => ({ side, body: body.trim() }));
      const body = await suggestReason(
        reasonItemRequest({ ...aiRequest(), title: form.title.trim() }, slots[index].side, kept),
        timed,
      );
      if (own.aborted) return;
      setSlots((list) => list.map((slot, i) => (i === index ? { ...slot, body, ai: body } : slot)));
      showToast('이유를 새로 만들었어요');
    } catch (error) {
      if (own.aborted) return;
      if (overLimit(error)) {
        setAi('limit');
        showToast('오늘은 AI 이유를 더 만들 수 없어요');
      } else showToast('이유를 만들지 못했어요. 다시 시도해 주세요');
    } finally {
      if (!own.aborted) setBusy(null);
    }
  }

  return {
    form,
    update: (change: Partial<EditForm>) => setForm((current) => ({ ...current, ...change })),
    step,
    setStep,
    slots,
    changeReason: (index: number, body: string) =>
      setSlots((list) => list.map((slot, i) => (i === index ? { ...slot, body } : slot))),
    generatedFor,
    aiTitle,
    titleByAi,
    ai,
    busy,
    checking,
    stale,
    problem,
    setProblem,
    errors,
    reasonError,
    valid,
    reject,
    passesTextCheck,
    generate,
    openReasons,
    regenerate,
    showToast,
    toast,
    scrollRef,
    headingRef,
  };
}
export type StoryEditor = ReturnType<typeof useStoryEditor>;
