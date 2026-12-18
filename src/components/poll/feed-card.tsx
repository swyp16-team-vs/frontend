import Link from 'next/link';
import { cardState, shareOfA } from '@/api/poll/feed';
import { categories, type PollPage } from '@/api/poll/schema';
import { Pal } from './arena';
import { deadlineLabel, shares } from './court/model';
import { ratio } from './court/verdict';
import { TopicIcon } from './topic-icon';

const action = {
  VOTABLE: '판결하기 〉',
  VOTED: '✓ 판결함',
  AUTHOR: '내 사연 〉',
  CLOSED: '결과 보기 〉',
} as const;

export function FeedCard({ poll, now }: { poll: PollPage['data'][number]; now: number }) {
  const state = cardState(poll, now);
  // 서버는 판결하기 전에는 결과를 주지 않는다(null).
  const share = shareOfA(poll);
  const scale = poll.judgeType === 'SCALE';
  const { aCount = 0, bCount = 0 } = poll.result ?? {};
  const percent = shares(aCount, bCount);
  // 정도형의 결과 비율은 평균 점수인데 목록에는 편별 표 수만 온다.
  // 결과 화면과 다른 숫자가 되지 않게, 그 화면에도 있는 편별 비율을 적는다.
  const score = share === null ? null : scale ? `${percent}:${100 - percent}` : ratio(share);
  const category = categories[poll.category];
  const bubble = share === null ? (scale ? '정도형' : '양자택일') : '지금까지';
  return (
    <Link
      href={`/polls/${encodeURIComponent(poll.slug)}`}
      prefetch={false}
      className="service-card"
      data-state={state}
      data-result={share !== null}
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
          {deadlineLabel(poll.expiresAt, now, poll.closed).text}
        </small>
      </div>
      <h3>{poll.title}</h3>
      <div className="matchup">
        {!(share !== null && state === 'CLOSED') && <span className="mode-bubble">{bubble}</span>}
        <div className="matchup-faces">
          <Pal side="a" />
          <b>{score ?? (scale ? '? : ?' : 'VS')}</b>
          <Pal side="b" />
        </div>
        <div className="matchup-track" data-scale={scale}>
          {share !== null && <i style={{ width: percent + '%' }} />}
        </div>
      </div>
      <div className="service-foot">
        <span>{poll.voteCount.toLocaleString('ko-KR')}명 판결</span>
        <strong>{action[state]}</strong>
      </div>
    </Link>
  );
}
