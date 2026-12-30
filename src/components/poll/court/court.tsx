'use client';

// Figma 「판결탭」(142:23068)과 HTML 시안 판결 탭. 판정 규칙은 verdict.ts에 있다.
// court.css의 `.court h2`·`.court input`은 레이어 밖 규칙이라 겹치는 속성만 `!`로 덮는다.
import Image from 'next/image';
import {
  LazyMotion,
  animate,
  domAnimation,
  m,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'motion/react';
import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { Button } from '@/components/ui/button';
import type { CourtStory, ReasonChoice, ReasonSide } from './model';
import type { PassMethod } from './flow';
import {
  dragCommit,
  leaning,
  moods,
  ratio,
  readDrag,
  strength,
  verdictLabel,
  type DragRead,
  type Mood,
} from './verdict';

const asset = (name: string) => '/court/' + encodeURIComponent(name) + '.svg';
const cn = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

// 단색 아이콘은 원본 SVG를 마스크로 써서 테마 글자색을 따른다.
function Icon({ name, className }: { name: string; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block shrink-0 bg-current mask-contain mask-center mask-no-repeat',
        className,
      )}
      style={{ maskImage: 'url("' + asset(name) + '")' }}
    />
  );
}

export function Face({ side, mood }: { side: 'A' | 'B'; mood: Mood }) {
  return (
    <Image
      className="size-21"
      src={asset('face-' + side.toLowerCase() + '-' + mood)}
      width={84}
      height={84}
      alt=""
      unoptimized
      draggable={false}
    />
  );
}

function Side({ story, side }: { story: CourtStory; side: 'A' | 'B' }) {
  const face = side === 'A' ? 'side-a' : story.mode === 'BINARY' ? 'side-b' : 'side-b-scale';
  return (
    <span className={cn('flex min-w-0 flex-col gap-1', side === 'B' && 'items-end text-right')}>
      <Image
        src={asset(face)}
        width={24}
        height={side === 'A' ? 24 : 27}
        alt=""
        unoptimized
        draggable={false}
      />
      <b className="text-label text-ink break-keep">
        <span className="sr-only">{side}편 </span>
        {story[side]}
      </b>
    </span>
  );
}

const actionClass = cn(
  'relative grid size-8.5 shrink-0 place-items-center rounded-full bg-fill-soft text-ink',
  'after:absolute after:-inset-1.25 after:content-[""]',
);

export function CardActions({
  share,
  more,
}: {
  share?: { label: string; start: () => void };
  more?: () => void;
}) {
  return (
    <>
      {share && (
        <button
          type="button"
          className={actionClass}
          aria-label={share.label}
          onClick={share.start}
        >
          <Icon name="icon-share" className="size-4.5" />
        </button>
      )}
      {more && (
        <button type="button" className={actionClass} aria-label="사연 메뉴 열기" onClick={more}>
          <Icon name="icon-more" className="size-4.5" />
        </button>
      )}
    </>
  );
}

export function VerdictCard({
  story,
  count,
  actions,
  onReadAll,
}: {
  story: CourtStory;
  count: number;
  actions?: ReactNode;
  onReadAll: () => void;
}) {
  const binary = story.mode === 'BINARY';
  const left = story.left;
  const body = useRef<HTMLParagraphElement>(null);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const check = () => setCut(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [story.body]);
  return (
    <>
      <div className="px-gutter flex flex-col gap-2.5 py-4">
        <div className="flex items-center gap-2">
          <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
            <span
              className="text-chip inline-flex h-(--size-chip) items-center gap-1 rounded-full px-(--space-chip-x) whitespace-nowrap"
              style={{
                background: 'var(--category-' + story.category + '-bg)',
                color: 'var(--category-' + story.category + '-fg)',
              }}
            >
              <Icon name={'cat-' + story.category} className="size-3.25" />
              {story.category}
            </span>
            <span
              className={cn(
                'text-chip inline-flex h-(--size-chip) items-center gap-0.75 whitespace-nowrap',
                left.soon ? 'text-soon-text' : 'text-text-3',
              )}
            >
              <Icon name="icon-clock" className="size-3" />
              <span className="sr-only">마감까지 </span>
              <span suppressHydrationWarning>{left.text}</span>
            </span>
          </span>
          {actions}
        </div>
        <h2
          className={cn(
            'text-ink pt-1 text-center text-balance break-keep',
            binary ? 'text-title-md!' : 'text-title-sm!',
          )}
        >
          {story.title}
        </h2>
      </div>
      <div className="px-gutter flex min-h-0 flex-1 flex-col gap-3 pb-4">
        <div className="border-line grid grid-cols-[minmax(0,1fr)_--spacing(7.5)_minmax(0,1fr)] items-start gap-2 border-b pb-4">
          <Side story={story} side="A" />
          <span className={cn('flex flex-col items-center', binary ? 'gap-2' : 'gap-1.5')}>
            <i
              className={cn(
                'bg-selected-bg text-selected-text relative flex h-(--size-chip) items-center rounded-full px-2.5 whitespace-nowrap not-italic',
                binary ? 'text-caption' : 'text-meta-strong',
              )}
            >
              {binary ? '양자택일' : '정도형'}
              <span
                aria-hidden="true"
                className="bg-selected-bg absolute top-[calc(100%-1px)] left-1/2 size-1.5 -translate-x-1/2 rotate-180 mask-contain mask-center mask-no-repeat"
                style={{ maskImage: 'url("/court/bubble-tail.svg")' }}
              />
            </i>
            <b
              aria-hidden="true"
              className="font-num text-text-4 text-[length:--spacing(3.25)] leading-[--spacing(3.25)] font-normal tracking-[-0.02em]"
            >
              {binary ? 'VS' : '?:?'}
            </b>
          </span>
          <Side story={story} side="B" />
        </div>
        <section className="relative flex min-h-0 flex-1 flex-col pt-1">
          <p
            ref={body}
            className="text-body-reading text-text-2 min-h-0 flex-1 overflow-hidden break-keep whitespace-pre-line"
            style={{
              maskImage:
                'linear-gradient(to bottom, black calc(100% - var(--space-8)), transparent)',
            }}
          >
            {story.body}
          </p>
          {cut && (
            <button
              type="button"
              className={cn(
                'text-label-sm text-text-2 min-h-(--size-hit) self-center px-3 underline underline-offset-4',
              )}
              onClick={onReadAll}
              onPointerDown={(e) => e.stopPropagation()}
            >
              사연 전체 보기
            </button>
          )}
        </section>
        <div className="border-line flex items-center justify-between border-t pt-3 [@media(max-height:45.25rem)]:hidden">
          <b className="text-label text-ink">어느 쪽일까요?</b>
          <span className="text-caption text-text-3">
            <b className="font-num text-focus font-normal">{count.toLocaleString()}</b>명 판결
          </span>
        </div>
      </div>
    </>
  );
}

// 강도별 배경 진하기. 시안 코드와 같다(6:4 30% … 10:0 100%).
const tints = [0, 30, 50, 68, 86, 100];
const tint = (side: 'A' | 'B', pct: number) =>
  'color-mix(in srgb, var(--color-brand-' + side.toLowerCase() + ') ' + pct + '%, transparent)';
const big =
  'block text-center font-num text-display-lg leading-[0.9] tracking-[-0.05em] text-ink whitespace-nowrap';
// 콜론·「편」은 큰 숫자의 절반 크기로 올려 붙인다.
const half =
  'mx-0.5 text-[calc(var(--text-display-lg)/2)] opacity-50 [vertical-align:--spacing(5.5)]';
const label = 'rounded-full bg-surface px-3 py-1 text-title-xs text-ink whitespace-nowrap';

function VerdictOverlay({
  read,
  binary,
  opacity,
}: {
  read: DragRead;
  binary: boolean;
  opacity: MotionValue<number>;
}) {
  let background: string;
  let content: ReactNode;
  if (read.kind === 'pass') {
    background = 'color-mix(in srgb, var(--color-fill-soft-2) 92%, transparent)';
    content = (
      <>
        <Faces mood={moods(null)} />
        <b className="font-body text-display-md text-ink block leading-[0.9] font-black tracking-[-0.025em]">
          패스
        </b>
        <span className={label}>{read.ready ? '놓으면 패스할게요' : '끝까지 내리면 패스'}</span>
      </>
    );
  } else if (binary) {
    const side = leaning(read.score) ?? 'A';
    background = tint(side, read.ready ? 86 : 50);
    content = (
      <>
        <Faces mood={moods(side === 'A' ? 9 : 1)} />
        <b className={big}>
          {side}
          <small className={cn(half, 'font-body font-black')}>편</small>
        </b>
        <span className={label}>
          {read.ready ? verdictLabel(read.score, true) : '조금 더 밀어 주세요'}
        </span>
      </>
    );
  } else {
    const side = leaning(read.score);
    const level = strength(read.score);
    background = side
      ? tint(side, tints[level])
      : 'linear-gradient(0deg, transparent, color-mix(in srgb, color-mix(in srgb, var(--color-ink-brand) 33%, var(--color-surface)) 90%, transparent))';
    content = (
      <>
        <Faces mood={moods(read.score)} />
        <b className={big}>
          {read.score}
          <small className={half}>:</small>
          {10 - read.score}
        </b>
        <span className={label}>
          {read.ready
            ? verdictLabel(read.score, false)
            : side
              ? ratio(read.score) + ' ' + side + '편, 조금 더 밀어 주세요'
              : '5:5, 조금 더 올려 주세요'}
        </span>
        {level > 0 && (
          <span className="flex gap-1.5 pt-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <i
                key={n}
                className={cn(
                  'h-2 w-6.5 rounded-sm',
                  n <= level
                    ? 'bg-ink-brand'
                    : 'bg-[color-mix(in_srgb,var(--color-ink)_18%,transparent)]',
                )}
              />
            ))}
          </span>
        )}
      </>
    );
  }
  return (
    <m.div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-2 flex flex-col items-center justify-center gap-1.5"
      style={{ opacity, background }}
    >
      {content}
    </m.div>
  );
}

function Faces({ mood }: { mood: { A: Mood; B: Mood } }) {
  return (
    <span className="flex gap-4 pb-1">
      <Face side="A" mood={mood.A} />
      <Face side="B" mood={mood.B} />
    </span>
  );
}

const cardClass = cn(
  'absolute inset-0 flex flex-col overflow-hidden rounded-xl border border-line bg-surface text-ink',
  'shadow-[0_24px_40px_-28px_color-mix(in_srgb,var(--color-ink-brand)_35%,transparent)]',
);

// 카드 더미. 뒤 카드는 0.95·0.9배로 줄인 빈 카드다.
export function CardDeck({ children }: { children: ReactNode }) {
  // 주소창이 보이는 폰처럼 낮은 화면(724px 이하)에서는 카드를 더 줄여 아래 버튼이 탭에 가리지 않게 한다.
  // 판결 화면이 세로 flex면 남은 높이를 채우고, 아니면 화면 높이에서 위아래 영역을 뺀다.
  return (
    <div className="relative mb-5 h-[calc(100dvh-(--spacing(107.5)))] max-h-160 min-h-90 flex-1 [@media(max-height:45.25rem)]:min-h-77">
      <div
        aria-hidden="true"
        className={cn(
          cardClass,
          'origin-bottom translate-y-6 scale-90 bg-[color-mix(in_srgb,var(--color-surface)_74%,var(--color-bg-arena))]',
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          cardClass,
          'origin-bottom translate-y-3 scale-95 bg-[color-mix(in_srgb,var(--color-surface)_88%,var(--color-bg-arena))]',
        )}
      />
      {children}
    </div>
  );
}

type Offset = { dx: number; dy: number };
const springFor = (reduce: boolean | null) =>
  reduce ? ({ duration: 0 } as const) : ({ type: 'spring', stiffness: 420, damping: 22 } as const);

// 앞 카드. 손가락을 따라 움직이고, 방향과 거리로 비율·패스를 고른다.
// 위치는 motion 값으로만 바꿔서 움직이는 동안 화면 전체를 다시 그리지 않는다.
export type CardHandle = { pass: () => void };

export function SwipeCard({
  ref,
  binary,
  locked,
  holding,
  describedBy,
  onPick,
  onPass,
  onOpen,
  onTouch,
  children,
}: {
  // 아래 패스 버튼도 카드를 내리는 동작으로 넘긴다.
  ref?: Ref<CardHandle>;
  binary: boolean;
  locked: boolean;
  holding: boolean;
  describedBy?: string;
  onPick: (score: number, via: 'swipe' | 'button') => void;
  // false면 패스하지 못한 것이다.
  // left는 카드가 다 내려가면 끝난다. 요청은 그동안 미리 보낸다.
  onPass: (via: PassMethod, left: Promise<void>) => Promise<boolean>;
  onOpen: () => void;
  // 카드를 움직이기 시작했다.
  onTouch?: () => void;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const dx = useMotionValue(0);
  const dy = useMotionValue(0);
  const y = useTransform(dy, (v) => v * 0.6);
  const rotate = useTransform(dx, (v) => v / 18);
  const fade = useMotionValue(1);
  const shade = useMotionValue(0);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const [read, setRead] = useState<DragRead | null>(null);
  const [dragging, setDragging] = useState(false);
  const spring = springFor(reduce);
  const leaving = useRef(false);

  // Next는 떠난 화면을 숨겨 두었다가 다시 보여 준다. 돌아왔을 때 카드가 비어 있지 않게 떠날 때 되돌린다.
  useLayoutEffect(
    () => () => {
      leaving.current = false;
      dx.jump(0);
      dy.jump(0);
      fade.jump(1);
    },
    [dx, dy, fade],
  );

  // 확인 창을 닫으면 제자리로 돌아온다.
  useEffect(() => {
    if (holding) return;
    animate(dx, 0, springFor(reduce));
    animate(dy, 0, springFor(reduce));
  }, [holding, dx, dy, reduce]);

  function track(offset: Offset) {
    const next = readDrag(offset.dx, offset.dy, binary);
    const distance = Math.hypot(offset.dx, offset.dy);
    if (next)
      shade.set(
        next.kind === 'pass'
          ? Math.min(1, 0.45 + (distance / (dragCommit * 1.6)) * 0.55)
          : Math.min(1, 0.55 + (distance / dragCommit) * 0.45),
      );
    // 구역이나 판결 가능 여부가 바뀔 때만 다시 그린다.
    setRead((prev) =>
      prev?.kind === next?.kind &&
      prev?.ready === next?.ready &&
      (prev?.kind !== 'score' || next?.kind !== 'score' || prev.score === next.score)
        ? prev
        : next,
    );
    return next;
  }
  async function leave(via: PassMethod) {
    // 다음 사연으로 넘어갈 때까지 다시 움직이거나 패스하지 못한다.
    if (leaving.current) return;
    leaving.current = true;
    const button = via === 'button';
    const out = reduce
      ? { duration: 0.15 }
      : button
        ? { duration: 0.3, ease: [0.4, 0, 0.6, 1] as const }
        : { duration: 0.35, ease: [0.2, 0.8, 0.2, 1] as const };
    if (!reduce) animate(dy, button ? 320 : 1200, out);
    const left = animate(fade, 0, out).then(() => {});
    const [passed] = await Promise.all([onPass(via, left), left]);
    if (passed) return;
    // 패스하지 못했으면 카드를 제자리에 돌려놓는다.
    leaving.current = false;
    setRead(null);
    dx.jump(0);
    animate(dy, 0, spring);
    animate(fade, 1, { duration: reduce ? 0 : 0.2 });
  }
  useImperativeHandle(ref, () => ({ pass: () => void leave('button') }));
  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if (locked || leaving.current || !e.isPrimary || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    dx.stop();
    dy.stop();
    setRead(null);
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: PointerEvent<HTMLElement>) {
    const origin = start.current;
    if (origin?.id !== e.pointerId) return;
    const offset = { dx: e.clientX - origin.x, dy: e.clientY - origin.y };
    dx.set(offset.dx);
    dy.set(offset.dy);
    if (track(offset)) onTouch?.();
  }
  function release(e: PointerEvent<HTMLElement>) {
    const origin = start.current;
    if (origin?.id !== e.pointerId) return;
    start.current = null;
    setDragging(false);
    const offset = { dx: e.clientX - origin.x, dy: e.clientY - origin.y };
    const result = track(offset);
    if (result?.ready && result.kind === 'pass') return void leave('swipe');
    if (result?.ready && result.kind === 'score') {
      // 확인 창이 열린 동안 고른 쪽으로 조금 기울어 있다.
      const length = Math.hypot(offset.dx, offset.dy) || 1;
      animate(dx, (offset.dx / length) * 46, spring);
      animate(dy, ((offset.dy / length) * 20) / 0.6, spring);
      onPick(result.score, 'swipe');
      return;
    }
    setRead(null);
    animate(dx, 0, spring);
    animate(dy, 0, spring);
  }
  function onPointerCancel() {
    start.current = null;
    setDragging(false);
    setRead(null);
    animate(dx, 0, spring);
    animate(dy, 0, spring);
  }
  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (locked || leaving.current || e.target !== e.currentTarget) return;
    const keys: Record<string, number> = binary
      ? { ArrowLeft: 10, ArrowRight: 0 }
      : { ArrowLeft: 7, ArrowRight: 3, ArrowUp: 5 };
    if (e.key in keys) {
      e.preventDefault();
      onPick(keys[e.key], 'button');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      void leave('keyboard');
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen();
    }
  }

  return (
    <LazyMotion features={domAnimation} strict>
      {/* 새 카드는 뒤 카드 자리(0.95배)에서 앞으로 올라온다. */}
      <m.div
        className="absolute inset-0 origin-bottom"
        initial={reduce ? false : { scale: 0.95, y: 12, opacity: 0.6 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <m.article
          className={cn(
            cardClass,
            locked
              ? 'touch-auto select-text'
              : 'cursor-grab touch-none select-none active:cursor-grabbing',
          )}
          style={{ x: dx, y, rotate, opacity: fade }}
          tabIndex={locked ? undefined : 0}
          aria-roledescription="판결 카드"
          aria-describedby={locked ? undefined : describedBy}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={release}
          onPointerCancel={onPointerCancel}
          onKeyDown={onKeyDown}
        >
          {children}
          {read && (dragging || holding) && (
            <VerdictOverlay read={read} binary={binary} opacity={shade} />
          )}
        </m.article>
      </m.div>
    </LazyMotion>
  );
}

const pickClass = cn(
  'flex min-h-(--size-btn-lg) min-w-0 items-center justify-center rounded-lg border px-2.5 py-1.5 text-ink',
  'active:scale-97 motion-reduce:active:scale-100',
);

export function ChoiceButtons({
  story,
  onPick,
}: {
  story: CourtStory;
  onPick: (score: number) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="버튼으로 판결하기">
      {(['A', 'B'] as const).map((side) => (
        <button
          key={side}
          type="button"
          className={cn(
            pickClass,
            side === 'A'
              ? 'border-[color-mix(in_srgb,var(--color-brand-a)_45%,transparent)] bg-[color-mix(in_srgb,var(--color-brand-a)_10%,var(--color-surface))]'
              : 'border-[color-mix(in_srgb,var(--color-brand-b)_45%,transparent)] bg-[color-mix(in_srgb,var(--color-brand-b)_10%,var(--color-surface))]',
          )}
          aria-label={side + '편 ' + story[side] + ' 선택'}
          onClick={() => onPick(side === 'A' ? 10 : 0)}
        >
          <b className="text-label-sm-strong truncate">
            <span className={side === 'A' ? 'text-brand-a' : 'text-brand-b'}>{side}</span> ·{' '}
            {story[side]}
          </b>
        </button>
      ))}
    </div>
  );
}

// 카드 아래의 패스. 회색 배경 위에 놓여 흰 바탕과 테두리로 구분한다.
export function PassButton({ onPass }: { onPass: () => void }) {
  return (
    <Button
      variant="secondary"
      className="border-line border [--button-bg:var(--color-surface)]!"
      onClick={onPass}
    >
      패스
    </Button>
  );
}

// 막대는 값만 정한다. 확인 창은 「판결하기」가 연다.
export function RatioSlider({
  story,
  score,
  onChange,
}: {
  story: CourtStory;
  score: number;
  onChange: (score: number) => void;
}) {
  // 왼쪽 끝이 10:0(A), 오른쪽 끝이 0:10(B)이다. 손잡이 중심은 반지름만큼 안쪽에서 움직인다.
  const side = leaning(score);
  const at =
    'calc(var(--spacing) * 2.75 + ' + (10 - score) / 10 + ' * (100% - var(--spacing) * 5.5))';
  return (
    <div className="border-line bg-surface grid gap-2 rounded-xl border px-3.5 py-2 shadow-[0_8px_20px_-14px_color-mix(in_srgb,var(--color-ink-brand)_35%,transparent)] [@media(max-height:45.25rem)]:gap-0 [@media(max-height:45.25rem)]:py-1">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2">
        <span className="text-caption-bold text-a-axis truncate">A {story.A}</span>
        <b
          aria-hidden="true"
          className="font-num text-num text-text-1 flex items-center font-normal"
        >
          {score}
          <small className="text-text-3 text-[length:var(--text-label)]">:</small>
          {10 - score}
        </b>
        <span className="text-caption-bold text-b-axis truncate text-right">B {story.B}</span>
      </div>
      <div className="group relative h-(--size-hit)">
        <span className="bg-bg-arena absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full" />
        {side && (
          <span
            aria-hidden="true"
            className={cn(
              'absolute top-1/2 h-2 -translate-y-1/2 rounded-full',
              side === 'A' ? 'bg-brand-a right-0' : 'bg-brand-b left-0',
            )}
            style={side === 'A' ? { left: at } : { width: at }}
          />
        )}
        <span
          aria-hidden="true"
          className={cn(
            'border-ink bg-surface pointer-events-none absolute top-1/2 size-5.5 -translate-1/2 rounded-full border-2',
            'shadow-[0_0_7px_2px_color-mix(in_srgb,var(--color-ink)_15%,transparent)]',
            'group-has-focus-visible:outline-focus group-has-focus-visible:outline-2 group-has-focus-visible:outline-offset-2',
          )}
          style={{ left: at } as CSSProperties}
        />
        <input
          type="range"
          min={0}
          max={10}
          step={1}
          value={10 - score}
          className="absolute inset-0 m-0! h-full! min-h-0! w-full cursor-pointer appearance-none border-0! p-0! opacity-0 [&::-moz-range-thumb]:size-5.5 [&::-webkit-slider-thumb]:size-5.5 [&::-webkit-slider-thumb]:appearance-none"
          aria-label="판결 비율. 왼쪽 끝은 10대0 A편, 오른쪽 끝은 0대10 B편이에요"
          aria-valuetext={score + '대' + (10 - score)}
          onChange={(e) => onChange(10 - e.target.valueAsNumber)}
        />
      </div>
    </div>
  );
}

export function CourtHint({ binary }: { binary: boolean }) {
  return (
    <p className="bg-ink text-caption-bold text-surface self-center rounded-full px-3 py-1 [@media(max-height:45.25rem)]:relative [@media(max-height:45.25rem)]:-mt-5">
      {binary ? '카드를 밀거나 아래 버튼으로 판결해요' : '카드를 밀거나 막대로 정한 뒤 판결해요'}
    </p>
  );
}

// 판결 확인 창의 이유 고르기. 기운 쪽 편 색으로 칠하고, 5:5와 정도형 공통 이유는 회색이다.
// 글이 길면 줄을 바꾼다. 모서리는 한 줄 높이의 절반이라 한 줄이면 알약, 여러 줄이어도 글자를 깎지 않는다.
const reasonClass =
  'relative inline-flex min-h-9 max-w-full items-center rounded-[--spacing(4.5)] px-3 py-2 text-left text-label-sm-semi leading-[1.35] break-keep wrap-anywhere text-ink after:absolute after:-inset-1 after:content-[""] aria-pressed:text-label-sm-strong';
const reasonTone = {
  A: 'bg-[color-mix(in_srgb,var(--color-brand-a)_14%,var(--color-surface))] aria-pressed:bg-brand-a-sel aria-pressed:text-[light-dark(var(--color-text-inverse),var(--color-text-1))]',
  B: 'bg-[color-mix(in_srgb,var(--color-brand-b)_16%,var(--color-surface))] aria-pressed:bg-brand-b-sel aria-pressed:text-[light-dark(var(--color-text-inverse),var(--color-text-1))]',
  none: 'bg-fill-soft aria-pressed:bg-selected-bg aria-pressed:text-selected-text',
};
const otherTone = {
  A: 'aria-pressed:bg-brand-a-sel aria-pressed:text-[light-dark(var(--color-text-inverse),var(--color-text-1))]',
  B: 'aria-pressed:bg-brand-b-sel aria-pressed:text-[light-dark(var(--color-text-inverse),var(--color-text-1))]',
  none: 'aria-pressed:bg-selected-bg aria-pressed:text-selected-text',
};

// 이유 앞의 A·B 글자. 색만으로 편을 구분하지 않게 한다.
export function ReasonTag({ side, className }: { side: ReasonSide; className?: string }) {
  if (side === 'COMMON') return null;
  return (
    <b className={cn('shrink-0', className)}>
      {side}
      <span className="sr-only">편</span>
    </b>
  );
}

export function ReasonPicker({
  side,
  tagged,
  reasons,
  picked,
  onToggle,
  other,
  onOther,
  children,
}: {
  side: 'A' | 'B' | null;
  // 정도형은 양쪽 이유가 한 목록에 있어 이유마다 편을 표시한다.
  tagged: boolean;
  reasons: ReasonChoice[];
  picked: number[];
  onToggle: (index: number) => void;
  other: boolean;
  onOther: () => void;
  children?: ReactNode;
}) {
  const otherSide = tagged ? 'none' : (side ?? 'none');
  return (
    <div className="mt-3.5 text-left" role="group" aria-labelledby="court-why">
      <p
        id="court-why"
        className="text-label-strong text-ink mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
      >
        어떤 이유가 컸나요?
        <span className="bg-fill-soft text-caption-sm-semi text-text-3 rounded-full px-2 py-0.5">
          선택 · 여러 개
        </span>
        {reasons.length > 0 && (
          <span className="text-caption-regular text-text-3">AI가 만든 선택지예요</span>
        )}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {reasons.map((reason, i) => (
          <button
            key={i}
            type="button"
            className={cn(
              reasonClass,
              'group gap-1.5',
              reasonTone[reason.side === 'COMMON' ? 'none' : reason.side],
            )}
            aria-pressed={picked.includes(i)}
            onClick={() => onToggle(i)}
          >
            {tagged && (
              <ReasonTag
                side={reason.side}
                className={cn(
                  'group-aria-pressed:text-inherit',
                  reason.side === 'A' ? 'text-a-text' : 'text-b-text',
                )}
              />
            )}
            {reason.body}
          </button>
        ))}
        <button
          type="button"
          className={cn(
            reasonClass,
            'border-line border-(length:--border-width-medium) border-dashed bg-transparent aria-pressed:border-transparent',
            otherTone[otherSide],
          )}
          aria-pressed={other}
          aria-expanded={other}
          onClick={onOther}
        >
          기타
        </button>
      </div>
      {children}
    </div>
  );
}

export function ConfirmNote() {
  return (
    <p className="text-caption text-text-3 mt-3.5 text-center text-balance">
      판결을 제출하면 바꿀 수 없어요
    </p>
  );
}
