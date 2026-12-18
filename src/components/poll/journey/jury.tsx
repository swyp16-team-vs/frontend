import { Report } from './report';
import { record } from './events';
import { isHidden, saveBallot, type Ballot as Vote, type Target } from './local';
import { useState } from 'react';
import type { Draft } from '@/api/poll/draft';
import { Button } from '@/components/ui/button';
import { SelectionChip } from '@/components/ui/selection-chip';
import { JuryFlow } from '../court/flow';
import { fromDraft } from '../court/model';
import { practiceCourtResult } from './practice';
import { useShare } from './share';
import { practiceResult } from './verdict';

// 판결 전 카드에 보여 주는 예시 배심원 수. 결과에서는 내 판결이 더해진다.
const sampleJurors = practiceResult(false, 0).total - 1;

// 체험판 판결. 판결은 이 탭에만 저장하고 실제 집계·포인트에는 넣지 않는다.
export function Jury({
  story,
  next,
  edit,
  storageId,
  exampleId,
  initialVote,
}: {
  story: Draft;
  next: () => void;
  edit?: () => void;
  storageId?: string;
  exampleId?: string;
  initialVote?: Vote | null;
}) {
  const [report, setReport] = useState<Target | null>(null);
  const [hidden, setHidden] = useState(() => !!storageId && isHidden(storageId));
  const [opinionHidden, setOpinionHidden] = useState(
    () => !!storageId && isHidden(storageId, 'opinion'),
  );
  const [unsaved, setUnsaved] = useState(false);
  const [vote, setVote] = useState<Vote | null>(initialVote ?? null);
  const [fail, setFail] = useState(false);
  const share = useShare(story, exampleId);

  function advance() {
    if (!edit) record('next');
    next();
  }
  function pass() {
    if (!edit) record('pass');
    next();
  }

  if (hidden)
    return (
      <section className="journey-stack">
        <h2>이 탭에서 가린 사연이에요</h2>
        <p>신고 체험으로 피드와 판결 목록에서 가렸어요.</p>
        <Button onClick={advance}>다음 사연</Button>
      </section>
    );
  return (
    <>
      {report && (
        <Report
          id={storageId}
          target={report}
          close={() => setReport(null)}
          done={() => {
            if (report === 'story') setHidden(true);
            else setOpinionHidden(true);
            setReport(null);
          }}
        />
      )}
      <JuryFlow
        story={fromDraft(story)}
        jurors={sampleJurors}
        result={vote && practiceCourtResult(story, vote, !!edit)}
        initialScore={initialVote?.score}
        share={edit ? undefined : share}
        notice={
          !vote && (
            <p className="text-caption-regular text-text-3 text-center">
              체험판 · 실제 집계에는 반영되지 않아요.
            </p>
          )
        }
        menuExtra={
          <SelectionChip selected={fail} onClick={() => setFail(!fail)}>
            다음 제출 오류 재현
          </SelectionChip>
        }
        suspended={!!report}
        opinionHidden={opinionHidden}
        status={unsaved ? <p role="status">새로고침하면 이 판결이 사라져요.</p> : undefined}
        footer={
          <>
            {unsaved && <p role="status">이 탭에 판결을 저장하지 못했어요.</p>}
            {edit && (
              <Button variant="secondary" onClick={edit}>
                작성으로 돌아가기
              </Button>
            )}
          </>
        }
        onCancel={() => {
          if (!edit) record('vote_cancel');
        }}
        onSubmit={async (s) => {
          if (fail) {
            setFail(false);
            return '제출 오류 예시예요. 선택은 그대로예요. 다시 시도해 주세요.';
          }
          const ballot = { score: s.score, reasons: s.reasons, opinion: s.opinion };
          setVote(ballot);
          if (!edit) {
            record('vote', s.method);
            if (s.reasons.length) record('reason');
            if (ballot.opinion) record('opinion');
          }
          if (!edit && (!storageId || !saveBallot(storageId, ballot))) setUnsaved(true);
          return null;
        }}
        onPass={pass}
        onNext={advance}
        onReportStory={edit ? undefined : () => setReport('story')}
        onReportOpinion={edit ? undefined : () => setReport('opinion')}
      />
    </>
  );
}
