'use client';

// 판결 카드 → 이유 확인창 → 결과 시트. 사연 하나를 읽는 poll-jury가 쓴다.
// 저장·집계·신고는 감싸는 쪽이 맡고, 여기서는 고르는 동작과 화면 상태만 다룬다.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { leaning, opinionValid, ratio } from './verdict';
import {
  CardActions,
  CardDeck,
  ChoiceButtons,
  ConfirmNote,
  CourtHint,
  PassButton,
  RatioSlider,
  ReasonPicker,
  SwipeCard,
  VerdictCard,
  type CardHandle,
} from './court';
import { useCourtHint } from '../device-store';
import type { CourtResult, CourtStory, Opinion } from './model';
import { ResultSheet } from './result';

export type Method = 'neutral' | 'button' | 'slider' | 'swipe';

export type PassMethod = 'button' | 'swipe' | 'keyboard';

export type Submission = {
  score: number;
  method: Method;
  // 이번 확인창에 보인 이유 목록에서 고른 순서. 실제 사연은 publicId로 바꿔 보낸다.
  picked: number[];
  reasons: string[];
  side: 'A' | 'B' | 'COMMON' | null;
  opinion: string;
  fullRead: boolean;
};

export type ShareHandle = { label: string; start: () => void };

// 전문 읽기 기준(F-18): 본문을 끝까지 내리고, 연 지 3초가 지나야 한다.
const READ_MS = 3000;

function FullStory({ story, onRead }: { story: CourtStory; onRead: () => void }) {
  const end = useRef<HTMLDivElement>(null);
  const notify = useRef(onRead);
  useEffect(() => {
    notify.current = onRead;
  });
  useEffect(() => {
    const el = end.current;
    if (!el) return;
    let reached = false;
    let waited = false;
    const check = () => {
      if (reached && waited) notify.current();
    };
    const timer = setTimeout(() => {
      waited = true;
      check();
    }, READ_MS);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      reached = true;
      check();
    });
    observer.observe(el);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);
  return (
    <div className="court-stack">
      <p>
        A {story.A} vs B {story.B}
      </p>
      {story.body && <p className="poll-browse-body">{story.body}</p>}
      <div ref={end} aria-hidden="true" className="h-px" />
    </div>
  );
}

export function JuryFlow({
  story,
  jurors,
  result,
  locked,
  landing = false,
  nextLabel,
  share,
  notice,
  suspended = false,
  opinionHidden,
  status,
  overlay,
  onSubmit,
  onPass,
  onNext,
  onResultClose,
  onShowOpinions,
  onReportStory,
  onReportOpinion,
}: {
  story: CourtStory;
  jurors: number;
  // 있으면 판결을 마친 상태다. 결과 시트를 열 수 있다.
  result: CourtResult | null;
  // 판결할 수 없는 사람(작성자·마감)에게 보여 줄 안내. 카드가 잠긴다.
  locked?: string;
  // 공유 링크로 온 마감 사연처럼 결과를 받는 대로 결과 시트를 연다.
  landing?: boolean;
  nextLabel?: string;
  share?: ShareHandle;
  notice?: ReactNode;
  // 신고 시트처럼 위에 다른 화면이 열려 있으면 결과 시트를 잠시 닫는다.
  suspended?: boolean;
  opinionHidden?: boolean;
  status?: ReactNode;
  // 토스트. 결과 시트가 열려 있으면 시트 안에 그린다.
  overlay?: ReactNode;
  // 실패하면 보여 줄 문구를 돌려준다. 선택과 입력은 그대로 둔다.
  onSubmit: (submission: Submission) => Promise<string | null>;
  // false면 패스하지 못해 카드를 되돌린다.
  // left가 끝난 뒤에 화면을 옮긴다. 카드가 내려가는 움직임이 끊기지 않게 한다.
  onPass: (via: PassMethod, left: Promise<void>) => Promise<boolean>;
  onNext: () => void;
  onResultClose?: () => void;
  onShowOpinions?: () => void;
  onReportStory?: () => void;
  onReportOpinion?: (item: Opinion) => void;
}) {
  const scale = story.mode === 'SCALE';
  const binary = !scale;
  const method = useRef<Method>('neutral');
  const fullRead = useRef(false);
  const [full, setFull] = useState(false);
  const [score, setScore] = useState<number | null>(scale ? 5 : null);
  const [indices, setIndices] = useState<number[]>([]);
  const [other, setOther] = useState(false);
  const [opinion, setOpinion] = useState('');
  const [panel, setPanel] = useState<'menu' | 'confirm' | 'result' | null>(
    landing ? 'result' : null,
  );
  const [retry, setRetry] = useState(false);
  const [error, setError] = useState('');
  const card = useRef<CardHandle>(null);
  const passing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [hint, dismissHint] = useCourtHint();
  const done = !!result || !!locked;
  const resultOpen = !!result && panel === 'result' && !suspended;
  const side = score === null ? null : leaning(score);
  const common = scale ? story.reasons.COMMON : undefined;
  const choices = (common ?? (side ? story.reasons[side] : []))
    .map((r) => r.trim())
    .filter(Boolean);
  const label = scale ? ratio(score ?? 5) : side ? side + '편' : '';

  // Next는 떠난 화면을 숨겨 두었다가 다시 보여 준다. 돌아왔을 때 잠겨 있지 않게 떠날 때 푼다.
  useEffect(
    () => () => {
      passing.current = false;
      setBusy(false);
    },
    [],
  );

  // 연달아 눌러도 카드가 한 번만 보낸다. 넘어가는 동안에는 판결도 막는다.
  async function pass(via: PassMethod, left: Promise<void>) {
    passing.current = true;
    setBusy(true);
    dismissHint();
    const passed = await onPass(via, left).catch(() => false);
    if (!passed) {
      passing.current = false;
      setBusy(false);
    }
    return passed;
  }
  function select(n: number, via: Method = 'button') {
    dismissHint();
    method.current = via;
    if (!common && leaning(n) !== side) setIndices([]);
    setScore(n);
    setError('');
  }
  function ask(n: number, via: Method) {
    if (passing.current) return;
    select(n, via);
    setRetry(false);
    setPanel('confirm');
  }
  function cancel() {
    setPanel(null);
    setError('');
    setRetry(false);
  }
  async function submit() {
    if (score === null || done) return;
    if (other && !opinionValid(opinion)) {
      setError('기타 의견을 10자 이상 적어 주세요.');
      return;
    }
    setError('');
    const message = await onSubmit({
      score,
      method: method.current,
      picked: indices,
      reasons: indices.map((i) => choices[i]),
      side: common ? 'COMMON' : side,
      opinion: other ? opinion.trim() : '',
      fullRead: fullRead.current,
    });
    if (message) {
      setRetry(true);
      setError(message);
      return;
    }
    setRetry(false);
    setPanel('result');
  }

  return (
    <section className="mt-3 flex min-h-0 flex-1 flex-col gap-3" aria-label="판결">
      <CardDeck>
        <SwipeCard
          binary={binary}
          locked={done}
          ref={card}
          holding={panel === 'confirm'}
          describedBy="court-keys"
          onPick={ask}
          onPass={pass}
          onOpen={() => setFull(true)}
          onTouch={dismissHint}
        >
          <VerdictCard
            story={story}
            count={jurors}
            onReadAll={() => setFull(true)}
            actions={<CardActions share={share} more={done ? undefined : () => setPanel('menu')} />}
          />
        </SwipeCard>
      </CardDeck>
      {!done && (
        <p id="court-keys" className="sr-only">
          {binary
            ? '왼쪽 화살표는 A편, 오른쪽 화살표는 B편 선택이에요.'
            : '왼쪽 화살표는 7대3 A편, 오른쪽 화살표는 3대7 B편, 위 화살표는 5대5예요.'}{' '}
          아래 화살표는 패스, Enter는 사연 전체 보기예요.
        </p>
      )}
      {notice}
      {done ? (
        <div className="grid gap-2">
          {locked && (
            <p role="status" className="text-body-sm text-text-2 text-center">
              {locked}
            </p>
          )}
          {result && (
            <Button onClick={() => setPanel('result')}>
              {locked ? '결과 보기' : '결과 다시 보기'}
            </Button>
          )}
          <Button variant="secondary" onClick={onNext}>
            다음 사연
          </Button>
        </div>
      ) : (
        <>
          {hint && <CourtHint binary={binary} />}
          {/* 패스하면 카드와 함께 흐려지고, 다음 사연에서 다시 나타난다. */}
          <div
            className={
              'grid gap-2 transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0' +
              (busy ? ' opacity-0' : '')
            }
          >
            {binary ? (
              <>
                <ChoiceButtons story={story} onPick={(n) => ask(n, 'button')} />
                <PassButton onPass={() => card.current?.pass()} />
              </>
            ) : (
              <>
                <RatioSlider
                  story={story}
                  score={score ?? 5}
                  onChange={(n) => select(n, 'slider')}
                />
                <div className="grid grid-cols-[3fr_1fr] gap-2">
                  <Button onClick={() => ask(score ?? 5, 'slider')}>판결하기</Button>
                  <PassButton onPass={() => card.current?.pass()} />
                </div>
              </>
            )}
          </div>
        </>
      )}
      <p role="status" className="sr-only">
        {busy ? '다음 사연으로 넘어가고 있어요.' : ''}
      </p>
      {!resultOpen && overlay}
      <BottomSheet open={full} title={story.title} onClose={() => setFull(false)}>
        {full && (
          <FullStory
            story={story}
            onRead={() => {
              fullRead.current = true;
            }}
          />
        )}
      </BottomSheet>
      <BottomSheet
        open={panel === 'menu' && !suspended}
        title="사연 메뉴"
        closePlacement="footer"
        onClose={() => setPanel(null)}
      >
        <div className="court-stack">
          {onReportStory && (
            <Button variant="danger" onClick={onReportStory}>
              사연 신고
            </Button>
          )}
        </div>
      </BottomSheet>
      <ConfirmDialog
        open={panel === 'confirm'}
        eyebrow={scale ? (side ? side + '편' : '팽팽') + ' · ' + label : label}
        title={
          side === null
            ? '5:5 팽팽하게 판결할까요?'
            : binary
              ? '「' + story[side] + '」 쪽을 고를까요?'
              : '「' + story[side] + '」 쪽으로 판결할까요?'
        }
        cancelLabel="다시 고를게요"
        confirmLabel={retry ? '다시 시도' : '제출'}
        onClose={cancel}
        onConfirm={submit}
      >
        <ReasonPicker
          side={side}
          reasons={choices}
          picked={indices}
          onToggle={(i) =>
            setIndices(indices.includes(i) ? indices.filter((j) => j !== i) : [...indices, i])
          }
          other={other}
          onOther={() => {
            setOther(!other);
            setError('');
          }}
        >
          {other && (
            <label className="court mt-3 grid">
              <span className="sr-only">기타 의견</span>
              <textarea
                className="resize-none!"
                rows={3}
                maxLength={1000}
                placeholder="직접 적어 주세요 (10자 이상)"
                value={opinion}
                onChange={(e) => {
                  setOpinion(e.target.value);
                  setError('');
                }}
              />
            </label>
          )}
        </ReasonPicker>
        {error && (
          <p role="alert" className="text-caption-bold text-status-danger mt-1.5">
            {error}
          </p>
        )}
        <ConfirmNote />
      </ConfirmDialog>
      {result && (
        <ResultSheet
          open={resultOpen}
          overlay={overlay}
          nextLabel={nextLabel}
          onShowOpinions={onShowOpinions}
          story={story}
          result={result}
          opinionHidden={opinionHidden}
          status={status}
          share={share}
          onClose={() => {
            setPanel(null);
            onResultClose?.();
          }}
          onNext={onNext}
          onReportStory={onReportStory}
          onReportOpinion={onReportOpinion}
        />
      )}
    </section>
  );
}
