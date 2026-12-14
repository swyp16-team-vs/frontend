'use client';

import { useRef, useState } from 'react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SelectionChip } from '@/components/ui/selection-chip';
import './common-ui-example.css';

const choices = [
  {
    id: 'A',
    label: '약속 시간을 먼저 정해요',
    count: 18,
    reasons: ['일정 맞추기가 편해요', '기다리는 시간을 줄여요'],
  },
  {
    id: 'B',
    label: '모이는 순서대로 시작해요',
    count: 12,
    reasons: ['늦는 사람도 부담이 적어요', '먼저 온 사람부터 즐길 수 있어요'],
  },
] as const;

type Choice = (typeof choices)[number];

export function CommonUiExample() {
  const [selected, setSelected] = useState<Choice | null>(null);
  const [reasons, setReasons] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState<{ choice: Choice; reasons: string[] } | null>(null);
  const [overlay, setOverlay] = useState<'confirm' | 'result' | null>(null);
  const [failNext, setFailNext] = useState(false);
  const [error, setError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submitButton = useRef<HTMLButtonElement>(null);
  const resultsButton = useRef<HTMLButtonElement>(null);

  async function submitVote() {
    if (!selected) return;

    setError(false);
    setSubmitting(true);
    await new Promise<void>((resolve) => setTimeout(resolve, 350));
    setSubmitting(false);
    if (failNext) {
      setFailNext(false);
      setError(true);
      return;
    }

    setSubmitted({ choice: selected, reasons });
    setOverlay(null);
  }

  return (
    <main className="common-ui-example">
      <h1>공통 UI 사용 예제</h1>
      <p>샘플 사연으로 판결 제출과 결과 확인을 연습해요. 입력은 저장되지 않아요.</p>

      <section className="common-ui-example-card" aria-labelledby="vote-title">
        <h2 id="vote-title">판결 제출</h2>
        <p>친구들과 처음 잡는 모임, 몇 시에 시작할까요?</p>
        <div className="common-ui-example-choices" role="group" aria-label="판결 선택">
          {choices.map((choice) => (
            <SelectionChip
              key={choice.id}
              selected={selected?.id === choice.id}
              onClick={() => {
                if (selected !== choice) setReasons([]);
                setSelected(choice);
              }}
            >
              {choice.id}. {choice.label}
            </SelectionChip>
          ))}
        </div>
        <label className="common-ui-example-toggle">
          <input
            type="checkbox"
            checked={failNext}
            onChange={(event) => setFailNext(event.target.checked)}
          />
          다음 제출에서 오류 재현
        </label>
        <Button
          ref={submitButton}
          disabled={!selected}
          onClick={() => {
            setError(false);
            setOverlay('confirm');
          }}
        >
          판결 제출하기
        </Button>
      </section>

      <section className="common-ui-example-card" aria-labelledby="results-title">
        <h2 id="results-title">결과 확인</h2>
        <p aria-live="polite">
          {submitted
            ? `${submitted.choice.id}에 판결을 남겼어요.`
            : '판결을 제출하면 결과를 확인할 수 있어요.'}
        </p>
        <Button
          ref={resultsButton}
          variant="secondary"
          disabled={!submitted}
          onClick={() => setOverlay('result')}
        >
          결과 보기
        </Button>
      </section>

      <ConfirmDialog
        open={overlay === 'confirm'}
        title="이대로 판결을 제출할까요?"
        description={selected?.label}
        confirmLabel="제출"
        returnFocusRef={submitButton}
        onConfirm={submitVote}
        onClose={() => {
          if (!submitting) setOverlay(null);
        }}
      >
        <div className="common-ui-example-choices" role="group" aria-label="판결 이유">
          {selected?.reasons.map((reason) => (
            <SelectionChip
              key={reason}
              tone={selected.id === 'A' ? 'side-a' : 'side-b'}
              selected={reasons.includes(reason)}
              disabled={submitting}
              onClick={() =>
                setReasons((current) =>
                  current.includes(reason)
                    ? current.filter((item) => item !== reason)
                    : [...current, reason],
                )
              }
            >
              {reason}
            </SelectionChip>
          ))}
        </div>
        {error && <p role="alert">제출에 실패했어요. 선택은 유지했으니 다시 시도해 주세요.</p>}
      </ConfirmDialog>

      <BottomSheet
        open={overlay === 'result'}
        title="이번 판결 결과"
        returnFocusRef={resultsButton}
        closeLabel="결과 닫기"
        onClose={() => setOverlay(null)}
      >
        <ol className="common-ui-example-results">
          {choices.map((choice) => (
            <li key={choice.id}>
              {choice.id}. {choice.label} ·{' '}
              {choice.count + Number(submitted?.choice.id === choice.id)}명
            </li>
          ))}
        </ol>
        {!!submitted?.reasons.length && <p>내가 고른 이유 · {submitted.reasons.join(', ')}</p>}
      </BottomSheet>
    </main>
  );
}
