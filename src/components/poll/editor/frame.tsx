'use client';

import { Button } from '../../ui/button';
import { AnswerCheck, ReasonForm, StoryForm } from './fields';
import type { StoryEditor } from './use-story-editor';

// 머리·진행 막대·1단계·2단계·하단 버튼. 바깥은 쓰는 쪽이 고른다(고치기는 대화상자, 올리기는 페이지).
export function EditorFrame({
  title,
  titleId,
  heading: Heading = 'h2',
  editor,
  story,
  loadingNote,
  limitNote,
  confirmLabel,
  onClose,
  onNext,
  onConfirm,
}: {
  title: string;
  titleId: string;
  heading?: 'h1' | 'h2';
  editor: StoryEditor;
  story: Omit<Parameters<typeof StoryForm>[0], 'form' | 'errors' | 'update'>;
  loadingNote: string;
  limitNote: string;
  confirmLabel: string;
  onClose: () => void;
  onNext: () => void;
  onConfirm: () => void;
}) {
  const {
    form,
    errors,
    update,
    step,
    setStep,
    slots,
    changeReason,
    reasonError,
    generate,
    regenerate,
    stale,
    ai,
    busy,
    checking,
    problem,
    scrollRef,
    headingRef,
  } = editor;
  const scale = form.judgeType === 'SCALE';
  const StepHeading = Heading === 'h1' ? 'h2' : 'h3';
  return (
    <div className="poll-editor">
      <header>
        <Heading id={titleId}>{title}</Heading>
        <button type="button" aria-label="닫기" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <i data-step={step === 'reasons' ? 2 : 1} aria-hidden="true" />
      </header>
      <div className="edit-scroll" ref={scrollRef}>
        {step === 'loading' ? (
          <div className="edit-loading" role="status">
            <span className="ui-button-spinner" aria-hidden="true" />
            <b>AI가 사연을 읽는 중이에요</b>
            <span>{loadingNote}</span>
          </div>
        ) : (
          <StepHeading
            className="edit-step"
            ref={headingRef}
            tabIndex={-1}
            data-overlay-initial-focus=""
          >
            <span>
              <span className="sr-only">단계 </span>
              {step === 'form' ? '1/2' : '2/2'}
            </span>
            {step === 'form'
              ? '어떤 고민인가요?'
              : scale
                ? '답과 이유 선택지 확인'
                : '이유 선택지 확인'}
          </StepHeading>
        )}
        {step === 'form' && <StoryForm {...story} form={form} errors={errors} update={update} />}
        {step === 'reasons' && (
          <>
            {scale && (
              <AnswerCheck form={form} errors={errors} disabled={busy !== null} update={update} />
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
                  AI가 만든 이유예요. 고치거나 지울 수 있고, 마음에 안 들면 다시 생성을 눌러 주세요.
                </>
              ) : ai === 'limit' ? (
                <>
                  <b>오늘은 AI 이유를 더 만들 수 없어요</b>
                  {limitNote}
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
              errorOf={reasonError}
              canGenerate={ai !== 'limit' && !stale}
              change={changeReason}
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
              <Button variant="secondary" disabled={busy !== null} onClick={() => setStep('form')}>
                이전
              </Button>
            )}
            {step === 'form' ? (
              <Button loading={checking} onClick={onNext}>
                다음: 이유 선택지 확인
              </Button>
            ) : (
              <Button disabled={busy !== null} loading={checking} onClick={onConfirm}>
                {stale ? '바뀐 답으로 이유 만들기' : confirmLabel}
              </Button>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}
