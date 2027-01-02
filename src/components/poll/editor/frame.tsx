'use client';

import { Button } from '../../ui/button';
import { AnswerCheck, ReasonForm, StoryForm, TitleField } from './fields';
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
  nextLabel = '다음: 이유 선택지 확인',
  confirmLabel,
  onClose,
  onNext,
  onConfirm,
}: {
  title: string;
  titleId: string;
  heading?: 'h1' | 'h2';
  editor: StoryEditor;
  story: Omit<Parameters<typeof StoryForm>[0], 'form' | 'errors' | 'update' | 'hasTitle'>;
  loadingNote: string;
  limitNote: string;
  nextLabel?: string;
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
    titleByAi,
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
              : titleByAi
                ? scale
                  ? '제목과 답, 이유 확인'
                  : '제목과 이유 확인'
                : scale
                  ? '답과 이유 선택지 확인'
                  : '이유 선택지 확인'}
          </StepHeading>
        )}
        {step === 'form' && (
          <StoryForm {...story} hasTitle={!titleByAi} form={form} errors={errors} update={update} />
        )}
        {step === 'reasons' && (
          <>
            {scale && (
              <AnswerCheck form={form} errors={errors} disabled={busy !== null} update={update} />
            )}
            <div className="edit-ai-done" role="status">
              {stale ? (
                <>
                  <b>답이 바뀌었어요</b>
                  {titleByAi
                    ? '아래 제목과 이유는 바꾸기 전 답으로 만들었어요. 등록하기 전에 새로 만들어 주세요. 직접 고친 제목은 그대로 둬요.'
                    : '아래 이유는 바꾸기 전 답으로 만들었어요. 저장하기 전에 새로 만들어 주세요.'}
                </>
              ) : ai === 'ready' ? (
                <>
                  <b>AI가 {titleByAi ? '제목과 이유' : '이유 선택지'} 초안을 만들었어요</b>
                  {titleByAi
                    ? '어색하면 눌러서 바로 고칠 수 있어요. 이유는 하나씩 다시 생성할 수도 있어요.'
                    : 'AI가 만든 이유예요. 고치거나 지울 수 있고, 마음에 안 들면 다시 생성을 눌러 주세요.'}
                </>
              ) : ai === 'limit' ? (
                <>
                  <b>오늘은 AI 이유를 더 만들 수 없어요</b>
                  {limitNote}
                </>
              ) : (
                <>
                  <b>AI {titleByAi ? '제목과 이유' : '이유'}를 만들지 못했어요</b>
                  직접 적거나 다시 시도해 주세요.
                  <button type="button" onClick={() => void generate()}>
                    다시 시도
                  </button>
                </>
              )}
            </div>
            {titleByAi && <TitleField form={form} error={errors.title} update={update} hint />}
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
                {nextLabel}
              </Button>
            ) : (
              <Button disabled={busy !== null} loading={checking} onClick={onConfirm}>
                {stale
                  ? titleByAi
                    ? '바뀐 답으로 다시 만들기'
                    : '바뀐 답으로 이유 만들기'
                  : confirmLabel}
              </Button>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}
