'use client';
import Link from 'next/link';
import { useState, useRef, useEffect, startTransition } from 'react';
import { useRouter } from 'next/navigation';
import { categories, type PollCategory } from '@/api/poll/schema';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { SelectionChip } from '@/components/ui/selection-chip';
import { examples } from './journey/examples';
import { durationLabel } from './journey/verdict';
import { MyFeedPoll } from '../member/my-feed-poll';
import { FeedCard } from './feed-card';
import { TopicIcon } from './topic-icon';
import { Button } from '../ui/button';
import { isHidden, readBallot } from './journey/local';
import './service.css';

export function Topics({
  category,
  available,
  onAvailable,
}: {
  category?: PollCategory;
  available?: boolean;
  onAvailable?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(category ?? '');
  const [hide, setHide] = useState(false);
  const router = useRouter();
  const strip = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!category && strip.current) {
      strip.current.scrollLeft = 0;
      return;
    }
    strip.current
      ?.querySelector('[aria-current]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [category]);
  useEffect(() => {
    let lastY = window.scrollY;
    let dir: 'u' | 'd' = 'u';
    function onScroll() {
      const y = window.scrollY;
      if (y > lastY + 4) dir = 'd';
      else if (y < lastY - 4) dir = 'u';
      setHide(dir === 'd' && y > 60);
      lastY = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const topics = ['', ...Object.keys(categories)] as const;
  const name = (id: string) => categories[id as PollCategory] ?? '전체';
  const href = (id: string) => (id ? '/?category=' + id : '/');
  return (
    <>
      <div className={['service-topics', hide && 'topics-hide'].filter(Boolean).join(' ')}>
        <nav ref={strip} className="poll-browse-filters" aria-label="사연 카테고리">
          {onAvailable && (
            <button className="available-filter" aria-pressed={available} onClick={onAvailable}>
              판결 가능한 사연만
            </button>
          )}
          {topics.map((id) => (
            <Link
              href={href(id)}
              key={id}
              aria-current={id === (category ?? '') ? 'true' : undefined}
              prefetch={false}
            >
              {name(id)}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          aria-label={category ? '주제 필터 1개 적용' : '주제 필터'}
          aria-expanded={open}
          onClick={() => {
            setPending(category ?? '');
            setOpen(true);
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M2 7h5m4 0h11M2 17h11m4 0h5" />
            <circle cx="9" cy="7" r="2" />
            <circle cx="15" cy="17" r="2" />
          </svg>
          필터{category && <b>1</b>}
        </button>
      </div>
      <Link className="story-fab" data-mini={hide} href="/polls/new" aria-label="사연 올리기">
        <span aria-hidden="true">＋</span>
        <span>사연 올리기</span>
      </Link>
      <BottomSheet
        open={open}
        title="필터"
        closePlacement="footer"
        onClose={() => setOpen(false)}
        footer={
          <div className="filter-actions">
            <Button variant="secondary" onClick={() => setPending('')}>
              초기화
            </Button>
            <Button
              onClick={() => {
                setOpen(false);
                router.push(href(pending));
              }}
            >
              적용
            </Button>
          </div>
        }
      >
        <p className="filter-note">주제 · 한 가지를 고를 수 있어요. 최신순으로 보여요.</p>
        <div className="topic-options">
          {topics.slice(1).map((id) => (
            <SelectionChip
              key={id}
              selected={id === pending}
              onClick={() => setPending(id === pending ? '' : id)}
            >
              <span className="topic-label">
                <TopicIcon name={name(id)} />
                {name(id)}
              </span>
            </SelectionChip>
          ))}
        </div>
      </BottomSheet>
    </>
  );
}

export function SampleFeed({ category }: { category?: PollCategory }) {
  const [available, setAvailable] = useState(false);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    function refresh() {
      const omitted = examples.filter((s) => isHidden(s.id)).map((s) => s.id);
      const scores: Record<string, number> = {};
      for (const story of examples) {
        const vote = readBallot(story.id);
        if (vote) scores[story.id] = vote.score;
      }
      startTransition(() => {
        setHidden(omitted);
        setVotes(scores);
      });
    }
    refresh();
    window.addEventListener('pageshow', refresh);
    return () => window.removeEventListener('pageshow', refresh);
  }, [category]);
  const stories = examples.filter(
    (s) =>
      !hidden.includes(s.id) &&
      (!available || votes[s.id] == null) &&
      (!category || s.category === categories[category]),
  );
  return (
    <>
      <Topics
        category={category}
        available={available}
        onAvailable={() => setAvailable(!available)}
      />
      <MyFeedPoll />
      <section className="service-samples" aria-label="예시 사연">
        {!stories.length && (
          <p className="journey-note">이 주제에 표시할 사연이 없어요. 다른 주제를 골라 주세요.</p>
        )}
        <div className="service-heading">
          <h2 className="sr-only">{category ? categories[category] + ' 사연' : '오늘의 사연'}</h2>
          <span>예시 {stories.length}개 · 최신순</span>
        </div>
        <ul className="service-grid">
          {stories.map((story) => (
            <li key={story.id}>
              <FeedCard
                title={story.title}
                category={story.category}
                scale={story.mode === 'SCALE'}
                time={durationLabel(story.duration)}
                href={'/polls/new?practice=1&case=' + story.id}
                practice
                score={votes[story.id]}
              />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
