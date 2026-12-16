import { TopicIcon } from '../topic-icon';
import { Pal } from '../arena';
import { Report } from './report';
import { record } from './events';
import { isHidden, type Target } from './local';
import { useState, useRef } from 'react';
import { sides, type Draft } from '@/api/poll/draft';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SelectionChip } from '@/components/ui/selection-chip';
import { saveBallot, type Ballot as Vote } from './local';
import { Share } from './share';
import {
  durationLabel,
  sampleDecision,
  swipeScore,
  leaning,
  opinionValid,
  practiceResult,
  ratio,
} from './verdict';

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
  const method = useRef<'neutral' | 'button' | 'slider' | 'swipe'>('neutral');
  function advance() {
    if (!edit) record('next');
    next();
  }
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const [drag, setDrag] = useState(0);
  const [unsaved, setUnsaved] = useState(false);
  const scale = story.mode === 'SCALE';
  const [score, setScore] = useState<number | null>(initialVote?.score ?? (scale ? 5 : null));
  const [indices, setIndices] = useState<number[]>([]);
  const [other, setOther] = useState(false);
  const [opinion, setOpinion] = useState('');
  const [vote, setVote] = useState<Vote | null>(initialVote ?? null);
  const [panel, setPanel] = useState<'menu' | 'confirm' | 'result' | null>(null);
  const [fail, setFail] = useState(false);
  const [error, setError] = useState('');
  const side = score === null ? null : leaning(score);
  const common = scale ? story.reasons.COMMON : undefined;
  const choices = (common ?? (side ? story.reasons[side] : []))
    .map((r) => r.trim())
    .filter(Boolean);
  const label = scale ? ratio(score ?? 5) : side + '편';
  function select(n: number, via: 'button' | 'slider' | 'swipe' = 'button') {
    method.current = via;
    if (!common && leaning(n) !== side) setIndices([]);
    setScore(n);
    setError('');
  }
  function submit() {
    if (score === null || vote) return;
    if (fail) {
      setFail(false);
      setError('제출 오류 예시예요. 선택은 그대로예요. 다시 시도해 주세요.');
      return;
    }
    setError('');
    const ballot = {
      score,
      reasons: indices.map((i) => choices[i]),
      opinion: other ? opinion.trim() : '',
    };
    setVote(ballot);
    if (!edit) {
      record('vote', method.current);
      if (indices.length) record('reason');
      if (ballot.opinion) record('opinion');
    }
    if (!edit && (!storageId || !saveBallot(storageId, ballot))) setUnsaved(true);
    setPanel('result');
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
    <section className="journey-stack">
      {report && (
        <Report
          id={storageId}
          target={report}
          close={() => setReport(null)}
          done={() => {
            if (report === 'story') {
              setHidden(true);
              setPanel(null);
            } else setOpinionHidden(true);
            setReport(null);
          }}
        />
      )}
      <article
        className={'poll-browse-panel' + (vote ? '' : ' journey-swipe')}
        style={drag ? { transform: 'rotate(' + drag * 4 + 'deg)' } : undefined}
        onPointerDown={(e) => {
          if (vote || !e.isPrimary || e.button !== 0) return;
          start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
        }}
        onPointerMove={(e) => {
          const origin = start.current;
          if (origin?.id !== e.pointerId || !e.buttons) return;
          const dx = Math.abs(e.clientX - origin.x);
          if (dx < e.currentTarget.clientWidth * 0.04 || dx < Math.abs(e.clientY - origin.y))
            return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDrag(Math.max(-1, Math.min(1, (e.clientX - origin.x) / e.currentTarget.clientWidth)));
        }}
        onPointerCancel={() => {
          start.current = null;
          setDrag(0);
        }}
        onLostPointerCapture={(e) => {
          // 터치 중 자식에서 카드로 캡처를 넘길 때 자식의 해제 이벤트도 버블링된다.
          if (e.target !== e.currentTarget || start.current?.id !== e.pointerId) return;
          start.current = null;
          setDrag(0);
        }}
        onPointerUp={(e) => {
          const origin = start.current;
          if (origin?.id !== e.pointerId) return;
          const n = swipeScore(
            e.clientX - origin.x,
            e.clientY - origin.y,
            e.currentTarget.clientWidth,
            scale,
          );
          if (n !== null) select(n, 'swipe');
          start.current = null;
          setDrag(0);
        }}
      >
        <div className="jury-tools" onPointerDown={(e) => e.stopPropagation()}>
          <span
            className="topic-label"
            style={{
              background: 'var(--category-' + story.category + '-bg)',
              color: 'var(--category-' + story.category + '-fg)',
            }}
          >
            <TopicIcon name={story.category} />
            {story.category}
          </span>
          <span>
            <span className="sr-only">마감까지 </span>
            {durationLabel(story.duration)}
          </span>
          {!edit && <Share story={story} id={exampleId} compact />}
          {!vote && (
            <Button variant="secondary" aria-label="사연 메뉴" onClick={() => setPanel('menu')}>
              ⋯
            </Button>
          )}
        </div>
        <h2>{story.title}</h2>
        <div className="journey-duel">
          <strong className="journey-A">
            <Pal side="a" />A · {story.A}
          </strong>
          <span>
            <span className="mode-bubble">{scale ? '정도형' : '양자택일'}</span>
            <b>{scale ? ratio(score ?? 5) : 'VS'}</b>
          </span>
          <strong className="journey-B">
            <Pal side="b" />B · {story.B}
          </strong>
        </div>
        {story.body && <p className="poll-browse-body">{story.body}</p>}
        {!vote && <p className="swipe-hint">체험판 · 실제 집계에는 반영되지 않아요.</p>}
      </article>
      {unsaved && <p role="status">이 탭에 판결을 저장하지 못했어요.</p>}
      {vote ? (
        <>
          <Button onClick={() => setPanel('result')}>결과 다시 보기</Button>
          <Button variant="secondary" onClick={advance}>
            다음 사연
          </Button>
        </>
      ) : (
        <>
          {scale ? (
            <label>
              내 판결 · A {score} : B {10 - (score ?? 5)}
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                dir="rtl"
                aria-valuetext={label}
                value={score ?? 5}
                onChange={(e) => select(e.target.valueAsNumber, 'slider')}
              />
            </label>
          ) : (
            <div className="journey-actions">
              {sides.map((s) => (
                <button
                  key={s}
                  className={'journey-pick journey-' + s}
                  aria-pressed={side === s}
                  onClick={() => select(s === 'A' ? 10 : 0)}
                >
                  {s} · {story[s]}
                </button>
              ))}
            </div>
          )}
          {score !== null && (
            <fieldset>
              <legend>왜 그렇게 생각했나요? (선택)</legend>
              <div className="poll-browse-filters">
                {choices.map((reason, i) => (
                  <SelectionChip
                    key={i}
                    tone={common ? 'neutral' : side === 'A' ? 'side-a' : 'side-b'}
                    selected={indices.includes(i)}
                    onClick={() =>
                      setIndices(
                        indices.includes(i) ? indices.filter((j) => j !== i) : [...indices, i],
                      )
                    }
                  >
                    {reason}
                  </SelectionChip>
                ))}
                <SelectionChip
                  selected={other}
                  onClick={() => {
                    setOther(!other);
                    setError('');
                  }}
                >
                  기타 의견
                </SelectionChip>
              </div>
              {other && (
                <label>
                  기타 의견
                  <textarea
                    rows={3}
                    placeholder="10자 이상 적어 주세요."
                    value={opinion}
                    onChange={(e) => {
                      setOpinion(e.target.value);
                      setError('');
                    }}
                  />
                </label>
              )}
            </fieldset>
          )}
          {error && panel !== 'confirm' && <p role="alert">{error}</p>}
          <Button
            onClick={() => {
              if (score === null) {
                setError('A편 또는 B편을 골라 주세요.');
                return;
              }
              if (other && !opinionValid(opinion)) {
                setError('기타 의견을 10자 이상 적어 주세요.');
                return;
              }
              setError('');
              setPanel('confirm');
            }}
          >
            판결하기
          </Button>
        </>
      )}

      {edit && (
        <Button variant="secondary" onClick={edit}>
          작성으로 돌아가기
        </Button>
      )}
      <BottomSheet
        open={panel === 'menu' && !report}
        title="사연 메뉴"
        closePlacement="footer"
        onClose={() => setPanel(null)}
      >
        <div className="journey-stack">
          <Button
            variant="secondary"
            onClick={() => {
              if (!edit) record('pass');
              next();
            }}
          >
            패스하고 다음 사연
          </Button>
          {!edit && (
            <Button variant="danger" onClick={() => setReport('story')}>
              사연 신고
            </Button>
          )}
          <SelectionChip selected={fail} onClick={() => setFail(!fail)}>
            다음 제출 오류 재현
          </SelectionChip>
        </div>
      </BottomSheet>
      <ConfirmDialog
        open={panel === 'confirm'}
        title="이대로 판결할까요?"
        eyebrow={'내 판결 · ' + label}
        description="제출하면 바꿀 수 없어요. 실제 집계에는 반영되지 않아요."
        confirmLabel={error ? '다시 시도' : '제출하기'}
        onClose={() => {
          if (!edit) record('vote_cancel');
          setPanel(null);
          setError('');
        }}
        onConfirm={submit}
      >
        {error && <p role="alert">{error}</p>}
      </ConfirmDialog>
      {vote && (
        <BottomSheet
          open={panel === 'result' && !report}
          title="판결 결과 · 예시"
          onClose={() => setPanel(null)}
          footer={<Button onClick={advance}>다음 사연</Button>}
        >
          {unsaved && <p role="status">새로고침하면 이 판결이 사라져요.</p>}
          <Results story={story} vote={vote} />
          {!edit && (
            <div className="journey journey-stack">
              <h3>다른 배심원의 의견 · 예시</h3>
              {opinionHidden ? (
                <p role="status">신고한 의견이라 내 화면에서 가렸어요.</p>
              ) : (
                <>
                  <p>각자 어떤 상황이었는지 먼저 들어 보고 싶어요.</p>
                  <Button variant="secondary" onClick={() => setReport('opinion')}>
                    의견 신고
                  </Button>
                </>
              )}
              <Button variant="secondary" onClick={() => setReport('story')}>
                사연 신고
              </Button>
            </div>
          )}
          {exampleId && <Share story={story} id={exampleId} />}
        </BottomSheet>
      )}
    </section>
  );
}

function Results({ story, vote }: { story: Draft; vote: Vote }) {
  const scale = story.mode === 'SCALE';
  const { counts, total, mean, percent } = practiceResult(scale, vote.score);
  const ai = sampleDecision(story);
  return (
    <div className="journey journey-stack">
      <p className="poll-browse-muted">
        진행 중 · {story.category} · {story.duration}
      </p>
      <h2>{story.title}</h2>
      <p>
        A {story.A} vs B {story.B}
      </p>
      <div className="poll-browse-panel">
        <p>예시 배심원 {total}명 · 내 판결 포함</p>
        <strong className="journey-number">
          {scale
            ? mean.toFixed(1) + ' : ' + (10 - mean).toFixed(1)
            : percent + '% : ' + (100 - percent) + '%'}
        </strong>
        {scale ? (
          <div className="journey-chart" aria-label="A 점수별 인원">
            {counts
              .map((n, i) => (
                <div key={i}>
                  <span>{n}명</span>
                  <i
                    style={{
                      height: (100 * n) / Math.max(...counts) + '%',
                      background:
                        i < 5
                          ? 'var(--color-brand-b)'
                          : i > 5
                            ? 'var(--color-brand-a)'
                            : 'var(--color-fill-strong)',
                    }}
                  />
                  {i}
                </div>
              ))
              .reverse()}
          </div>
        ) : (
          <div className="journey-bar">
            <div style={{ width: percent + '%' }} />
          </div>
        )}
        <p>내 판결 · {scale ? ratio(vote.score) : leaning(vote.score) + '편'}</p>
      </div>
      {story.body && (
        <details>
          <summary>사연 다시 보기</summary>
          <p className="poll-browse-body">{story.body}</p>
        </details>
      )}
      {vote.reasons.length > 0 && (
        <section>
          <h3>내가 고른 이유</h3>
          {vote.reasons.map((r, i) => (
            <p key={i}>{r}</p>
          ))}
        </section>
      )}
      {vote.opinion && (
        <section>
          <h3>기타 의견</h3>
          <p className="poll-browse-body">{vote.opinion}</p>
        </section>
      )}
      <section className="poll-browse-panel">
        <h3>AI 판사 · 예시</h3>
        <p>
          {ai.label} · {leaning(vote.score) === ai.side ? '같은 생각' : '다른 생각'}
        </p>
        <p>{ai.reason}</p>
      </section>
    </div>
  );
}
