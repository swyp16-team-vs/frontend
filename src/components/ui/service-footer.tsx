import { AnalyticsChoice } from './analytics-choice';
import Image from 'next/image';
import type { ReactNode } from 'react';
import { policyLinks } from '@/lib/policies';
import './service-footer.css';

export function ServiceFooter({ children }: { children?: ReactNode }) {
  return (
    <footer className="service-footer">
      <Image src="/brand.png" width={536} height={151} alt="몇대몇" unoptimized />
      <nav aria-label="서비스 정책">
        {Object.entries(policyLinks).map(([name, href]) => (
          <a href={href} key={href} target="_blank" rel="noopener noreferrer">
            {name}
            <span className="sr-only"> (새 창)</span>
          </a>
        ))}
      </nav>
      {children}
      <AnalyticsChoice />
      <p>
        판결 결과는 사람들의 의견과 AI의 해석이에요.
        <br />
        법적 판단이나 전문적인 조언을 대신할 수 없어요.
      </p>
    </footer>
  );
}
