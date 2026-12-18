'use client';

// Figma 04-08 수정 1단계 · 04-09 수정 2단계 · 04-10 수정 최종 확인.
// 「피드와 판결 화면에 보일 답」이 optionA·optionB다. BE에는 편마다 값이 하나뿐이라
// 시안의 「○○ 입장」(사람)은 받지 않고, 정도형도 1단계부터 답을 적는다.
import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, type RefObject, useEffect, useId, useRef, useState } from 'react';
import { suggestReason, suggestReasons } from '@/api/ai/api';
import { reasonItemRequest, requestSchema } from '@/api/ai/reasons';
import { ApiError } from '@/api/error';
import { queryKeys } from '@/api/keys';
import { useEditPoll } from '@/api/member/queries';
import {
  blankReasons,
  DURATIONS,
  durationPassed,
  editChanges,
  editErrors,
  hasPrivateInfo,
  reasonPayload,
  rejectedFields,
  stillRejected,
  toEditForm,
  type EditForm,
  type ReasonSlot,
  type Rejected,
} from '@/api/poll/edit';
import { getMyPoll } from '@/api/poll/manage';
import { categories, type MyPollDetail, type PollCategory } from '@/api/poll/schema';
import { TopicIcon } from '../poll/topic-icon';
import { Button } from '../ui/button';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { ModalOverlay } from '../ui/modal-overlay';
import { useToast } from '../ui/toast';
import './poll-editor.css';

const AI_TIMEOUT_MS = 30_000;
const EXAMPLES = [
  '예: 미리 정한 약속이 우선이에요',
  '예: 먼저 배려한 쪽이에요',
  '예: 의도는 나쁘지 않았어요',
  '예: 기준이 달랐을 뿐이에요',
  '예: 서로 말하지 않은 게 문제예요',
  '예: 상황상 어쩔 수 없었어요',
];

// 더는 고칠 수 없는 오류. 수정 화면을 닫고 시트로 돌아간다.
const BLOCKED: Record<string, string> = {
  POLL_HAS_VOTES: '그사이 판결이 시작돼서 고칠 수 없어요',
  POLL_ALREADY_CLOSED: '판결이 끝난 사연은 고칠 수 없어요',
  POLL_NOT_EDITABLE: '운영진이 검토 중인 사연이라 고칠 수 없어요',
  POLL_NOT_FOUND: '지금은 볼 수 없는 사연이에요',
  POLL_DELETED: '지운 사연이에요',
};

// 서버가 문제 있는 칸을 알려 줬을 때 그 칸 아래에 보여 줄 문구.
function fieldError(code: string) {
  if (code === 'MODERATION_PROFANITY_DETECTED')
    return '욕설이나 혐오 표현이 들어 있어요. 고쳐 주세요';
  if (code === 'MODERATION_MEANINGLESS_CONTENT')
    return '내용을 이해하기 어려워요. 조금 더 자세히 적어 주세요';
  return '이 내용은 저장할 수 없어요. 다시 확인해 주세요';
}
const DURATION_PASSED = '이미 지난 기한이에요. 더 긴 기한을 골라 주세요';

type FormErrors = ReturnType<typeof editErrors> & {
  duration?: string;
  // options 문구가 가리키는 편. 없으면 둘 다다.
  side?: 'A' | 'B';
};

function saveError(error: unknown) {
  if (!(error instanceof ApiError)) return '연결이 끊겼어요. 다시 시도해 주세요.';
  if (error.status === 401) return '로그인이 끝났어요. 다시 로그인해 주세요.';
  if (error.status === 429) return '요청이 많아요. 잠시 후 다시 시도해 주세요.';
  switch (error.code) {
    case 'MODERATION_PROFANITY_DETECTED':
      return '쓸 수 없는 표현이 있어요. 고친 뒤 다시 저장해 주세요.';
    case 'MODERATION_MEANINGLESS_CONTENT':
      return '내용을 이해하기 어려워요. 조금 더 자세히 적어 주세요.';
    default:
      return '저장하지 못했어요. 다시 시도해 주세요.';
  }
}

function blockedBy(poll: MyPollDetail) {
  if (poll.canEdit) return null;
  if (poll.voteCount > 0) return BLOCKED.POLL_HAS_VOTES;
  return poll.closed ? BLOCKED.POLL_ALREADY_CLOSED : BLOCKED.POLL_NOT_EDITABLE;
}

const contentKey = (form: EditForm) =>
  JSON.stringify([form.title, form.judgeType, form.optionA, form.optionB, form.body]);

function Field({
  label,
  labelFor,
  error,
  children,
}: {
  label: ReactNode;
  labelFor?: string;
  error?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div
      className="edit-field"
      role={labelFor ? undefined : 'group'}
      aria-labelledby={labelFor ? undefined : id}
    >
      {labelFor ? (
        <label className="edit-label" htmlFor={labelFor}>
          {label}
        </label>
      ) : (
        <span className="edit-label" id={id}>
          {label}
        </span>
      )}
      {children}
      {error && (
        <p className="edit-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function OptionInputs({
  form,
  errors,
  update,
}: {
  form: EditForm;
  errors: FormErrors;
  update: (patch: Partial<EditForm>) => void;
}) {
  const id = useId();
  const scale = form.judgeType === 'SCALE';
  const invalid = (side: 'A' | 'B') => !!errors.options && (errors.side ?? side) === side;
  return (
    <div className="edit-options">
      <label htmlFor={id + 'A'} data-side="A">
        A
      </label>
      <input
        id={id + 'A'}
        className="edit-input"
        data-side="A"
        value={form.optionA}
        placeholder={scale ? '예: 눈치 봐야 한다' : '예: 짜장면'}
        aria-invalid={invalid('A')}
        onChange={(e) => update({ optionA: e.target.value })}
      />
      <span aria-hidden="true">VS</span>
      <label htmlFor={id + 'B'} data-side="B">
        B
      </label>
      <input
        id={id + 'B'}
        className="edit-input"
        data-side="B"
        value={form.optionB}
        placeholder={scale ? '예: 눈치 안 봐도 된다' : '예: 짬뽕'}
        aria-invalid={invalid('B')}
        onChange={(e) => update({ optionB: e.target.value })}
      />
    </div>
  );
}

function StoryForm({
  poll,
  form,
  now,
  errors,
  update,
}: {
  poll: MyPollDetail;
  form: EditForm;
  now: number;
  errors: FormErrors;
  update: (patch: Partial<EditForm>) => void;
}) {
  const id = useId();
  const scale = form.judgeType === 'SCALE';
  return (
    <>
      <p className="edit-ai-note">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8v.5" />
        </svg>
        {poll.aiVerdictRetriesRemaining > 0
          ? '몇대몇은 생성형 AI를 사용해요. 올린 사연으로 AI가 이유 선택지와 AI 판결을 만들어요.'
          : 'AI 판결을 만들 수 있는 횟수를 모두 썼어요. 내용을 수정하면 AI 판결 없이 진행돼요.'}
      </p>
      <Field label="제목" labelFor={id + 'title'} error={errors.title}>
        <input
          id={id + 'title'}
          className="edit-input"
          value={form.title}
          aria-invalid={!!errors.title}
          onChange={(e) => update({ title: e.target.value })}
        />
      </Field>
      <Field label="카테고리">
        <div className="edit-topics">
          {Object.entries(categories).map(([value, name]) => (
            <button
              key={value}
              type="button"
              className="edit-choice"
              aria-pressed={form.category === value}
              onClick={() => update({ category: value as PollCategory })}
            >
              <TopicIcon name={name} />
              {name}
            </button>
          ))}
        </div>
        <details className="edit-banned">
          <summary>
            정치·종교 등 받지 않는 주제가 있어요
            <span />
          </summary>
          <p>
            정치·종교·젠더·범죄·미성년자·음란, 실제 돈을 받아내거나 법적 분쟁이 될 금전 문제는 받지
            않아요. 일상 정산이나 소비 고민은 괜찮아요
          </p>
        </details>
      </Field>
      <Field label="판결 방식">
        <div className="edit-modes">
          {(['BINARY', 'SCALE'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={form.judgeType === mode}
              onClick={() => update({ judgeType: mode })}
            >
              <b>{mode === 'BINARY' ? '양자택일' : '정도형'}</b>
              <span>{mode === 'BINARY' ? 'A 또는 B 중 하나' : '10은 A, 0은 B, 5는 중립'}</span>
            </button>
          ))}
        </div>
      </Field>
      <Field label="판결 기한" error={errors.duration}>
        <div
          className="edit-durations"
          tabIndex={errors.duration ? -1 : undefined}
          data-invalid={!!errors.duration}
        >
          {DURATIONS.map(({ value, label, hours }) => (
            <button
              key={value}
              type="button"
              className="edit-choice"
              aria-pressed={form.duration === value}
              disabled={durationPassed(poll.createdAt, hours, now)}
              onClick={() => update({ duration: value })}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="edit-hint">
          기한이 지나면 투표가 닫히고 결과만 볼 수 있어요. 기한은 처음 올린 시각부터 계산돼요.
        </p>
      </Field>
      <Field label={scale ? 'A쪽 · B쪽' : 'A 선택지 · B 선택지'} error={errors.options}>
        <p className="edit-guide">
          {scale
            ? '배심원이 비율로 나눌 두 답을 짧게 적어 주세요'
            : '고민되는 두 가지를 짧게 적어 주세요'}
        </p>
        <OptionInputs form={form} errors={errors} update={update} />
      </Field>
      <Field
        label={
          <>
            설명 <span className="edit-optional">선택</span>
          </>
        }
        labelFor={id + 'body'}
        error={errors.body}
      >
        <textarea
          id={id + 'body'}
          className="edit-input"
          rows={4}
          value={form.body}
          placeholder="무슨 일이 있었는지, 양쪽 사정을 적어 주세요"
          aria-invalid={!!errors.body}
          onChange={(e) => update({ body: e.target.value })}
        />
      </Field>
      <p className="edit-hint">이름·학교·회사 등 누군지 알 수 있는 정보는 적지 말아 주세요.</p>
      <p className="edit-shield">
        <b>나를 지키는 장치</b>
        배심원에게는 내가 A인지 B인지 보이지 않아요. 전화번호, 주민등록번호 같은 형식이 보이면 저장
        전에 알려 드려요.
      </p>
    </>
  );
}

// 정도형 2단계. 배심원에게 보일 답을 한 번 더 확인한다.
function AnswerCheck({
  form,
  errors,
  disabled,
  update,
}: {
  form: EditForm;
  errors: FormErrors;
  disabled: boolean;
  update: (patch: Partial<EditForm>) => void;
}) {
  return (
    <fieldset className="edit-answers" disabled={disabled}>
      <Field label="피드와 판결 화면에 보일 답" error={errors.options}>
        <p className="edit-hint">
          배심원은 이 답을 보고 비율을 정해요. A와 B에 맞게 들어갔는지 확인하고 고쳐 주세요.
        </p>
        <OptionInputs form={form} errors={errors} update={update} />
      </Field>
      <button
        type="button"
        onClick={() => update({ optionA: form.optionB, optionB: form.optionA })}
      >
        A·B 답 서로 바꾸기
      </button>
    </fieldset>
  );
}

function ReasonForm({
  form,
  slots,
  busy,
  canGenerate,
  errorOf,
  change,
  regenerate,
}: {
  form: EditForm;
  slots: ReasonSlot[];
  busy: number | null;
  canGenerate: boolean;
  errorOf: (index: number) => string | undefined;
  change: (index: number, body: string) => void;
  regenerate: (index: number) => void;
}) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const groups =
    form.judgeType === 'SCALE'
      ? [{ side: 'COMMON' as const, title: '이유 선택지 6개' }]
      : [
          { side: 'A' as const, title: `A ${form.optionA.trim()}` },
          { side: 'B' as const, title: `B ${form.optionB.trim()}` },
        ];
  return (
    <>
      {groups.map(({ side, title }) => {
        const rows = slots.map((slot, i) => ({ ...slot, i })).filter((slot) => slot.side === side);
        return (
          <div
            key={side}
            className="edit-reasons"
            data-side={side}
            role="group"
            aria-label={side === 'COMMON' ? '이유 선택지' : side + '편 이유 선택지'}
          >
            <p className="edit-label">{title}</p>
            {rows.map(({ body, i }, n) => {
              const error = errorOf(i);
              const name = (side === 'COMMON' ? '' : side + '편 ') + '이유 ' + (n + 1);
              return (
                <div key={i} className="edit-reason">
                  <input
                    ref={(node) => {
                      inputs.current[i] = node;
                    }}
                    className="edit-input"
                    aria-label={name}
                    maxLength={100}
                    aria-invalid={!!error}
                    placeholder={EXAMPLES[i]}
                    readOnly={busy === i}
                    value={body}
                    onChange={(e) => change(i, e.target.value)}
                  />
                  <button
                    type="button"
                    aria-label={name + ' 다시 생성'}
                    aria-busy={busy === i}
                    disabled={!canGenerate || (busy !== null && busy !== i)}
                    onClick={() => regenerate(i)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8M21 3v5h-5" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    aria-label={name + ' 지우기'}
                    disabled={busy === i}
                    onClick={() => {
                      change(i, '');
                      inputs.current[i]?.focus();
                    }}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M7 7l10 10M17 7L7 17" />
                    </svg>
                  </button>
                  {error && (
                    <p className="edit-error" role="alert">
                      {error}
                    </p>
                  )}
                </div>
              );
            })}
            <p className="edit-hint">
              {side === 'COMMON'
                ? '정도형은 A·B 구분 없이 한 목록으로 보여요'
                : '이유는 3개까지 쓸 수 있어요'}
            </p>
          </div>
        );
      })}
      <p className="edit-hint">
        배심원 화면에는 이 선택지 뒤에 「기타」가 자동으로 붙어서, 맞는 이유가 없으면 직접 쓸 수
        있어요.
      </p>
    </>
  );
}

function Preview({ form, full }: { form: EditForm; full: boolean }) {
  const category = categories[form.category];
  const duration = DURATIONS.find(({ value }) => value === form.duration)?.label;
  return (
    <div className="edit-preview">
      <p className="edit-tags">
        <span>
          <TopicIcon name={category} />
          {category}
        </span>
        {full && <span>{form.judgeType === 'SCALE' ? '정도형' : '양자택일'}</span>}
        {duration && <span>{duration}</span>}
      </p>
      <h3>{form.title}</h3>
      {full && (
        <>
          <div className="edit-versus">
            <span data-side="A">A {form.optionA}</span>
            <i>VS</i>
            <span data-side="B">B {form.optionB}</span>
          </div>
          {form.body.trim() && <p className="edit-story">{form.body}</p>}
        </>
      )}
    </div>
  );
}

type AiState = 'ready' | 'limit' | 'failed';

export function PollEditor({
  poll,
  returnFocusRef,
  onClose,
  onDone,
}: {
  poll: MyPollDetail;
  returnFocusRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
  // 저장했거나 더는 고칠 수 없을 때 안내 문구와 함께 닫는다.
  onDone: (message: string) => void;
}) {
  const titleId = useId();
  const queryClient = useQueryClient();
  const edit = useEditPoll(poll.slug);
  const [now] = useState(() => Date.now());
  const [before] = useState(() => toEditForm(poll));
  const [form, setForm] = useState(before);
  const [step, setStep] = useState<'form' | 'loading' | 'reasons'>('form');
  const [tried, setTried] = useState(false);
  const [slots, setSlots] = useState<ReasonSlot[]>([]);
  // 이유를 만들 때 쓴 내용. 그대로면 「이전」에 다녀와도 고친 이유를 지키고 AI를 다시 부르지 않는다.
  const [generatedFor, setGeneratedFor] = useState('');
  const [ai, setAi] = useState<AiState>('ready');
  const [busy, setBusy] = useState<number | null>(null);
  const [dialog, setDialog] = useState<'save' | 'discard' | null>(null);
  const [problem, setProblem] = useState('');
  const [rejected, setRejected] = useState<{ fields: Rejected[]; message: string }>({
    fields: [],
    message: '',
  });
  const [showToast, toast] = useToast();
  const scroll = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);
  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    scroll.current?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const { patch, contentChanged, changed } = editChanges(before, form);
  const denied = stillRejected(rejected.fields, form, slots);
  const formErrors = (checked: boolean): FormErrors => {
    const own = checked ? editErrors(form) : {};
    const message = (field: (typeof denied)[number]) =>
      denied.includes(field) ? rejected.message : undefined;
    const sideA = message('optionA');
    const sideB = message('optionB');
    return {
      title: own.title ?? message('title'),
      body: own.body ?? message('body'),
      options: own.options ?? sideA ?? sideB,
      side: own.options || (sideA && sideB) ? undefined : sideA ? 'A' : 'B',
      duration: message('duration'),
    };
  };
  const errors = formErrors(tried);

  function focusInvalid() {
    requestAnimationFrame(() =>
      scroll.current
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
    // 정도형의 답과 이유는 2단계에서 고치고 나머지는 1단계에서 고친다.
    const here = fields.every(
      ({ field }) =>
        typeof field === 'number' ||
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

  const signal = () => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    return {
      own: controller.signal,
      timed: AbortSignal.any([controller.signal, AbortSignal.timeout(AI_TIMEOUT_MS)]),
    };
  };
  const aiRequest = () =>
    requestSchema.parse({
      title: form.title,
      optionA: form.optionA,
      optionB: form.optionB,
      judgeType: form.judgeType,
      body: form.body,
      scope: 'ALL',
    });

  async function generate() {
    const { own, timed } = signal();
    setStep('loading');
    setProblem('');
    try {
      // AI 횟수를 쓰기 전에 그사이 판결이 시작됐는지 본다.
      const fresh = await getMyPoll(poll.slug);
      if (own.aborted) return;
      queryClient.setQueryData(queryKeys.me.poll(poll.slug), fresh);
      const blocked = blockedBy(fresh);
      if (blocked) {
        onDone(blocked);
        return;
      }
      const { reasons } = await suggestReasons(aiRequest(), timed);
      if (own.aborted) return;
      setSlots(
        (['A', 'B', 'COMMON'] as const).flatMap((side) =>
          (reasons[side] ?? []).map((body) => ({ side, body, ai: body })),
        ),
      );
      setAi('ready');
    } catch (error) {
      if (own.aborted) return;
      if (error instanceof ApiError && (error.status === 401 || error.status === 404)) {
        setStep('form');
        setProblem(BLOCKED[error.code] ?? saveError(error));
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
      const blank = blankReasons(form.judgeType);
      setSlots((list) =>
        list.some(({ side, body }) => side === blank[0].side && body.trim()) ? list : blank,
      );
      setAi(error instanceof ApiError && error.status === 429 ? 'limit' : 'failed');
    }
    setGeneratedFor(contentKey(form));
    setStep('reasons');
  }

  function valid() {
    setTried(true);
    setProblem('');
    const { title, options, body, duration } = formErrors(true);
    const reasonDenied = step === 'reasons' && denied.some((field) => typeof field === 'number');
    if (!title && !options && !body && !duration && !reasonDenied) return true;
    focusInvalid();
    return false;
  }

  function next() {
    if (!valid()) return;
    if (!changed) showToast('바뀐 내용이 없어요');
    else if (!contentChanged) setDialog('save');
    else if (generatedFor === contentKey(form)) setStep('reasons');
    else void generate();
  }

  // 2단계에서 답을 바꾸면 이유도 그 답에 맞춰 새로 만든 뒤 저장한다.
  const stale = contentChanged && ai !== 'limit' && generatedFor !== contentKey(form);
  function review() {
    if (!valid()) return;
    if (!changed) showToast('바뀐 내용이 없어요');
    else if (stale) void generate();
    else setDialog('save');
  }

  async function regenerate(index: number) {
    if (busy !== null) return;
    const { own, timed } = signal();
    setBusy(index);
    try {
      const kept = slots
        .filter((slot, i) => i !== index && slot.body.trim())
        .map(({ side, body }) => ({ side, body: body.trim() }));
      const body = await suggestReason(
        reasonItemRequest(aiRequest(), slots[index].side, kept),
        timed,
      );
      if (own.aborted) return;
      setSlots((list) => list.map((slot, i) => (i === index ? { ...slot, body, ai: body } : slot)));
      showToast('이유를 새로 만들었어요');
    } catch (error) {
      if (own.aborted) return;
      if (error instanceof ApiError && error.status === 429) {
        setAi('limit');
        showToast('오늘은 AI 이유를 더 만들 수 없어요');
      } else showToast('이유를 만들지 못했어요. 다시 시도해 주세요');
    } finally {
      if (!own.aborted) setBusy(null);
    }
  }

  async function save() {
    setProblem('');
    try {
      const { privacyWarning, aiVerdictStatus } = await edit.mutateAsync(
        contentChanged ? { ...patch, reasonOptions: reasonPayload(slots) } : patch,
      );
      onDone(
        privacyWarning
          ? '고쳤어요. 개인정보가 들어 있는지 한 번 더 확인해 주세요'
          : contentChanged
            ? aiVerdictStatus !== 'FAILED'
              ? '고쳤어요. AI 판결을 새로 만들고 있어요'
              : '고쳤어요. AI 판결 없이 진행돼요'
            : '고쳤어요. 이유 선택지와 AI 판결은 그대로예요',
      );
    } catch (error) {
      const blocked = error instanceof ApiError && BLOCKED[error.code];
      if (blocked) {
        onDone(blocked);
        return;
      }
      setDialog(null);
      if (!reject(error)) setProblem(saveError(error));
    }
  }

  function close() {
    if (edit.isPending) return;
    if (changed) setDialog('discard');
    else onClose();
  }

  const warn =
    dialog === 'save' &&
    hasPrivateInfo([
      form.title,
      form.optionA,
      form.optionB,
      form.body,
      ...slots.map(({ body }) => body),
    ]);

  return (
    <>
      <ModalOverlay
        open
        placement="full"
        onDismiss={close}
        returnFocusRef={returnFocusRef}
        aria-labelledby={titleId}
      >
        <div className="poll-editor">
          <header>
            <h2 id={titleId}>사연 고치기</h2>
            <button type="button" aria-label="닫기" onClick={close}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <i data-step={step === 'form' ? 1 : 2} aria-hidden="true" />
          </header>
          <div className="edit-scroll" ref={scroll}>
            {step === 'loading' ? (
              <div className="edit-loading" role="status">
                <span className="ui-button-spinner" aria-hidden="true" />
                <b>AI가 사연을 읽는 중이에요</b>
                <span>바뀐 내용에 맞춰 이유 선택지를 만들고 있어요</span>
              </div>
            ) : (
              <h3 className="edit-step" ref={heading} tabIndex={-1} data-overlay-initial-focus="">
                <span>
                  <span className="sr-only">단계 </span>
                  {step === 'form' ? '1/2' : '2/2'}
                </span>
                {step === 'form'
                  ? '어떤 고민인가요?'
                  : form.judgeType === 'SCALE'
                    ? '답과 이유 선택지 확인'
                    : '이유 선택지 확인'}
              </h3>
            )}
            {step === 'form' && (
              <StoryForm
                poll={poll}
                form={form}
                now={now}
                errors={errors}
                update={(change) => setForm((current) => ({ ...current, ...change }))}
              />
            )}
            {step === 'reasons' && (
              <>
                {form.judgeType === 'SCALE' && (
                  <AnswerCheck
                    form={form}
                    errors={errors}
                    disabled={busy !== null}
                    update={(change) => setForm((current) => ({ ...current, ...change }))}
                  />
                )}
                <div className="edit-ai-done" role="status">
                  {stale ? (
                    <>
                      <b>답이 바뀌었어요</b>
                      아래 이유는 바꾸기 전 답으로 만들었어요. 저장하기 전에 새로 만들어 주세요.
                    </>
                  ) : ai === 'ready' ? (
                    <>
                      <b>AI가 이유 선택지 초안을 만들었어요</b>
                      AI가 만든 이유예요. 고치거나 지울 수 있고, 마음에 안 들면 다시 생성을 눌러
                      주세요.
                    </>
                  ) : ai === 'limit' ? (
                    <>
                      <b>오늘은 AI 이유를 더 만들 수 없어요</b>
                      아래 이유를 직접 적거나 고쳐서 저장해 주세요.
                    </>
                  ) : (
                    <>
                      <b>AI 이유를 만들지 못했어요</b>
                      직접 적거나 다시 시도해 주세요.
                      <button type="button" onClick={() => void generate()}>
                        다시 시도
                      </button>
                    </>
                  )}
                </div>
                <ReasonForm
                  form={form}
                  slots={slots}
                  busy={busy}
                  errorOf={(index) => (denied.includes(index) ? rejected.message : undefined)}
                  canGenerate={ai !== 'limit' && !stale}
                  change={(index, body) =>
                    setSlots((list) =>
                      list.map((slot, i) => (i === index ? { ...slot, body } : slot)),
                    )
                  }
                  regenerate={(index) => void regenerate(index)}
                />
              </>
            )}
          </div>
          {step !== 'loading' && (
            <footer>
              {problem && (
                <p className="edit-error" role="alert">
                  {problem}
                </p>
              )}
              <div>
                {step === 'reasons' && (
                  <Button
                    variant="secondary"
                    disabled={busy !== null}
                    onClick={() => setStep('form')}
                  >
                    이전
                  </Button>
                )}
                {step === 'form' ? (
                  <Button onClick={next}>다음: 이유 선택지 확인</Button>
                ) : (
                  <Button disabled={busy !== null} onClick={review}>
                    {stale ? '바뀐 답으로 이유 만들기' : '고친 내용 저장하기'}
                  </Button>
                )}
              </div>
            </footer>
          )}
        </div>
        {toast}
      </ModalOverlay>
      <ConfirmDialog
        open={dialog === 'save'}
        eyebrow={contentChanged ? '등록 전 확인' : '수정 확인'}
        title={contentChanged ? '고친 내용으로 바꿀까요?' : '바꾼 내용으로 저장할까요?'}
        cancelLabel="다시 볼게요"
        confirmLabel={contentChanged ? '등록하기' : '저장하기'}
        loading={edit.isPending}
        onClose={() => {
          if (!edit.isPending) setDialog(null);
        }}
        onConfirm={save}
      >
        {warn && (
          <p className="edit-warn" role="alert">
            전화번호, 주민등록번호 같은 개인정보 형식이 들어 있어요. 그대로 저장할지 확인해 주세요.
          </p>
        )}
        <Preview form={form} full={contentChanged} />
        <p className="edit-dialog-note">
          {contentChanged
            ? '배심원에게는 내가 A인지 B인지 보이지 않아요. 내 사연에는 투표할 수 없어요. ' +
              (poll.aiVerdictRetriesRemaining > 0
                ? '등록하면 AI 판결이 바로 만들어져 나에게 먼저 보여요.'
                : '수정하면 AI 판결 없이 진행돼요.')
            : `이유 선택지와 AI 판결은 그대로 두고 바로 저장해요.${patch.duration ? ' 판결 기한은 처음 올린 시각부터 다시 계산돼요.' : ''}`}
        </p>
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === 'discard'}
        title="고친 내용을 버릴까요?"
        description="저장하지 않은 내용은 사라져요."
        cancelLabel="계속 고치기"
        confirmLabel="나가기"
        onClose={() => setDialog(null)}
        onConfirm={onClose}
      />
    </>
  );
}
