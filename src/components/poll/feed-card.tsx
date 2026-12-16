import Link from 'next/link';
import { Pal } from './arena';
import { TopicIcon } from './topic-icon';
import { practiceResult, ratio } from './journey/verdict';

type Card = {
  title: string;
  category: string;
  scale: boolean;
  time: string;
  href: string;
  practice?: boolean;
  score?: number;
};

export function FeedCard({ title, category, scale, time, href, practice, score }: Card) {
  const result = practice && score != null ? practiceResult(scale, score) : null;
  return (
    <Link
      href={href}
      prefetch={false}
      className="poll-browse-card service-card"
      data-voted={!!result}
    >
      <div className="service-meta">
        <span
          style={{
            background: 'var(--category-' + category + '-bg)',
            color: 'var(--category-' + category + '-fg)',
          }}
        >
          <TopicIcon name={category} />
          {category}
        </span>
        <small>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="12" cy="13" r="8" />
            <path d="M9 2h6m-3 6v5l3 2" />
          </svg>
          {time}
        </small>
      </div>
      <h3>{title}</h3>
      <div className="matchup">
        <span className="mode-bubble">{result ? '지금까지' : scale ? '정도형' : '양자택일'}</span>
        <div className="matchup-faces">
          <Pal side="a" />
          <b>{result ? ratio(Math.round(result.mean)) : scale ? '? : ?' : 'VS'}</b>
          <Pal side="b" />
        </div>
        <div className="matchup-track" data-scale={scale}>
          {result && <i style={{ width: result.percent + '%' }} />}
        </div>
      </div>
      <div className="service-foot">
        <span>{practice ? '예시' : '공개'}</span>
        <strong>{result ? '✓ 판결함' : practice ? '판결하기 〉' : '사연 보기 〉'}</strong>
      </div>
    </Link>
  );
}
