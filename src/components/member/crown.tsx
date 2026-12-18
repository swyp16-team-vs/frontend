import type { ReactNode } from 'react';
import './crown.css';

// 디자인 시안의 면류관 7단계. 가로로 긴 고리를 뒤쪽·앞쪽 반으로 나눠 그린다.
const CX = 60;
const CY = 44;
const RX = 42;
const RY = 13;

const round = (value: number) => Number(value.toFixed(1));
const at = (angle: number) => [CX + RX * Math.cos(angle), CY + RY * Math.sin(angle)] as const;

type ArcProps = { front?: boolean; color: string; width: number; opacity?: number };
const Arc = ({ front, color, width, opacity }: ArcProps) => (
  <path
    d={`M${CX - RX} ${CY}A${RX} ${RY} 0 0 ${front ? 0 : 1} ${CX + RX} ${CY}`}
    fill="none"
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
    opacity={opacity}
  />
);

type LeavesProps = { count: number; dark: string; light: string; front?: boolean };
function Leaves({ count, dark, light, front = false }: LeavesProps) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + 0.18;
    if (Math.sin(angle) > 0 !== front) return null;
    const [px, py] = at(angle);
    const x = round(px);
    const turn = (Math.atan2(RY * Math.cos(angle), -RX * Math.sin(angle)) * 180) / Math.PI;
    return [-1, 1].map((side) => {
      const y = round(py + 3 * side);
      return (
        <ellipse
          key={i + ':' + side}
          cx={x}
          cy={y}
          rx="7"
          ry="3.3"
          transform={`rotate(${Math.round(turn - 28 * side)} ${x} ${y})`}
          fill={side < 0 === front ? dark : light}
        />
      );
    });
  });
}

// position은 앞쪽 반원을 0(오른쪽)~1(왼쪽)로 나눈 위치다.
type GemProps = { position?: number; color: string; size: number };
function Gem({ position = 0.5, color, size }: GemProps) {
  const [x, y] = at(Math.PI * position);
  return (
    <>
      <circle cx={round(x)} cy={round(y)} r={size} fill={color} />
      <circle
        cx={round(x - size * 0.35)}
        cy={round(y - size * 0.35)}
        r={round(size * 0.32)}
        fill="#fff"
        opacity=".85"
      />
    </>
  );
}

const Sparkle = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <path
    className="crown-sparkle"
    d={`M${x} ${y - r}q${r * 0.25} ${r * 0.75} ${r} ${r}q${-r * 0.75} ${r * 0.25} ${-r} ${r}q${-r * 0.25} ${-r * 0.75} ${-r} ${-r}q${r * 0.75} ${-r * 0.25} ${r} ${-r}z`}
    fill="#fff"
  />
);

const RED = '#f06a62';
const BLUE = '#7fa2ff';
const GREEN = '#3cc48c';
const PURPLE = '#c59bff';
const GOLD = '#ffd65c';
const GOLD_BACK = '#f4b935';

const CROWNS: ReactNode[] = [
  <>
    <Arc color="#b5de8a" width={2.9} opacity={0.9} />
    <path d="M60 56V44" stroke="#7cb64a" strokeWidth="3.2" strokeLinecap="round" />
    <ellipse cx="53" cy="42" rx="7.5" ry="4" transform="rotate(-28 53 42)" fill="#8ccb4e" />
    <ellipse cx="67" cy="39" rx="7.5" ry="4" transform="rotate(28 67 39)" fill="#a6da6c" />
    <Arc front color="#8ccb4e" width={3.4} />
  </>,
  <>
    <Arc color="#9bcb6e" width={2.2} opacity={0.9} />
    <Leaves count={14} dark="#7dbb4a" light="#a6da6c" />
    <Arc front color="#6fae3e" width={2.6} />
    <Leaves count={14} dark="#7dbb4a" light="#a6da6c" front />
  </>,
  <>
    <Arc color="#8cc266" width={2.2} opacity={0.9} />
    <Leaves count={16} dark="#5fa83a" light="#7cc055" />
    <Arc front color="#5fa83a" width={2.6} />
    <Leaves count={16} dark="#5fa83a" light="#7cc055" front />
    <Gem color={RED} size={3.8} />
    <Gem position={0.3} color={RED} size={2.6} />
    <Gem position={0.7} color={RED} size={2.6} />
  </>,
  <>
    <Arc color="#b9c3d0" width={5.5} opacity={0.9} />
    <Arc front color="#e3e8ef" width={6.5} />
    <Arc front color="#fff" width={1.6} opacity={0.7} />
    <Gem color={BLUE} size={4.2} />
  </>,
  <>
    <Arc color={GOLD_BACK} width={6} opacity={0.9} />
    <Arc front color={GOLD} width={7} />
    <Arc front color="#fff1b0" width={1.8} opacity={0.8} />
    <Gem position={0.3} color={RED} size={3} />
    <Gem color={BLUE} size={4.2} />
    <Gem position={0.7} color={GREEN} size={3} />
  </>,
  <>
    <Arc color={GOLD_BACK} width={6.4} opacity={0.9} />
    <Leaves count={14} dark="#5fa83a" light="#7cc055" />
    <Leaves count={14} dark="#5fa83a" light="#7cc055" front />
    <Arc front color={GOLD} width={7.5} />
    <Arc front color="#fff1b0" width={1.8} opacity={0.8} />
    <Gem position={0.22} color={RED} size={3} />
    <Gem position={0.38} color={PURPLE} size={3} />
    <Gem color={BLUE} size={4.6} />
    <Gem position={0.62} color={PURPLE} size={3} />
    <Gem position={0.78} color={GREEN} size={3} />
  </>,
  <>
    <Arc color={GOLD_BACK} width={6.8} opacity={0.9} />
    <Leaves count={16} dark="#4e9c34" light="#6cb64c" />
    {Array.from({ length: 7 }, (_, i) => {
      const angle = -Math.PI * (0.15 + (0.7 * i) / 6);
      return (
        <circle
          key={i}
          cx={round(CX + (RX + 8) * Math.cos(angle))}
          cy={round(CY - 6 + (RY + 14) * Math.sin(angle))}
          r="1.8"
          fill={GOLD}
        />
      );
    })}
    <Sparkle x={104} y={10} r={5} />
    <Sparkle x={14} y={14} r={3.5} />
    <Leaves count={16} dark="#4e9c34" light="#6cb64c" front />
    <Arc front color={GOLD} width={8} />
    <Arc front color="#fff6cc" width={2} opacity={0.9} />
    <Gem position={0.18} color={RED} size={3} />
    <Gem position={0.34} color={PURPLE} size={3.2} />
    <Gem color={BLUE} size={5} />
    <Gem position={0.66} color={PURPLE} size={3.2} />
    <Gem position={0.82} color={GREEN} size={3} />
  </>,
];

export function Crown({ level, className }: { level: number; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 72" aria-hidden="true">
      {CROWNS[level - 1] ?? CROWNS[0]}
    </svg>
  );
}
