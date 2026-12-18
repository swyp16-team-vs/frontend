'use client';

import { useRef, useState } from 'react';
import { categories, type MyPoll } from '@/api/poll/schema';
import { Pal } from '../poll/arena';
import { deadlineLabel } from '../poll/court/model';
import { TopicIcon } from '../poll/topic-icon';
import { Chevron } from './chevron';
import { MyPollManager } from './my-poll-manager';
import './my-poll-card.css';

const UNAVAILABLE = { PENDING: '검토 중이에요', HIDDEN: '신고로 비공개된 사연' } as const;

// A의 몫(0~10). 판결이 없으면 null이고, 정도형에서 모두 5점이면 5:5다.
function shareOfA({ voteCount, result }: MyPoll) {
  if (!voteCount) return null;
  const sides = result.aCount + result.bCount;
  return sides ? Math.round((result.aCount / sides) * 10) : 5;
}

function Matchup({ poll }: { poll: MyPoll }) {
  const share = shareOfA(poll);
  const scale = poll.judgeType === 'SCALE';
  const lead = share === null || share === 5 ? undefined : share > 5 ? 'a' : 'b';
  const score = share === null ? (scale ? '?:?' : 'VS') : share + ':' + (10 - share);
  const bubble = share === null ? (scale ? '0~10' : '양자택일') : poll.closed ? null : '지금까지';
  return (
    <div className="my-poll-result" data-lead={lead} data-voted={share !== null}>
      {bubble && <span className="my-poll-bubble">{bubble}</span>}
      <div className="my-poll-faces">
        <Pal side="a" />
        <b>{score}</b>
        <Pal side="b" />
      </div>
      {(scale || share !== null) && (
        <div className="my-poll-track">
          {share === null ? (
            <span />
          ) : (
            <i style={{ inlineSize: Math.max(share, 10 - share) * 10 + '%' }} />
          )}
        </div>
      )}
    </div>
  );
}

export function MyPollCard({ poll }: { poll: MyPoll }) {
  const [now] = useState(() => Date.now());
  const category = categories[poll.category];
  const left = deadlineLabel(poll.expiresAt, now, poll.closed);
  const [open, setOpen] = useState(false);
  const manageRef = useRef<HTMLButtonElement>(null);
  const votes = poll.voteCount.toLocaleString('ko-KR');
  return (
    <article className="my-poll-card" data-closed={poll.closed}>
      <div className="my-poll-meta">
        <span
          className="my-poll-topic"
          style={{
            background: `var(--category-${category}-bg)`,
            color: `var(--category-${category}-fg)`,
          }}
        >
          <TopicIcon name={category} />
          {category}
        </span>
        {left.text === '마감' ? (
          <span className="my-poll-stamp" role="img" aria-label="마감">
            완
          </span>
        ) : (
          <span className="my-poll-left" data-soon={left.soon}>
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
            <span className="sr-only">마감까지 </span>
            {left.text}
          </span>
        )}
      </div>
      <div className="my-poll-body">
        <h4>{poll.title}</h4>
        <Matchup poll={poll} />
      </div>
      <div className="my-poll-foot">
        <span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M13.5 3.5l5 5M11 6l5 5M8.5 8.5l5-5 5 5-5 5zM10.5 11.5L4 18M3 21h8" />
          </svg>
          {votes}
          <span className="sr-only">명 판결</span>
        </span>
        {poll.visibility === 'PUBLIC' ? (
          <button
            ref={manageRef}
            type="button"
            aria-haspopup="dialog"
            aria-label={`관리하기, ${poll.title}`}
            onClick={() => setOpen(true)}
          >
            관리하기
            <Chevron />
          </button>
        ) : (
          <strong>{UNAVAILABLE[poll.visibility]}</strong>
        )}
      </div>
      {open && (
        <MyPollManager card={poll} returnFocusRef={manageRef} onClose={() => setOpen(false)} />
      )}
    </article>
  );
}
