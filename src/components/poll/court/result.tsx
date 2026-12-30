'use client';

// Figma 「결과 바텀시트 라이브러리」(138:24807)의 일반 결과 · 진행 중 · 판결함 조합.
import { useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { hideOpinion, useHiddenOpinions } from '../device-store';
import { ReportSheet } from '../report-sheet';
import { Button } from '@/components/ui/button';
import { ModalOverlay } from '@/components/ui/modal-overlay';
import { ReasonTag } from './court';
import { Pal } from './pal';
import { leaning, moods, ratio, strength } from './verdict';
import type { CourtResult, CourtStory, Opinion, Side } from './model';

const cn = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ');
const asset = (name: string) => '/court/result/' + name + '.svg';

// 단색 아이콘은 마스크로 써서 글자색을 따른다.
function Mask({ src, className }: { src: string; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block shrink-0 bg-current mask-contain mask-center mask-no-repeat',
        className,
      )}
      style={{ maskImage: 'url("' + src + '")' }}
    />
  );
}

const sideText = { A: 'text-a-text', B: 'text-b-text' } as const;
const axisText = { A: 'text-a-axis', B: 'text-b-axis' } as const;
const pinBg = { A: 'bg-brand-a-sel', B: 'bg-brand-b-sel', none: 'bg-text-3' } as const;

type Tally = CourtResult;

// 이긴 쪽 62, 진 쪽은 6:4면 54, 7:3 이상이면 47이다.
function SummaryFace({ side, head }: { side: Side; head: number }) {
  const lead = leaning(head);
  const size = lead === null || lead === side ? 62 : strength(head) === 1 ? 54 : 47;
  return (
    <span className="grid place-items-center">
      <Pal side={side} mood={moods(head)[side]} size={size} />
    </span>
  );
}

function Summary({ story, t }: { story: CourtStory; t: Tally }) {
  const lead = leaning(t.head);
  if (!t.total)
    return (
      <div className="flex h-[--spacing(25.75)] flex-col items-center justify-center gap-1 px-2 text-center">
        <p className="text-caption-bold text-text-3">지금까지 · 0명 판결</p>
        <p className="text-label-sm-strong text-ink">아직 판결이 없어요</p>
      </div>
    );
  return (
    <div className="grid grid-cols-[--spacing(15.5)_minmax(0,1fr)_--spacing(15.5)] items-center gap-1.5 px-3 pt-4 pb-3">
      <SummaryFace side="A" head={t.head} />
      <div className="flex min-w-0 flex-col items-center gap-0.5 text-center">
        <p className="text-caption-bold text-text-3">
          지금까지 · {t.total.toLocaleString('ko-KR')}명 판결
        </p>
        <p className="font-num text-num-lg text-text-4 flex items-center gap-px font-normal">
          <span className="sr-only">사람들 판결 </span>
          {t.head}
          <span
            aria-hidden="true"
            className="text-text-3 text-[calc(var(--text-num-lg)*0.7)] leading-[0.75] opacity-70"
          >
            :
          </span>
          <span className="sr-only">대</span>
          {10 - t.head}
        </p>
        <p className="text-label-sm-strong text-ink text-balance wrap-anywhere break-keep">
          {lead ? lead + ' ‘' + story[lead] + '’ 쪽이 더 많아요' : 'A쪽과 B쪽이 팽팽해요'}
        </p>
      </div>
      <SummaryFace side="B" head={t.head} />
    </div>
  );
}

function Pin({ tone, children }: { tone: Side | 'none'; children: ReactNode }) {
  return (
    <span
      className={cn(
        'text-chip-strong text-selected-text relative inline-flex h-4.5 items-center rounded-full px-2 whitespace-nowrap',
        pinBg[tone],
      )}
    >
      {children}
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-full left-1/2 -mt-px h-1.75 w-2 -translate-x-1/2 rotate-180 mask-contain mask-center mask-no-repeat',
          pinBg[tone],
        )}
        style={{ maskImage: 'url("' + asset('pin-tail') + '")' }}
      />
    </span>
  );
}

const light = {
  A: 'bg-[color-mix(in_srgb,var(--color-brand-a)_38%,var(--color-surface))]',
  B: 'bg-[color-mix(in_srgb,var(--color-brand-b)_38%,var(--color-surface))]',
  none: 'bg-[color-mix(in_srgb,var(--color-ink)_16%,var(--color-surface))]',
};
const strong = {
  A: 'bg-brand-a',
  B: 'bg-brand-b',
  none: 'bg-[color-mix(in_srgb,var(--color-ink)_35%,var(--color-surface))]',
};

function ScaleSpread({
  story,
  t,
  counts,
  mine,
}: {
  story: CourtStory;
  t: Tally;
  counts: number[];
  mine: number | null;
}) {
  // 왼쪽이 10:0, 오른쪽이 0:10이다.
  const bins = counts
    .map((n, score) => ({ score, pct: t.total ? Math.round((n * 100) / t.total) : 0 }))
    .reverse();
  const top = Math.max(...bins.map((b) => b.pct));
  return (
    <div className="flex flex-col gap-1.5 px-4 pb-4">
      <p className="text-caption-bold text-text-3 text-center">전체 판결 분포</p>
      <ol className="grid min-h-29 grid-cols-11 items-end gap-0.75" aria-label="비율별 판결 비율">
        {bins.map(({ score, pct }) => {
          const tone = leaning(score) ?? 'none';
          const lit = score === mine || (top > 0 && pct === top);
          const height = top ? Math.max(4, Math.round((pct / top) * 76)) : 4;
          return (
            <li key={score} className="flex flex-col items-center justify-end">
              {score === mine && (
                <span className="pb-1.5">
                  <Pin tone={tone}>나</Pin>
                </span>
              )}
              <span
                className={cn(
                  'text-chip pb-0.75',
                  top > 0 && pct === top ? 'text-ink' : 'text-text-3',
                )}
              >
                <span className="sr-only">{ratio(score)} </span>
                {pct}%
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'w-full rounded-t-[--spacing(1.5)] rounded-b-[--spacing(0.75)]',
                  lit ? strong[tone] : light[tone],
                )}
                style={{ height: 'calc(var(--spacing) * ' + height / 4 + ')' }}
              />
            </li>
          );
        })}
      </ol>
      <div aria-hidden="true" className="grid grid-cols-11 gap-0.75 pt-0.5">
        {bins.map(({ score }) => (
          <span
            key={score}
            className={cn(
              'font-num text-num-sm text-text-3 font-normal',
              score === 0 ? 'text-right' : 'text-center',
            )}
          >
            {ratio(score)}
          </span>
        ))}
      </div>
      <div className="text-chip flex justify-between gap-2">
        <span className={cn('flex max-w-2/3 min-w-0 gap-1', axisText.A)}>
          <span className="truncate">A {story.A}</span>
          <span className="shrink-0">{t.aPct}%</span>
        </span>
        <span className={cn('flex max-w-2/3 min-w-0 gap-1', axisText.B)}>
          <span className="truncate">B {story.B}</span>
          <span className="shrink-0">{t.bPct}%</span>
        </span>
      </div>
      <p className="text-caption-regular text-text-3 pt-1.5 text-center text-balance">
        A·B 비율은 중립(5:5) {t.tie}표를 빼고 계산해요 (A {t.a}표 · B {t.b}표)
      </p>
    </div>
  );
}

function BinarySpread({ story, t, mine }: { story: CourtStory; t: Tally; mine: Side | null }) {
  const cell = (side: Side, pct: number) => (
    <div
      className={cn(
        'relative flex h-full min-w-13 items-center px-3',
        side === 'A' ? 'rounded-l-sm rounded-r-xs' : 'justify-end rounded-l-xs rounded-r-sm',
        side === mine
          ? strong[side]
          : side === 'A'
            ? 'bg-[color-mix(in_srgb,var(--color-brand-a)_55%,var(--color-surface))]'
            : 'bg-[color-mix(in_srgb,var(--color-brand-b)_55%,var(--color-surface))]',
      )}
      style={{ flex: pct + ' 1 0' }}
    >
      <b className="font-num text-num-base text-ink font-normal">
        <span className="sr-only">{side}편 </span>
        {pct}%
      </b>
      {side === mine && (
        <span className="absolute bottom-[calc(100%+var(--spacing)*1.5)] left-1/2 -translate-x-1/2">
          <Pin tone={side}>내 선택</Pin>
        </span>
      )}
    </div>
  );
  return (
    <div className="flex flex-col gap-1.5 px-4 pb-4">
      <p className="text-caption-bold text-text-3 text-center">
        전체 판결 분포 · {t.a}표 대 {t.b}표
      </p>
      <div className="flex h-16 gap-0.75 pt-8.5 pb-2">
        {cell('A', t.aPct)}
        {cell('B', t.bPct)}
      </div>
      <div className="text-chip flex justify-between gap-2">
        <span className={cn('truncate', axisText.A)}>A {story.A}</span>
        <span className={cn('truncate text-right', axisText.B)}>B {story.B}</span>
      </div>
    </div>
  );
}

function myLabel(story: CourtStory, t: Tally) {
  const mine = t.mine;
  if (!mine) return '';
  if (story.mode === 'SCALE') {
    if (mine.score !== null) return ratio(mine.score);
    return mine.side ? mine.side + '편' : '5:5';
  }
  return mine.side ? mine.side + ' ' + story[mine.side] : '';
}

function ResultBox({ story, t }: { story: CourtStory; t: Tally }) {
  const side = t.mine?.side ?? null;
  return (
    <section
      aria-label="판결 결과"
      className="border-line-strong overflow-hidden rounded-lg border"
    >
      <Summary story={story} t={t} />
      {t.total > 0 &&
        (story.mode === 'SCALE' ? (
          t.counts && (
            <ScaleSpread story={story} t={t} counts={t.counts} mine={t.mine?.score ?? null} />
          )
        ) : (
          <BinarySpread story={story} t={t} mine={side} />
        ))}
      {t.mine && (
        <div className="border-line flex items-center justify-between gap-3 border-t px-4 py-3">
          <span className="text-body-xs text-text-3">내 판결</span>
          <b className={cn('text-card-title min-w-0 truncate', side ? sideText[side] : 'text-ink')}>
            {myLabel(story, t)}
          </b>
        </div>
      )}
    </section>
  );
}

function Fold({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="border-line-strong bg-surface rounded-sm border">
      <button
        type="button"
        className="text-label-strong text-ink flex min-h-13 w-full items-center gap-2.5 px-4 text-left"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {label}
        <Mask
          src={asset('icon-chevron-down')}
          className={cn(
            'size-5 transition-transform motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
      </button>
      <div
        id={id}
        hidden={!open}
        className="text-body-sm text-text-2 px-4 pb-4 break-keep whitespace-pre-line"
      >
        {children}
      </div>
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="text-card-title text-ink">{children}</h3>;
}

function MyReasons({ mine, tagged }: { mine: NonNullable<Tally['mine']>; tagged: boolean }) {
  if (!mine.reasons.length && !mine.opinion) return null;
  return (
    <section className="flex flex-col gap-2.5">
      <Heading>내가 고른 이유</Heading>
      {mine.reasons.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {mine.reasons.map(({ side, body }, i) => (
            <li
              key={i}
              className={cn(
                'text-label-sm-semi inline-flex min-h-8.5 max-w-full items-center gap-1.5 rounded-[--spacing(4.25)] px-3.25 py-2 leading-[1.35] wrap-anywhere break-keep',
                // 편 색 바탕은 라이트·다크가 같아 글자도 늘 흰색이다.
                side !== 'COMMON'
                  ? pinBg[side] +
                      ' text-[light-dark(var(--color-text-inverse),var(--color-text-1))]'
                  : 'bg-selected-bg text-selected-text',
              )}
            >
              {tagged && <ReasonTag side={side} />}
              {body}
            </li>
          ))}
        </ul>
      )}
      {mine.opinion && <p className="text-body-xs text-text-2">기타 의견: {mine.opinion}</p>}
    </section>
  );
}

function ReasonRows({ rows, tagged }: { rows: Tally['reasons']; tagged: boolean }) {
  // 같은 비율이 여럿이어도 최다는 첫 줄 하나만 표시한다. 아무도 안 골랐으면 표시하지 않는다.
  const max = Math.max(0, ...rows.map((x) => x.pct ?? 0));
  const top = max > 0 ? rows.findIndex((r) => r.pct === max) : -1;
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map(({ side, body, pct }, i) => (
        <li key={i}>
          <div className="flex items-start justify-between gap-2">
            <span className="flex min-w-0 items-start gap-1.5">
              {i === top && (
                <b className="bg-selected-bg text-chip-strong text-surface inline-flex h-4.25 shrink-0 items-center rounded-full px-2">
                  최다
                </b>
              )}
              {tagged && side !== 'COMMON' && (
                <ReasonTag
                  side={side}
                  className={cn('text-label-sm-strong leading-[1.35]', axisText[side])}
                />
              )}
              <span className="text-label-sm-strong text-ink leading-[1.35] wrap-anywhere break-keep">
                {body}
              </span>
            </span>
            <span className="font-num text-text-3 shrink-0 text-[length:var(--text-caption)] leading-[calc(var(--text-label-sm-strong)*1.35)] opacity-80">
              {pct === null ? '—' : Math.round(pct) + '%'}
            </span>
          </div>
          <span
            aria-hidden="true"
            className="bg-fill-soft mt-1.25 block h-1.5 overflow-hidden rounded-full"
          >
            <span
              className="bg-line-strong block h-full rounded-full"
              style={{ width: (pct ?? 0) + '%' }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

function PopularReasons({ story, t }: { story: CourtStory; t: Tally }) {
  const groups =
    story.mode === 'SCALE'
      ? [{ side: null, pct: 0, rows: t.reasons }]
      : (['A', 'B'] as const).map((side) => ({
          side,
          pct: side === 'A' ? t.aPct : t.bPct,
          rows: t.reasons.filter((r) => r.side === side),
        }));
  if (!groups.some((g) => g.rows.length)) return null;
  return (
    <section className="flex flex-col gap-2.5">
      <Heading>많이 고른 이유</Heading>
      {groups.map(
        (group, i) =>
          group.rows.length > 0 && (
            <div key={i} className={cn(i > 0 && 'pt-4')}>
              {group.side && (
                <p className={cn('flex items-baseline justify-between', axisText[group.side])}>
                  <b className="text-label-sm-strong truncate">
                    {group.side} {story[group.side]}
                  </b>
                  <b className="font-num text-num-base font-normal">{group.pct}%</b>
                </p>
              )}
              <div className={cn(group.side && 'pt-1.5')}>
                <ReasonRows rows={group.rows} tagged={!group.side} />
              </div>
            </div>
          ),
      )}
      <p className="text-caption-regular text-text-3 pt-1.5 text-center text-balance">
        이유는 선택이라 고른 사람만 세고, 고른 이유 수를 기준으로 계산해요
      </p>
    </section>
  );
}

export function OpinionList({
  items,
  onReport,
}: {
  items: Opinion[];
  onReport?: (item: Opinion) => void;
}) {
  const hidden = useHiddenOpinions();
  const reportedId = useRef<string | null>(null);
  const [target, setTarget] = useState('');
  return (
    <>
      <ul>
        {items.map((item, i) =>
          item.id && hidden.includes(item.id) ? (
            <li
              key={item.id}
              tabIndex={-1}
              ref={(node) => {
                if (node && reportedId.current === item.id) {
                  reportedId.current = null;
                  requestAnimationFrame(() => node.focus({ preventScroll: true }));
                }
              }}
              role="status"
              className="text-caption-regular text-text-3 py-3"
            >
              신고한 의견을 가렸어요.
            </li>
          ) : (
            <li
              key={item.id ?? i}
              className={cn(
                'relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1',
                item.id && 'pr-11',
                i ? 'border-line border-t py-3' : 'pt-1 pb-3',
              )}
            >
              <span
                className={cn(
                  'bg-fill-soft text-chip-strong row-span-2 mt-px inline-flex h-4.25 items-center self-start rounded-full px-2',
                  item.side ? axisText[item.side] : 'text-text-3',
                )}
              >
                {item.side ?? '5:5'}
                <span className="sr-only">{item.side ? '편' : ' 판결'}</span>
              </span>
              <span className="text-caption-bold text-text-3">{item.name}</span>
              <p className="text-body-sm text-ink col-start-2 break-keep">{item.body}</p>
              <span className="text-caption-sm text-text-4 col-start-2">{item.time}</span>
              {item.id && (
                <button
                  type="button"
                  className="text-text-3 absolute top-[calc(var(--spacing)*-1.5)] right-0 grid size-(--size-hit) place-items-center rounded-full"
                  aria-label={'의견 더 보기: 신고, ' + item.name}
                  onClick={() => (onReport ? onReport(item) : setTarget(item.id!))}
                >
                  <Mask src={asset('icon-more')} className="size-4.5" />
                </button>
              )}
            </li>
          ),
        )}
      </ul>
      {target && (
        <ReportSheet
          targetType="OPINION"
          targetId={target}
          onClose={() => setTarget('')}
          onReported={() => {
            reportedId.current = target;
            hideOpinion(target);
            setTarget('');
          }}
        />
      )}
    </>
  );
}

function Opinions({
  items,
  count,
  hidden,
  onReport,
  onShowAll,
}: {
  items: Opinion[];
  count: number;
  hidden: boolean;
  onReport?: (item: Opinion) => void;
  onShowAll?: () => void;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="text-card-title text-ink flex items-baseline gap-1.5">
        기타 의견
        <span className="font-num text-text-3 text-[length:var(--text-caption)] font-normal">
          {hidden ? 0 : count}
        </span>
      </h3>
      {hidden ? (
        <p role="status" className="text-body-xs text-text-3">
          신고한 의견이라 내 화면에서 가렸어요.
        </p>
      ) : !items.length ? (
        <p className="text-body-xs text-text-3">아직 기타 의견이 없어요.</p>
      ) : (
        <>
          <OpinionList items={items} onReport={onReport} />
          {onShowAll && count > items.length && (
            <button
              type="button"
              className="text-label-sm text-text-2 min-h-(--size-hit) self-center px-3 underline underline-offset-4"
              onClick={onShowAll}
            >
              기타 의견 {count.toLocaleString('ko-KR')}개 모두 보기
            </button>
          )}
        </>
      )}
    </section>
  );
}

function AiRetry({ ai }: { ai: AuthorAi }) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={box}
      tabIndex={-1}
      role="status"
      className="flex min-h-34 flex-col items-center gap-2 px-4 pt-4 pb-4 text-center outline-none"
    >
      {ai.writing ? (
        <>
          <span
            aria-hidden="true"
            className="border-fill-soft-2 border-t-ink size-10 rounded-full border-4 motion-safe:animate-spin"
          />
          <b className="text-button text-ink">AI 판결문을 쓰는 중</b>
          <span
            aria-hidden="true"
            className="bg-fill-soft mt-1 h-3 w-9/10 self-start rounded-sm motion-safe:animate-pulse"
          />
          <span
            aria-hidden="true"
            className="bg-fill-soft h-3 w-7/10 self-start rounded-sm motion-safe:animate-pulse"
          />
        </>
      ) : (
        <>
          <b className="text-button text-ink">AI 판결을 준비하지 못했어요</b>
          {!ai.closed && (
            <button
              type="button"
              disabled={!ai.retriesLeft}
              className="bg-fill-soft text-label-sm text-text-1 relative h-8 rounded-sm px-5 after:absolute after:-inset-1.5 after:content-[''] disabled:cursor-not-allowed disabled:opacity-(--state-disabled)"
              onClick={() => {
                // 누르면 버튼이 사라지므로 초점을 안내로 옮긴다.
                box.current?.focus({ preventScroll: true });
                ai.retry();
              }}
            >
              다시 시도
            </button>
          )}
          <span className="text-caption-regular text-text-3">
            {ai.closed
              ? '마감된 사연은 AI 판결을 다시 시도할 수 없어요'
              : ai.retriesLeft
                ? ai.retriesLeft + '번 더 시도할 수 있어요'
                : '더 이상 다시 시도할 수 없어요'}
          </span>
        </>
      )}
    </div>
  );
}

function AiJudge({ story, t, author }: { story: CourtStory; t: Tally; author?: AuthorView }) {
  // 글쓴이에게 아직 볼 것이 AI 판결뿐이거나 AI 판결이 없으면 펼쳐 둔다.
  const [open, setOpen] = useState(!!author && (!t.total || !t.ai));
  const id = useId();
  const ai = t.ai;
  const scale = story.mode === 'SCALE';
  const aiSide = ai ? leaning(ai.score) : null;
  if (!ai && !author)
    return (
      <section className="border-line-strong flex items-center gap-2.5 rounded-lg border p-4">
        <span
          aria-hidden="true"
          className="bg-fill-soft font-num text-ink grid size-9 shrink-0 place-items-center rounded-sm text-[length:var(--text-caption)]"
        >
          AI
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <b className="text-card-title text-ink">AI 판사는 어떻게 봤을까?</b>
          <span role="status" className="text-caption-regular text-text-3">
            AI 판사가 사연을 읽고 있어요. 잠시 뒤에 다시 열어 주세요.
          </span>
        </span>
      </section>
    );
  const aiLabel = ai && (scale ? ratio(ai.score) : aiSide + '편');
  return (
    <section className="border-line-strong overflow-hidden rounded-lg border">
      <button
        type="button"
        className="grid w-full grid-cols-[--spacing(9)_minmax(0,1fr)_auto_--spacing(5)] items-center gap-x-2.5 p-4 text-left"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span
          aria-hidden="true"
          className="bg-fill-soft font-num text-ink grid size-9 place-items-center rounded-sm text-[length:var(--text-caption)]"
        >
          AI
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <b className="text-card-title text-ink">AI 판사는 어떻게 봤을까?</b>
          <span className="text-caption-regular text-text-3">
            {author ? '글쓴이에게는 등록 직후부터 보여요' : '참고용 의견이에요'}
          </span>
        </span>
        {ai ? (
          <span
            className={cn(
              'bg-fill-soft text-label-sm-strong self-start rounded-full px-2 py-0.5',
              aiSide ? sideText[aiSide] : 'text-ink',
            )}
          >
            <span className="sr-only">AI 판결 </span>
            {scale ? ratio(ai.score) : aiSide}
          </span>
        ) : (
          <span />
        )}
        <Mask
          src={asset('icon-chevron-down')}
          className={cn(
            'text-ink size-5 transition-transform motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
      </button>
      {!ai && author && (
        <div id={id} hidden={!open}>
          <AiRetry ai={author.ai} />
        </div>
      )}
      {ai && (
        <div id={id} hidden={!open} className="flex flex-col gap-1 px-4 pb-4">
          <p className="text-caption-regular text-text-3">
            {t.total > 0 && '사람 ' + ratio(t.head) + ' · '}AI {aiLabel}
            {t.mine && ' · 내 판결과 ' + (t.mine.side === aiSide ? '같은 생각' : '다른 생각')}
          </p>
          <p className="text-body-xs text-ink break-keep">{ai.body}</p>
          <p className="text-caption-sm text-text-4">
            AI 의견, 참고용이에요. 사람을 진단하거나 단정하지 않아요.
          </p>
        </div>
      )}
    </section>
  );
}

// 「조별 과제, 마지막 …」처럼 첫 쉼표 뒤에서 줄을 나눈다.
function titleLines(title: string) {
  const at = title.indexOf(', ');
  return at < 0 ? [title] : [title.slice(0, at + 1), title.slice(at + 2)];
}

// 아직 AI 판결이 없는 글쓴이에게 보여 줄 상태(Figma AI 판사 본문: 작성 중 · 실패).
type AuthorAi = { writing: boolean; closed: boolean; retriesLeft: number; retry: () => void };

// 글쓴이가 자기 사연을 관리할 때 결과 시트에 더하는 내용.
export type AuthorView = {
  // 수정할 수 있는지 알려 주는 줄.
  note: ReactNode;
  footer: ReactNode;
  ai: AuthorAi;
};

export function ResultSheet({
  open,
  story,
  result,
  opinionHidden = false,
  status,
  share,
  author,
  overlay,
  returnFocusRef,
  onClose,
  onNext,
  nextLabel = '다음 사연 판결하기',
  onShowOpinions,
  onReportStory,
  onReportOpinion,
}: {
  open: boolean;
  story: CourtStory;
  // 불러오는 동안에는 null이고 status만 보여 준다.
  result: CourtResult | null;
  opinionHidden?: boolean;
  status?: ReactNode;
  share?: { label: string; start: () => void };
  author?: AuthorView;
  // 시트 위에 겹쳐 그리는 토스트.
  overlay?: ReactNode;
  returnFocusRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
  onNext?: () => void;
  nextLabel?: string;
  // 결과에 담긴 최신 3개보다 의견이 많을 때 전체 목록을 연다.
  onShowOpinions?: () => void;
  // 신고를 연결하지 않은 화면에서는 신고 버튼을 숨긴다.
  onReportStory?: () => void;
  onReportOpinion?: (item: Opinion) => void;
}) {
  const titleId = useId();
  const t = result;
  const left = story.left;
  return (
    <ModalOverlay
      open={open}
      placement="bottom"
      onDismiss={onClose}
      returnFocusRef={returnFocusRef}
      aria-labelledby={titleId}
    >
      <div className="ui-overlay-sheet">
        <div className="ui-overlay-handle" aria-hidden="true" />
        <header className="border-line px-gutter flex-none border-b pb-3">
          <div className="flex h-10.5 items-center gap-2 pt-2">
            <span
              className="text-caption-bold inline-flex h-7 items-center gap-1 rounded-full px-3 whitespace-nowrap"
              style={{
                background: 'var(--category-' + story.category + '-bg)',
                color: 'var(--category-' + story.category + '-fg)',
              }}
            >
              <Mask
                src={'/court/' + encodeURIComponent('cat-' + story.category) + '.svg'}
                className="size-3.25"
              />
              {story.category}
            </span>
            <span
              className={cn(
                'text-caption-bold inline-flex h-7 items-center gap-0.75 whitespace-nowrap',
                left.soon ? 'text-status-danger' : 'text-text-3',
              )}
            >
              <Mask src={asset('icon-clock')} className="size-3" />
              {left.text !== '마감' && <span className="sr-only">마감까지 </span>}
              <span suppressHydrationWarning>{left.text}</span>
            </span>
            <span className="min-w-1 flex-1" />
            {share && (
              <button
                type="button"
                className="text-ink relative grid size-8.5 shrink-0 place-items-center rounded-full after:absolute after:-inset-1.25 after:content-['']"
                aria-label={share.label}
                onClick={share.start}
              >
                <Mask src={asset('icon-share')} className="size-5.25" />
              </button>
            )}
            <button
              type="button"
              className="text-ink grid size-(--size-hit) shrink-0 place-items-center rounded-full"
              aria-label="닫기"
              onClick={onClose}
            >
              <Mask src={asset('icon-close')} className="size-5" />
            </button>
          </div>
          <h2
            id={titleId}
            tabIndex={-1}
            data-overlay-initial-focus
            className="text-title-sm text-ink pt-2 text-center break-keep"
          >
            {titleLines(story.title).map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))}
          </h2>
          {story.A && (
            <p className="text-label-sm-strong grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-baseline gap-1.5 pt-1">
              <span className={cn('truncate text-right', sideText.A)}>A {story.A}</span>
              <span className="text-chip text-text-3">VS</span>
              <span className={cn('truncate', sideText.B)}>B {story.B}</span>
            </p>
          )}
        </header>
        <div
          className="px-gutter flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain pt-4 pb-6 *:shrink-0"
          tabIndex={0}
          aria-labelledby={titleId}
        >
          {status}
          {t && (
            <>
              <ResultBox story={story} t={t} />
              {story.body && <Fold label="사연 다시 보기">{story.body}</Fold>}
              {t.mine && <MyReasons mine={t.mine} tagged={story.mode === 'SCALE'} />}
              {(!author || t.total > 0) && (
                <>
                  <PopularReasons story={story} t={t} />
                  <Opinions
                    items={t.opinions}
                    count={t.opinionCount}
                    hidden={opinionHidden}
                    onReport={onReportOpinion}
                    onShowAll={onShowOpinions}
                  />
                </>
              )}
              <AiJudge story={story} t={t} author={author} />
              {author?.note}
              <p className="text-caption-regular text-text-3">
                판결 결과는 재미·참고용이며 법적 효력이 없어요.
              </p>
            </>
          )}
          {onReportStory && (
            <button
              type="button"
              className="text-caption-regular text-text-3 min-h-(--size-hit) self-start px-2"
              onClick={onReportStory}
            >
              이 사연 신고하기
            </button>
          )}
        </div>
        {(!author || author.footer) && (
          <div className="border-line px-gutter flex-none border-t pt-3 pb-4">
            {author ? (
              author.footer
            ) : (
              <Button className="w-full" onClick={onNext}>
                {nextLabel}
              </Button>
            )}
          </div>
        )}
      </div>
      {overlay}
    </ModalOverlay>
  );
}
