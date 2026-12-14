// A는 둥근 코랄, B는 각진 코발트. 색을 구별하지 않아도 실루엣이 다르다.
export function Arena() {
  return (
    <svg viewBox="0 0 360 130" className="arena" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <path d="m20 45 12 6m-5-18 9 10m291-2 8-12m-6 21 13-6M168 15l5 9m10-14-1 12m15-7-7 10" />
      </g>
      <g transform="rotate(-9 98 86)">
        <path
          fill="var(--color-brand-a)"
          d="M39 105C22 54 60 22 96 22s66 29 63 69c-1 12-6 22-12 30L138 148H45Z"
        />
        <path
          d="M61 107Q25 77 27 103q1 19 34 20M142 104q23-35 28-15t-27 32"
          fill="var(--color-brand-a)"
        />
        <g fill="var(--color-ink-brand-from)">
          <ellipse cx="90" cy="65" rx="5" ry="10" />
          <ellipse cx="123" cy="65" rx="5" ry="10" />
        </g>
        <path
          d="M100 78q8 9 16-1M78 48l14 4m25 0 14-5"
          stroke="var(--color-ink-brand-from)"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M87 125l10-26h9l10 26h-9l-2-6h-9l-2 6ZM99 113h5l-2.5-8Z"
          fill="var(--color-text-inverse-soft)"
          fillRule="evenodd"
        />
      </g>
      <g transform="rotate(8 267 80)">
        <rect x="206" y="27" width="117" height="125" rx="30" fill="var(--color-brand-b)" />
        <path
          d="M223 109q-27-39-32-17t32 32M306 101q27-33 30-11t-30 29"
          fill="var(--color-brand-b)"
        />
        <g fill="var(--color-ink-brand-from)">
          <ellipse cx="234" cy="64" rx="5" ry="10" />
          <ellipse cx="271" cy="64" rx="5" ry="10" />
        </g>
        <path
          d="M244 79h16m-36-30 14 4m26-6 14-4"
          stroke="var(--color-ink-brand-from)"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M256 124V98h15c10 0 10 10 5 12 7 3 5 14-4 14Zm8-16h5v-4h-5Zm0 10h6v-4h-6Z"
          fill="var(--color-text-inverse-soft)"
          fillRule="evenodd"
        />
      </g>
      <path d="m182 46-13 22h10l-1 18 14-24h-10z" fill="currentColor" />
    </svg>
  );
}
