'use client';

// 사연 올리기와 고치기가 함께 쓰는 입력 화면.
// Figma 04-08 1단계 · 04-09 2단계 · 04-10 최종 확인.
// 「피드와 판결 화면에 보일 답」이 optionA·optionB다. BE에는 편마다 값이 하나뿐이라
// 시안의 「○○ 입장」(사람)은 받지 않고, 정도형도 1단계부터 답을 적는다.
import Image from 'next/image';
import { type ComponentProps, Fragment, type ReactNode, useId, useRef } from 'react';
import {
  withObject,
  DURATIONS,
  REASON_MAX,
  textSize,
  type EditErrors,
  type EditForm,
  type ReasonSlot,
} from '@/api/poll/edit';
import { categories, type PollCategory } from '@/api/poll/schema';
import { TopicIcon } from '../topic-icon';
import './editor.css';

const EXAMPLES = [
  '예: 미리 정한 약속이 우선이에요',
  '예: 먼저 배려한 쪽이에요',
  '예: 의도는 나쁘지 않았어요',
  '예: 기준이 달랐을 뿐이에요',
  '예: 서로 말하지 않은 게 문제예요',
  '예: 상황상 어쩔 수 없었어요',
];

export type FormErrors = EditErrors & {
  duration?: string;
  // options 문구가 가리키는 편. 없으면 둘 다다.
  side?: 'A' | 'B';
};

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

// 글이 길어지면 줄을 바꿔 전문을 보이는 한 문장 칸. 줄바꿈은 저장하지 않는다.
function GrowingInput({
  value,
  onText,
  ...props
}: Omit<ComponentProps<'textarea'>, 'value' | 'onChange' | 'rows' | 'className'> & {
  value: string;
  onText: (value: string) => void;
}) {
  return (
    <span className="edit-grow" data-value={(value || props.placeholder) + ' '}>
      <textarea
        {...props}
        className="edit-input"
        rows={1}
        value={value}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.preventDefault();
        }}
        onChange={(e) => onText(e.target.value.replace(/\s*\n\s*/g, ' '))}
      />
    </span>
  );
}

export function TitleField({
  form,
  error,
  hint,
  update,
}: {
  form: EditForm;
  error?: string;
  hint?: boolean;
  update: (patch: Partial<EditForm>) => void;
}) {
  const id = useId();
  return (
    <Field label="제목" labelFor={id} error={error}>
      <GrowingInput
        id={id}
        value={form.title}
        placeholder="예: 단톡방 읽고 답 안 하기, 누가 더 서운할 만할까?"
        aria-invalid={!!error}
        onText={(title) => update({ title })}
      />
      {hint && <p className="edit-hint">피드와 공유 링크에 이 제목이 보여요</p>}
    </Field>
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
      <GrowingInput
        id={id + 'A'}
        data-side="A"
        value={form.optionA}
        placeholder={scale ? '예: 눈치 봐야 한다' : '예: 짜장면'}
        aria-invalid={invalid('A')}
        onText={(optionA) => update({ optionA })}
      />
      <span aria-hidden="true">VS</span>
      <label htmlFor={id + 'B'} data-side="B">
        B
      </label>
      <GrowingInput
        id={id + 'B'}
        data-side="B"
        value={form.optionB}
        placeholder={scale ? '예: 눈치 안 봐도 된다' : '예: 짬뽕'}
        aria-invalid={invalid('B')}
        onText={(optionB) => update({ optionB })}
      />
    </div>
  );
}

export function StoryForm({
  form,
  errors,
  hasTitle,
  loginNote,
  aiNote,
  restored,
  durationNote,
  isDurationPassed,
  update,
}: {
  form: EditForm;
  errors: FormErrors;
  hasTitle: boolean;
  // 로그인하지 않았을 때만 있다.
  loginNote?: ReactNode;
  aiNote: string;
  // 불러온 초안 안내. 새 사연에만 있다.
  restored?: ReactNode;
  durationNote?: string;
  isDurationPassed?: (hours: number) => boolean;
  update: (patch: Partial<EditForm>) => void;
}) {
  const id = useId();
  const scale = form.judgeType === 'SCALE';
  return (
    <>
      {loginNote}
      <p className="edit-ai-note">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8v.5" />
        </svg>
        {aiNote}
      </p>
      {restored}
      {hasTitle && <TitleField form={form} error={errors.title} update={update} />}
      <Field label="카테고리" error={errors.category}>
        <div
          className="edit-topics"
          tabIndex={errors.category ? -1 : undefined}
          data-invalid={!!errors.category}
        >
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
      <Field label="판결 방식" error={errors.judgeType}>
        <div
          className="edit-modes"
          tabIndex={errors.judgeType ? -1 : undefined}
          data-invalid={!!errors.judgeType}
        >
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
      <Field label={scale ? 'A쪽 · B쪽' : 'A 선택지 · B 선택지'} error={errors.options}>
        <p className="edit-guide">
          {scale
            ? '배심원이 비율로 나눌 두 답을, 무엇을 고르는지 알 수 있게 적어 주세요'
            : '고민되는 두 가지를, 무엇을 고르는지 알 수 있게 적어 주세요'}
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
          placeholder="무슨 일이 있었는지, 양쪽 사정을 적어 주세요. 비워 둬도 돼요"
          aria-invalid={!!errors.body}
          onChange={(e) => update({ body: e.target.value })}
        />
      </Field>
      <p className="edit-hint">이름·학교·회사 등 누군지 알 수 있는 정보는 적지 말아 주세요.</p>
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
              disabled={isDurationPassed?.(hours)}
              onClick={() => update({ duration: value })}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="edit-hint">
          기한이 지나면 투표가 닫히고 결과만 볼 수 있어요{durationNote && '. ' + durationNote}
        </p>
      </Field>
      <p className="edit-shield">
        <b>나를 지키는 장치</b>
        배심원에게는 내가 A인지 B인지 보이지 않아요. 전화번호, 주민등록번호 같은 형식이 보이면 등록
        전에 알려 드려요. 올린 뒤에도 언제든 지울 수 있어요.
      </p>
    </>
  );
}

// 정도형 2단계. 배심원에게 보일 답을 한 번 더 확인한다.
export function AnswerCheck({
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

export function ReasonForm({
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
  const id = useId();
  const inputs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const scale = form.judgeType === 'SCALE';
  const reasonTitle = (option: string) =>
    scale ? `${option.trim()}에 가까운 이유` : `${withObject(option.trim())} 고른 이유`;
  // A·B 구분 전에 저장한 정도형 초안에는 공통 이유만 있다.
  const groups = slots.some(({ side }) => side === 'COMMON')
    ? [{ side: 'COMMON' as const, title: '이유 선택지 6개' }]
    : [
        { side: 'A' as const, title: 'A ' + reasonTitle(form.optionA) },
        { side: 'B' as const, title: 'B ' + reasonTitle(form.optionB) },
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
            <p className="edit-label">
              {side !== 'COMMON' && (
                <Image
                  src={'/court/result/face-' + side.toLowerCase() + '-smile.svg'}
                  width={32}
                  height={32}
                  alt=""
                  unoptimized
                />
              )}
              {title}
            </p>
            {rows.map(({ body, i }, n) => {
              const error = errorOf(i);
              const name = (side === 'COMMON' ? '' : side + '편 ') + '이유 ' + (n + 1);
              return (
                <Fragment key={i}>
                  <div className="edit-reason">
                    <GrowingInput
                      ref={(node) => {
                        inputs.current[i] = node;
                      }}
                      aria-label={name}
                      aria-describedby={id + i}
                      aria-invalid={!!error}
                      placeholder={EXAMPLES[i]}
                      readOnly={busy === i}
                      value={body}
                      onText={(text) => change(i, text)}
                    />
                    <span
                      id={id + i}
                      className="edit-count"
                      data-over={textSize(body) > REASON_MAX}
                    >
                      {textSize(body)}/{REASON_MAX}
                    </span>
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
                  </div>
                  {error && (
                    <p className="edit-error" role="alert">
                      {error}
                    </p>
                  )}
                </Fragment>
              );
            })}
            <p className="edit-hint">
              {side === 'COMMON'
                ? '이 이유들은 A·B 구분 없이 보여요'
                : '이유는 3개까지 쓸 수 있어요'}
            </p>
          </div>
        );
      })}
      <p className="edit-hint">
        {scale && '배심원은 어느 쪽으로 판결하든 모든 이유를 고를 수 있어요. '}
        배심원 화면에는 이 선택지 뒤에 「기타」가 자동으로 붙어서, 맞는 이유가 없으면 직접 쓸 수
        있어요.
      </p>
    </>
  );
}

export function Preview({ form, full }: { form: EditForm; full: boolean }) {
  const category = form.category && categories[form.category];
  const duration = DURATIONS.find(({ value }) => value === form.duration)?.label;
  return (
    <div className="edit-preview">
      <p className="edit-tags">
        {category && (
          <span>
            <TopicIcon name={category} />
            {category}
          </span>
        )}
        {full && <span>{form.judgeType === 'SCALE' ? '정도형' : '양자택일'}</span>}
        {duration && <span>{duration}</span>}
      </p>
      <h3>{form.title}</h3>
      {full && (
        <>
          <div className="edit-versus" data-mode={form.judgeType}>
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
