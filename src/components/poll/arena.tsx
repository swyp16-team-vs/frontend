// 12/7 인계 시안의 pal(a/b). 몸의 기울기와 눈동자가 서로를 향한다.
export function Pal({ side }: { side: 'a' | 'b' }) {
  const a = side === 'a';
  return (
    <svg className="poll-pal" viewBox="0 0 64 64" aria-hidden="true">
      <rect
        x={a ? 6 : 10}
        y={a ? 7 : 5}
        width={a ? 52 : 44}
        height={a ? 52 : 56}
        rx={a ? 15 : 14}
        transform={a ? 'rotate(-8 32 33)' : 'rotate(8 32 33)'}
        fill={a ? 'var(--color-brand-a)' : 'var(--color-brand-b)'}
      />
      <g fill="var(--color-ink-brand-from)">
        {[24, 40].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="29" rx="6" ry="6.6" fill="white" />
            <circle cx={x + (a ? 1 : -1)} cy="30" r="3.3" />
          </g>
        ))}
        <path
          d="M27 41c3 2.5 7 2.5 10 0"
          stroke="var(--color-ink-brand-from)"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </svg>
  );
}
