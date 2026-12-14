import { useState } from 'react';
import { sides, type Draft } from '@/api/poll/draft';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SelectionChip } from '@/components/ui/selection-chip';
import { leaning, opinionValid, practiceResult, ratio } from './verdict';

type Vote = { score: number; reasons: string[]; opinion: string };
export function Jury({ story, next, edit }: { story: Draft; next: () => void; edit?: () => void }) {
  const scale = story.mode === 'SCALE';
  const [score, setScore] = useState<number | null>(scale ? 5 : null);
  const [indices, setIndices] = useState<number[]>([]);
  const [other, setOther] = useState(false);
  const [opinion, setOpinion] = useState('');
  const [vote, setVote] = useState<Vote | null>(null);
  const [panel, setPanel] = useState<'menu' | 'confirm' | 'result' | null>(null);
  const [fail, setFail] = useState(false);
  const [error, setError] = useState('');
  const side = score === null ? null : leaning(score);
  const choices = side ? story.reasons[side].map((r) => r.trim()).filter(Boolean) : [];
  const label = scale ? ratio(score ?? 5) : side + '편';
  function select(n: number) {
    if (leaning(n) !== side) setIndices([]);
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
    setVote({
      score,
      reasons: indices.map((i) => choices[i]),
      opinion: other ? opinion.trim() : '',
    });
    setPanel('result');
  }
  return (
    <section className="journey-stack">
      <div className="poll-browse-header">
        <span>
          {story.category} · 마감까지 {story.duration}
        </span>
        {!vote && (
          <Button variant="secondary" aria-label="사연 메뉴" onClick={() => setPanel('menu')}>
            ⋯
          </Button>
        )}
      </div>
      <article className="poll-browse-panel">
        <h2>{story.title}</h2>
        <div className="journey-duel">
          <strong className="journey-A">
            A<br />
            {story.A}
          </strong>
          <span>
            {scale ? '정도형' : '양자택일'}
            <b>{scale ? ratio(score ?? 5) : 'VS'}</b>
          </span>
          <strong className="journey-B">
            B<br />
            {story.B}
          </strong>
        </div>
        {story.body && <p className="poll-browse-body">{story.body}</p>}
      </article>
      {vote ? (
        <>
          <Button onClick={() => setPanel('result')}>결과 다시 보기</Button>
          <Button variant="secondary" onClick={next}>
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
                onChange={(e) => select(e.target.valueAsNumber)}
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
                    tone={side === 'A' ? 'side-a' : 'side-b'}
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
        open={panel === 'menu'}
        title="사연 메뉴"
        closePlacement="footer"
        onClose={() => setPanel(null)}
      >
        <div className="journey-stack">
          <Button variant="secondary" onClick={next}>
            패스하고 다음 사연
          </Button>
          <SelectionChip selected={fail} onClick={() => setFail(!fail)}>
            다음 제출 오류 재현
          </SelectionChip>
        </div>
      </BottomSheet>
      <ConfirmDialog
        open={panel === 'confirm'}
        title="이대로 판결할까요?"
        eyebrow={'내 판결 · ' + label}
        description="판결을 제출하면 바꿀 수 없어요. 지금은 연습이라 기록에 남지 않아요."
        confirmLabel={error ? '다시 시도' : '제출하기'}
        onClose={() => {
          setPanel(null);
          setError('');
        }}
        onConfirm={submit}
      >
        {error && <p role="alert">{error}</p>}
      </ConfirmDialog>
      {vote && (
        <BottomSheet
          open={panel === 'result'}
          title="판결 결과 · 예시"
          onClose={() => setPanel(null)}
          footer={<Button onClick={next}>다음 사연</Button>}
        >
          <Results story={story} vote={vote} />
        </BottomSheet>
      )}
    </section>
  );
}

function Results({ story, vote }: { story: Draft; vote: Vote }) {
  const scale = story.mode === 'SCALE';
  const { counts, total, mean, percent } = practiceResult(scale, vote.score);
  const ai = scale ? 7 : 10;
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
          {scale ? ratio(ai) : 'A편'} ·{' '}
          {leaning(vote.score) === leaning(ai) ? '같은 생각' : '다른 생각'}
        </p>
        <p>실제 AI 분석이 아닌 화면 예시예요.</p>
      </section>
    </div>
  );
}
