import { useEffect, useRef } from 'react';
import type { Side } from './model';
import type { Mood } from './verdict';
import './pal.css';

// 시안의 A·B 캐릭터. 좌표와 흰 눈은 시안 값을 그대로 옮긴 그림 데이터다.
const BODY = {
  A: 'M17.5 8.8L39.3 5.7Q54.1 3.6 56.2 18.5L59.3 40.3Q61.4 55.1 46.5 57.2L24.7 60.3Q9.9 62.4 7.8 47.5L4.7 25.7Q2.6 10.9 17.5 8.8Z',
  B: 'M28.0 4.2L43.8 6.4Q57.7 8.3 55.7 22.2L51.8 49.9Q49.9 63.8 36.0 61.8L20.2 59.6Q6.3 57.7 8.3 43.8L12.2 16.1Q14.1 2.2 28.0 4.2Z',
};
const FILL = { A: 'var(--color-brand-pal-a)', B: 'var(--color-brand-pal-b)' };
const MOUTH = {
  basic: 'M27 41c3 2.5 7 2.5 10 0',
  smile: 'M25 40c4 4.5 10 4.5 14 0',
  sulk: 'M27 45c3-3 7-3 10 0',
  frown: 'M26 44c2-2 4 0 6-1.6s4 0 6-.4',
};
const line = 'court-pal-line';

// 누르거나 마우스가 움직인 곳을 잠깐 바라본다.
function useLook() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let rest: ReturnType<typeof setTimeout>;

    function look(event: PointerEvent) {
      if (reduced.matches) return;
      if (event.type === 'pointermove' && event.pointerType !== 'mouse' && !event.buttons) return;
      const { clientX, clientY } = event;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const svg = ref.current;
        if (!svg) return;
        const box = svg.getBoundingClientRect();
        const x = clientX - (box.left + box.width / 2);
        const y = clientY - (box.top + box.height / 2);
        const distance = Math.hypot(x, y) || 1;
        const reach = (Math.min(1, distance / 90) * 2.4) / distance;
        svg.style.setProperty('--look-x', x * reach + 'px');
        svg.style.setProperty('--look-y', y * reach * 0.8 + 'px');
      });
      clearTimeout(rest);
      rest = setTimeout(() => {
        ref.current?.style.removeProperty('--look-x');
        ref.current?.style.removeProperty('--look-y');
      }, 1500);
    }
    const options = { capture: true, passive: true };
    addEventListener('pointerdown', look, options);
    addEventListener('pointermove', look, options);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(rest);
      removeEventListener('pointerdown', look, options);
      removeEventListener('pointermove', look, options);
    };
  }, []);
  return ref;
}

export function Pal({ side, mood, size }: { side: Side; mood: Mood; size: number }) {
  const ref = useLook();
  const happy = mood === 'smile' || mood === 'laugh';
  const lose = mood === 'sulk' || mood === 'frown';
  return (
    <svg
      ref={ref}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className="court-pal"
      data-side={side}
      data-mood={mood}
      data-lose={lose || undefined}
      aria-hidden="true"
    >
      <path className="court-pal-glow" d={BODY[side]} fill={FILL[side]} />
      <path className="court-pal-body" d={BODY[side]} fill={FILL[side]} />
      {mood === 'laugh' ? (
        <path className={line} d="M18 31c2-4 8-4 10 0M36 31c2-4 8-4 10 0" />
      ) : (
        <g className="court-pal-eyes">
          <ellipse cx="24" cy="29" rx="6" ry="6.6" fill="#fff" />
          <ellipse cx="40" cy="29" rx="6" ry="6.6" fill="#fff" />
          <circle className="court-pal-pupil" cx="25" cy="30" r="3.3" />
          <circle className="court-pal-pupil" cx="41" cy="30" r="3.3" />
        </g>
      )}
      {lose && (
        <>
          <path d="M17.5 27.5h13v-5h-13zM33.5 27.5h13v-5h-13z" fill={FILL[side]} />
          <path className={line} d="M18 27.5h12M34 27.5h12" />
        </>
      )}
      {mood === 'frown' && <path className={line} d="M18 19l9 3M46 19l-9 3" />}
      {happy && (
        <g fill="var(--color-status-hot)" opacity="0.55">
          <ellipse cx="17" cy="38" rx="3.5" ry="2.2" />
          <ellipse cx="47" cy="38" rx="3.5" ry="2.2" />
        </g>
      )}
      {mood === 'laugh' ? (
        <path d="M24 39h16c0 6-3.6 9-8 9s-8-3-8-9z" fill="var(--color-brand-face)" />
      ) : (
        <path className={line} d={MOUTH[mood]} />
      )}
    </svg>
  );
}
