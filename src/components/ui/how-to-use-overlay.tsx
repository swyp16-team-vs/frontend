'use client';

import { useState, useEffect, useRef, useCallback, useId } from 'react';
import { useFirstGuide } from '../poll/device-store';
import { Button } from './button';
import { ModalOverlay } from './modal-overlay';

// Zone definitions from prototype
type Zone = { k: string; a: number; from: number; to: number; skip: boolean };
const ZONES: Zone[] = [
  { k: 't', a: 5, from: 75, to: 105, skip: false },
  { k: 'a6', a: 6, from: 105, to: 140, skip: false },
  { k: 'a7', a: 7, from: 140, to: 188, skip: false },
  { k: 'a8', a: 8, from: 188, to: 214, skip: false },
  { k: 'a9', a: 9, from: 214, to: 236, skip: false },
  { k: 'a10', a: 10, from: 236, to: 258, skip: false },
  { k: 'skip', a: 0, from: 258, to: 282, skip: true },
  { k: 'b10', a: 0, from: 282, to: 304, skip: false },
  { k: 'b9', a: 1, from: 304, to: 326, skip: false },
  { k: 'b8', a: 2, from: 326, to: 352, skip: false },
  { k: 'b7', a: 3, from: 352, to: 400, skip: false },
  { k: 'b6', a: 4, from: 40, to: 75, skip: false },
];

// Pre-compute SVG tick positions (center: 180,175; R=146)
const CX = 180,
  CY = 175,
  R = 146;
const TICKS = ZONES.map((z) => {
  const mid = ((z.from + z.to) / 2) * (Math.PI / 180);
  const ux = Math.cos(mid),
    uy = -Math.sin(mid);
  return {
    k: z.k,
    x1: CX + ux * R,
    y1: CY + uy * R,
    x2: CX + ux * (R + 6),
    y2: CY + uy * (R + 6),
    tx: CX + ux * (R + 19),
    ty: CY + uy * (R + 19) + 3.5,
    label: z.skip ? '패스' : `${z.a}:${10 - z.a}`,
  };
});

function zoneDir(k: string) {
  const z = ZONES.find((x) => x.k === k)!;
  const mid = ((z.from + z.to) / 2) * (Math.PI / 180);
  return { ux: Math.cos(mid), uy: -Math.sin(mid) };
}

function zoneInfo(k: string) {
  const z = ZONES.find((x) => x.k === k)!;
  return {
    label: z.skip ? '패스' : `${z.a}:${10 - z.a}`,
    pct: z.skip ? 50 : 100 - z.a * 10,
  };
}

const MINDIST = 70;
const T = MINDIST * 1.35; // drag distance ~94.5px
const FLY = MINDIST * 5.2; // fly-out distance ~364px
const SEQ = ['t', 'b6', 'b7', 'b8', 'a7', 'a10', 'skip'];
const GO = 340,
  HOLD = 260,
  OUT = 300,
  IN = 260,
  PAUSE = 260;

export function HelpButton() {
  const [open, setOpen] = useState(false);
  const [, markSeen] = useFirstGuide();

  return (
    <>
      <button
        type="button"
        aria-label="조작 방법 보기"
        onClick={() => setOpen(true)}
        className="gnb-help-ping flex size-[34px] shrink-0 items-center justify-center rounded-full bg-[var(--color-selected-bg)] shadow-[0_4px_10px_-4px_rgba(0,0,0,0.35)]"
      >
        <span
          aria-hidden
          className="text-[15px] leading-[1.35] font-extrabold tracking-[-0.375px] text-[var(--color-selected-text)]"
        >
          ?
        </span>
      </button>
      <HowToUseOverlay
        open={open}
        onClose={() => {
          markSeen();
          setOpen(false);
        }}
      />
    </>
  );
}

// 다른 창(공유 링크의 결과, 로그인 안내 등)이 열려 있으면 닫힐 때까지 기다린다.
const GUIDE_WAIT_MS = 500;

// 판결 화면에 처음 들어온 기기에 안내를 한 번 연다. 「?」로 이미 봤으면 열지 않는다.
export function FirstGuide() {
  const [first, markSeen] = useFirstGuide();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!first) return;
    const timer = setInterval(() => {
      if (document.querySelector('dialog[open]')) return;
      clearInterval(timer);
      setReady(true);
    }, GUIDE_WAIT_MS);
    return () => clearInterval(timer);
  }, [first]);

  return <HowToUseOverlay open={first && ready} onClose={markSeen} />;
}

type CardState = { dx: number; dy: number; opacity: number; entering: boolean };

export function HowToUseOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const titleId = useId();
  const [activeZone, setActiveZone] = useState<string | null>(null);
  const [card, setCard] = useState<CardState>({ dx: 0, dy: 0, opacity: 1, entering: false });
  const [ratio, setRatio] = useState('5:5');
  const [sliderPct, setSliderPct] = useState(50);
  const rafRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const stopAnim = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    clearTimeout(timerRef.current);
  }, []);

  useEffect(() => {
    if (!open) {
      stopAnim();
      return;
    }
    // 동작 줄이기를 켠 기기에는 멈춘 그림과 설명만 보여 준다.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let idx = 0;
    const easeOut = (u: number) => 1 - Math.pow(1 - u, 3);
    const easeIn = (u: number) => u * u;

    const one = () => {
      const key = SEQ[idx % SEQ.length];
      idx++;
      const { ux, uy } = zoneDir(key);
      const info = zoneInfo(key);
      let marked = false;
      const t0 = performance.now();

      const step = (now: number) => {
        const t = now - t0;
        if (t < GO) {
          const d = T * easeOut(t / GO);
          setCard({ dx: ux * d, dy: uy * d, opacity: 1, entering: false });
          if (!marked && d > MINDIST * 0.7) {
            marked = true;
            setActiveZone(key);
            setRatio(info.label);
            setSliderPct(info.pct);
          }
        } else if (t < GO + HOLD) {
          setCard({ dx: ux * T, dy: uy * T, opacity: 1, entering: false });
        } else if (t < GO + HOLD + OUT) {
          const u = easeIn((t - GO - HOLD) / OUT);
          const d = T + (FLY - T) * u;
          setCard({ dx: ux * d, dy: uy * d, opacity: 1 - u * 0.9, entering: false });
        } else if (t < GO + HOLD + OUT + IN) {
          const u = easeOut((t - GO - HOLD - OUT) / IN);
          if (u > 0.05) {
            setActiveZone(null);
            setRatio('5:5');
            setSliderPct(50);
          }
          setCard({ dx: 0, dy: (1 - u) * 12, opacity: u, entering: true });
        } else {
          setCard({ dx: 0, dy: 0, opacity: 1, entering: false });
          timerRef.current = setTimeout(one, PAUSE);
          return;
        }
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    };

    timerRef.current = setTimeout(one, 450);
    return stopAnim;
  }, [open, stopAnim]);

  const fgDy = card.entering ? 0 : card.dy * 0.6;
  const fgOpacity = card.opacity < 0.4 || card.entering ? 0 : 1;

  return (
    <ModalOverlay open={open} placement="full" onDismiss={onClose} aria-labelledby={titleId}>
      <div className="ui-overlay-fullscreen">
        <div className="mx-auto flex max-w-[393px] flex-col px-[18px] py-5">
          <p className="text-[13px] font-extrabold text-[var(--color-text-3)]">조작 방법</p>
          <h2
            id={titleId}
            className="mt-1 text-[24px] leading-tight font-extrabold tracking-[-0.6px] text-[var(--color-ink)]"
          >
            카드를 밀어서 판결해요
          </h2>
          <p className="mt-3 text-[14px] leading-[1.65] text-[var(--color-text-2)]">
            미는 방향이 곧 비율이에요. 위로 밀면 팽팽, 옆에서 아래로 갈수록 한쪽에 더 공감해요.
            아래로 내리거나 패스 버튼을 누르면 다음 사연으로 넘어가요.
          </p>

          {/* Stage: dial + animated card */}
          <div className="relative mt-1 h-[350px] overflow-visible" aria-hidden>
            {/* Dial SVG */}
            <svg
              viewBox="0 0 360 350"
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2"
              style={{ width: 360, height: 350, overflow: 'visible' }}
            >
              {TICKS.map((tick) => {
                const on = tick.k === activeZone;
                return (
                  <g key={tick.k}>
                    <line
                      x1={tick.x1}
                      y1={tick.y1}
                      x2={tick.x2}
                      y2={tick.y2}
                      stroke={
                        on
                          ? 'var(--color-ink)'
                          : 'color-mix(in srgb, var(--color-ink) 12%, transparent)'
                      }
                      strokeWidth="2"
                      strokeLinecap="round"
                      style={{ transition: 'stroke .15s' }}
                    />
                    <text
                      x={tick.tx}
                      y={tick.ty}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight={on ? 800 : 700}
                      fill={
                        on
                          ? 'var(--color-ink)'
                          : 'color-mix(in srgb, var(--color-ink) 28%, transparent)'
                      }
                      style={{ transition: 'fill .15s', letterSpacing: 0 }}
                    >
                      {tick.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Card */}
            <div
              className="pointer-events-none absolute top-[175px] left-1/2"
              style={{
                transform: `translate(-50%, -50%) translate(${card.dx}px, ${card.dy}px) rotate(${card.dx / 36}deg)`,
                opacity: card.opacity,
                willChange: 'transform, opacity',
              }}
            >
              <TutorialCard ratio={ratio} />
            </div>

            {/* Finger indicator */}
            <div
              aria-hidden
              className="pointer-events-none absolute top-[269px] left-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-black/50 bg-white/50"
              style={{
                transform: `translate(calc(-50% + ${card.dx}px), calc(-50% + ${fgDy}px))`,
                opacity: fgOpacity,
                transition: 'opacity .1s',
                boxShadow: '0 0 0 10px rgba(17,20,26,.06)',
              }}
            />
          </div>

          {/* Slider demo */}
          <div
            className="mt-2 rounded-[var(--radius-xl)] bg-[var(--color-fill-soft)] px-4 py-4"
            aria-hidden
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[var(--color-brand-a)]">← A</span>
              <span className="shrink-0 text-[16px] font-black text-[var(--color-ink)]">
                {ratio}
              </span>
              <span className="text-[11px] font-bold text-[var(--color-brand-b)]">B →</span>
            </div>
            <div
              className="relative h-[8px] rounded-full"
              style={{
                background: 'linear-gradient(to right, var(--color-brand-a), var(--color-brand-b))',
              }}
            >
              <div
                className="absolute top-1/2 size-[22px] -translate-y-1/2 rounded-full shadow-md"
                style={{
                  left: `calc(${sliderPct}% - 11px)`,
                  background: 'var(--color-ink)',
                  transition: 'left .12s',
                }}
              />
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-3">
              <GaugeIcon />
              <p className="pt-1 text-[13px] leading-[1.5] text-[var(--color-text-2)]">
                <strong className="font-bold text-[var(--color-ink)]">정도형</strong>
                {'  '}카드 아래 막대로 비율을 정하고 판결하기를 눌러요
              </p>
            </div>
            <div className="flex items-start gap-3">
              <ABIcon />
              <p className="pt-1 text-[13px] leading-[1.5] text-[var(--color-text-2)]">
                <strong className="font-bold text-[var(--color-ink)]">양자택일</strong>
                {'  '}카드 아래 A·B 버튼 중 하나를 눌러요
              </p>
            </div>
          </div>

          <div className="mt-6 pb-[max(20px,env(safe-area-inset-bottom))]">
            <Button onClick={onClose} className="w-full" data-overlay-initial-focus>
              확인했어요
            </Button>
          </div>
        </div>
      </div>
    </ModalOverlay>
  );
}

function TutorialCard({ ratio }: { ratio: string }) {
  return (
    <div
      className="relative overflow-hidden rounded-[var(--radius-xl)] shadow-[0_8px_32px_-8px_rgba(0,0,0,0.4)]"
      style={{ width: 175, height: 270, background: 'var(--color-brand-b)' }}
    >
      <div className="px-3 pt-3 pb-2" style={{ background: 'rgba(0,0,0,0.12)' }}>
        <p className="text-[9px] leading-tight text-white/80">퇴근 후 업무 연락,</p>
        <p className="text-[9px] leading-tight text-white/80">답하지 않은 게 잘못일까?</p>
      </div>
      <div className="mt-5 flex justify-center gap-4">
        <div className="size-[42px] rounded-full" style={{ background: 'var(--color-brand-a)' }} />
        <div className="size-[42px] rounded-full bg-white/25" />
      </div>
      <p className="mt-3 text-center text-[36px] leading-none font-black text-white">{ratio}</p>
      <div className="mx-auto mt-4 size-8 rounded-full bg-white/70" />
    </div>
  );
}

function GaugeIcon() {
  return (
    <div className="flex size-7 shrink-0 items-center justify-center rounded-[9px] border border-[var(--color-line)] bg-[var(--color-surface)]">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden
        stroke="var(--color-ink)"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        <path d="M4 12h16" />
        <circle cx="12" cy="12" r="3.2" />
      </svg>
    </div>
  );
}

function ABIcon() {
  return (
    <div className="flex size-7 shrink-0 items-center justify-center gap-[1px] rounded-[9px] border border-[var(--color-line)] bg-[var(--color-surface)]">
      <b className="text-[10px] font-black" style={{ color: 'var(--color-brand-a)' }}>
        A
      </b>
      <b className="text-[10px] font-black" style={{ color: 'var(--color-brand-b)' }}>
        B
      </b>
    </div>
  );
}
