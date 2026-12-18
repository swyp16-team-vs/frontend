'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { startMotion } from './character-motion';
import { CHARACTERS, type CharacterShape, type ImageId } from './profile-constants';
import './character.css';

// 디자인 시안의 기본 캐릭터(v14). 좌표와 색은 시안 값을 그대로 옮긴 그림 데이터다.
const INK = '#1b2440';

const round = (value: number) => Number(value.toFixed(1));

function Ring({ count, radius, dot }: { count: number; radius: number; dot: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const angle = (2 * Math.PI * i) / count;
        return (
          <circle
            key={i}
            cx={round(50 + radius * Math.cos(angle))}
            cy={round(56 + radius * Math.sin(angle))}
            r={dot}
          />
        );
      })}
      <circle cx="50" cy="56" r={radius} />
    </>
  );
}

function starPath(points: number, outer: number, inner: number) {
  return (
    Array.from({ length: points * 2 }, (_, i) => {
      const radius = i % 2 ? inner : outer;
      const angle = (Math.PI * i) / points - Math.PI / 2;
      return (
        (i ? 'L' : 'M') +
        round(50 + radius * Math.cos(angle)) +
        ' ' +
        round(56 + radius * Math.sin(angle))
      );
    }).join('') + 'Z'
  );
}

type Eyes = 'dot' | 'joy' | 'wink' | 'relax' | 'up' | 'big' | 'brow';
type Mouth = 'small' | 'smile' | 'laugh' | 'oh' | 'smug' | 'smugLeft';

const SHAPES: Record<
  CharacterShape,
  {
    body: ReactNode;
    // 첫 번째가 기본 표정이고 나머지는 움직이는 동안 잠깐 나온다.
    faces: [Eyes, Mouth][];
    scale: number;
    faceScale?: number;
    sparkle?: boolean;
  }
> = {
  cloud: {
    body: <Ring count={9} radius={25} dot={14} />,
    faces: [
      ['dot', 'smile'],
      ['joy', 'laugh'],
      ['wink', 'smile'],
      ['dot', 'oh'],
      ['joy', 'smugLeft'],
    ],
    scale: 1,
    sparkle: true,
  },
  dia: {
    body: <rect x="24" y="30" width="52" height="52" rx="15" transform="rotate(45 50 56)" />,
    faces: [
      ['dot', 'small'],
      ['dot', 'smile'],
      ['joy', 'smile'],
      ['up', 'oh'],
      ['brow', 'small'],
    ],
    scale: 1.22,
    faceScale: 0.8,
    sparkle: true,
  },
  sun: {
    body: <path d={starPath(14, 37, 29)} strokeWidth="7" strokeLinejoin="round" />,
    faces: [
      ['joy', 'laugh'],
      ['wink', 'laugh'],
      ['big', 'oh'],
      ['dot', 'smile'],
      ['joy', 'smug'],
    ],
    scale: 0.98,
    sparkle: true,
  },
  ghost: {
    body: <path d="M22 88V54a28 28 0 0 1 56 0V88Z" strokeWidth="10" strokeLinejoin="round" />,
    faces: [
      ['relax', 'smile'],
      ['joy', 'smugLeft'],
      ['dot', 'oh'],
      ['up', 'smile'],
      ['relax', 'small'],
    ],
    scale: 1.07,
  },
  clover: {
    body: (
      <>
        <circle cx="36" cy="42" r="19" />
        <circle cx="64" cy="42" r="19" />
        <circle cx="36" cy="70" r="19" />
        <circle cx="64" cy="70" r="19" />
        <circle cx="50" cy="56" r="20" />
      </>
    ),
    faces: [
      ['brow', 'smile'],
      ['joy', 'laugh'],
      ['brow', 'small'],
      ['dot', 'oh'],
      ['wink', 'smile'],
    ],
    scale: 1.1,
  },
  squish: {
    body: (
      <path
        d="M26 28Q50 37 74 28Q66 56 74 84Q50 75 26 84Q34 56 26 28Z"
        strokeWidth="20"
        strokeLinejoin="round"
      />
    ),
    faces: [
      ['wink', 'smug'],
      ['dot', 'oh'],
      ['joy', 'laugh'],
      ['relax', 'smugLeft'],
      ['big', 'smile'],
    ],
    scale: 1.03,
  },
  wave: {
    body: (
      <path d="M31 26H67C73 26 78 30.5 78 36.5C78 39.8 76.6 41.4 76.4 42.9C76.2 44.6 78.6 45.2 80 46C82.6 47.6 84 51 84 55C84 59 82.6 62.4 80 64C78.6 64.8 76.2 65.4 76.4 67.1C76.6 68.6 78 70.2 78 73C78 79 73 84 67 84H29C23 84 18 79 18 73C18 68.4 21 64.6 25 63.4C26.8 62.8 27.6 61.6 26.6 60.4C25 58.6 24 57.2 24 55C24 52.8 25 51.4 26.6 49.6C27.6 48.4 26.6 47.2 25 46.6C22 45.2 20 41.6 20 37C20 31 25 26 31 26Z" />
    ),
    faces: [
      ['up', 'oh'],
      ['relax', 'smile'],
      ['joy', 'smile'],
      ['dot', 'smug'],
      ['wink', 'oh'],
    ],
    scale: 1.2,
    faceScale: 0.82,
    sparkle: true,
  },
  leaf: {
    body: (
      <path
        d="M22 24H58a24 24 0 0 1 24 24V88H46a24 24 0 0 1-24-24Z"
        strokeWidth="6"
        strokeLinejoin="round"
      />
    ),
    faces: [
      ['dot', 'oh'],
      ['joy', 'smile'],
      ['up', 'small'],
      ['wink', 'laugh'],
      ['big', 'oh'],
    ],
    scale: 1.06,
    sparkle: true,
  },
  ball: {
    body: <circle cx="50" cy="56" r="34" />,
    faces: [
      ['dot', 'smile'],
      ['joy', 'laugh'],
      ['wink', 'smug'],
      ['up', 'oh'],
      ['relax', 'smile'],
    ],
    scale: 1.1,
    sparkle: true,
  },
};

const line = {
  fill: 'none',
  stroke: INK,
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const EYE_Y = 52;

function OpenEye({
  x,
  lift = 0,
  r = 3.6,
  tall,
  sparkle,
}: {
  x: number;
  lift?: number;
  r?: number;
  tall: boolean;
  sparkle?: boolean;
}) {
  const cx = x + 1;
  const cy = EYE_Y + 1.6 + lift;
  return (
    <>
      <ellipse cx={x} cy={EYE_Y} rx="6.4" ry={tall ? 8.2 : 7.6} fill="#fff" />
      <g data-part="pupil">
        <ellipse cx={cx} cy={cy} rx={r} ry={tall ? r * 1.3 : r} fill={INK} />
        {sparkle && (
          <g fill="#fff">
            <circle cx={cx - r * 0.36} cy={cy - r * 0.4} r={r * 0.34} />
            <circle cx={cx + r * 0.36} cy={cy + r * 0.38} r={r * 0.15} opacity=".8" />
          </g>
        )}
      </g>
    </>
  );
}

const JoyEye = ({ x }: { x: number }) => (
  <path d={`M${x - 5.4} ${EYE_Y + 2}Q${x} ${EYE_Y - 4.6} ${x + 5.4} ${EYE_Y + 2}`} {...line} />
);

const HalfEye = ({ x, tall }: { x: number; tall: boolean }) => (
  <>
    <path d={`M${x - 6.3} ${EYE_Y}A6.3 ${tall ? 9 : 7.4} 0 0 0 ${x + 6.3} ${EYE_Y}Z`} fill="#fff" />
    <g data-part="pupil">
      {' '}
      <path
        d={`M${x - 2.4} ${EYE_Y}A3.6 ${tall ? 5.2 : 3.6} 0 1 0 ${x + 4.8} ${EYE_Y}Z`}
        fill={INK}
      />
    </g>
    <path d={`M${x - 6} ${EYE_Y}H${x + 6}`} {...line} />
  </>
);

function EyePair({ kind, tall, sparkle }: { kind: Eyes; tall: boolean; sparkle?: boolean }) {
  if (kind === 'joy')
    return (
      <>
        <JoyEye x={40} />
        <JoyEye x={60} />
      </>
    );
  if (kind === 'relax')
    return (
      <>
        <HalfEye x={40} tall={tall} />
        <HalfEye x={60} tall={tall} />
      </>
    );
  const eye = { tall, sparkle, lift: kind === 'up' ? -2.6 : 0, r: kind === 'big' ? 4.3 : 3.6 };
  return (
    <>
      {kind === 'wink' && <JoyEye x={40} />}
      <g data-part="eyes">
        {kind !== 'wink' && <OpenEye x={40} {...eye} />}
        <OpenEye x={60} {...eye} />
      </g>
      {kind === 'brow' && <path d="M34 41L44 43.4M66 41L56 43.4" {...line} />}
    </>
  );
}

const MOUTHS: Record<Mouth, ReactNode> = {
  small: <path d="M45.8 66C46.2 70.4 53.8 70.4 54.2 66" {...line} />,
  smile: <path d="M43 66c4 4.5 10 4.5 14 0" {...line} strokeWidth={3.2} />,
  laugh: (
    <path
      d="M44 65.4Q44 63.8 45.7 63.8H54.3Q56 63.8 56 65.4C56 73.4 44 73.4 44 65.4Z"
      {...line}
      fill={INK}
    />
  ),
  oh: <ellipse cx="50" cy="67.4" rx="3.2" ry="3.7" fill={INK} />,
  smugLeft: <path d="M55.2 66.4C53 70.4 47 69.8 44.4 64" {...line} />,
  smug: <path d="M44.8 66.4C47 70.4 53 69.8 55.6 64" {...line} />,
};

function mix(from: string, to: string, amount: number) {
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const target = channels(to);
  return (
    '#' +
    channels(from)
      .map((value, i) =>
        Math.round(value + (target[i] - value) * amount)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

function brightness(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

// 장식 그림이라 이름은 쓰는 쪽에서 알려 준다.
export function Character({ image, className }: { image: ImageId; className?: string }) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => (svg.current ? startMotion(svg.current) : undefined), []);
  const { shape, color } = CHARACTERS[image];
  const { body, faces, scale, faceScale, sparkle } = SHAPES[shape];
  const ref = (name: string) => `url(#${id}${name})`;
  const light = mix(color, '#ffffff', 0.6);

  return (
    <svg
      ref={svg}
      className={['character', className].filter(Boolean).join(' ')}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <defs>
        <mask id={id + 'mask'}>
          <g fill="#fff" stroke="#fff">
            {body}
          </g>
        </mask>
        <linearGradient id={id + 'light'} x1=".15" y1="0" x2=".6" y2=".85">
          <stop offset="0" stopColor={light} stopOpacity={brightness(color) > 0.7 ? 0.28 : 0.46} />
          <stop offset=".45" stopColor={light} stopOpacity="0" />
        </linearGradient>
        {[
          ['wide', 6],
          ['mid', 5],
          ['soft', 2.6],
        ].map(([name, blur]) => (
          <filter key={name} id={id + name} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation={blur} />
          </filter>
        ))}
        <filter id={id + 'floor'} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="1.8" />
        </filter>
      </defs>
      <ellipse
        data-part="shadow"
        cx="50"
        cy="96"
        rx={26 * scale}
        ry="3.2"
        fill={mix(color, INK, 0.6)}
        opacity=".14"
        filter={ref('floor')}
      />
      <g className="character-body">
        <g data-part="body">
          <g transform={`translate(50 58) scale(${scale}) translate(-50 -58)`}>
            <g fill={color} stroke={color}>
              {body}
            </g>
            <g mask={ref('mask')}>
              <rect width="100" height="100" fill={ref('light')} />
              <ellipse
                cx="36"
                cy="32"
                rx="14"
                ry="7"
                transform="rotate(-18 36 32)"
                fill="#fff"
                opacity=".2"
                filter={ref('wide')}
              />
              <ellipse
                cx="52"
                cy="98"
                rx="48"
                ry="18"
                fill={mix(color, INK, 0.16)}
                opacity=".18"
                filter={ref('mid')}
              />
              <ellipse
                cx="84"
                cy="66"
                rx="5"
                ry="16"
                transform="rotate(-20 84 66)"
                fill="#ffd6e4"
                opacity=".22"
                filter={ref('soft')}
              />
            </g>
            <g data-part="face">
              <g
                transform={
                  faceScale ? `translate(50 57) scale(${faceScale}) translate(-50 -57)` : undefined
                }
              >
                {faces.map(([eyes, mouth], i) => (
                  <g key={i} data-face={i}>
                    <EyePair kind={eyes} tall={shape === 'ghost'} sparkle={sparkle} />
                    <g data-part="mouth">{MOUTHS[mouth]}</g>
                  </g>
                ))}
                <g fill="#ff7e8f" opacity=".5">
                  <ellipse cx="30" cy="62" rx="4.2" ry="2.5" />
                  <ellipse cx="70" cy="62" rx="4.2" ry="2.5" />
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
