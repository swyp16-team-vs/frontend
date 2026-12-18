import type { ReactNode } from 'react';
import './skeleton.css';

// 불러오는 동안 들어올 내용의 자리. 막대는 장식이고 화면 낭독기에는 label만 읽힌다.
export function Skeleton({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

// 너비(%)마다 막대 하나.
export function Bars({ widths, tall }: { widths: number[]; tall?: boolean }) {
  return (
    <div className="ui-skeleton">
      {widths.map((width, i) => (
        <span
          key={i}
          className="ui-skeleton-bar"
          data-tall={tall || undefined}
          style={{ inlineSize: width + '%' }}
        />
      ))}
    </div>
  );
}
