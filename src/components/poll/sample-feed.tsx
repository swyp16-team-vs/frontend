'use client';
import Link from 'next/link';
import { useState, useRef, useEffect, startTransition } from 'react';
import { useRouter } from 'next/navigation';
import { categories, type PollCategory } from '@/api/poll/schema';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { SelectionChip } from '@/components/ui/selection-chip';
import { examples, type Example } from './journey/examples';
import { Arena } from './arena';
import { isHidden, readBallot } from './journey/local';
import './service.css';

export function Topics({ category }: { category?: PollCategory }) {
  const [open, setOpen] = useState(false);
  const [hide, setHide] = useState(false);
  const router = useRouter();
  const strip = useRef<HTMLElement>(null);
  useEffect(() => {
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
          onClick={() => setOpen(true)}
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
      <BottomSheet
        open={open}
        title="주제 선택"
        closePlacement="footer"
        onClose={() => setOpen(false)}
      >
        <div className="poll-browse-filters">
          {topics.map((id) => (
            <SelectionChip
              key={id}
              selected={id === (category ?? '')}
              onClick={() => {
                setOpen(false);
                router.push(href(id));
              }}
            >
              {name(id)}
            </SelectionChip>
          ))}
        </div>
      </BottomSheet>
    </>
  );
}

function StoryCard({
  story,
  featured,
  voted,
}: {
  story: Example;
  featured: boolean;
  voted: boolean;
}) {
  return (
    <Link
      data-theme={featured ? 'light' : undefined}
      className={'service-card' + (featured ? ' featured' : '')}
      href={'/polls/new?practice=1&case=' + story.id}
      prefetch={false}
    >
      <div className="service-meta">
        <span
          style={{
            background: 'var(--category-' + story.category + '-bg)',
            color: 'var(--category-' + story.category + '-fg)',
          }}
        >
          {story.category}
        </span>
        {story.mode === 'BINARY' ? '양자택일' : '정도형'}
        <small>{story.duration} 남음</small>
      </div>
      <h3>{story.title}</h3>
      {featured ? <Arena /> : <p>{story.body}</p>}
      <div className="service-match">
        <span>
          <b>A</b>
          {story.A}
        </span>
        <span>
          <b>B</b>
          {story.B}
        </span>
      </div>
      <div className="service-foot">
        <span>
          {voted ? (
            <>
              <span aria-hidden="true">✓</span> 판결함
            </>
          ) : (
            '예시 사연'
          )}
        </span>
        <strong>
          {voted ? '결과 보기' : '판결하기'} <span aria-hidden="true">→</span>
        </strong>
      </div>
    </Link>
  );
}

export function SampleFeed({ category }: { category?: PollCategory }) {
  const [voted, setVoted] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    function refresh() {
      const omitted = examples.filter((s) => isHidden(s.id)).map((s) => s.id);
      const ids = examples.filter((s) => readBallot(s.id)).map((s) => s.id);
      startTransition(() => {
        setHidden(omitted);
        setVoted(ids);
      });
    }
    refresh();
    window.addEventListener('pageshow', refresh);
    return () => window.removeEventListener('pageshow', refresh);
  }, [category]);
  const stories = examples.filter(
    (s) => !hidden.includes(s.id) && (!category || s.category === categories[category]),
  );
  return (
    <section className="service-samples" aria-label="예시 사연">
      {!stories.length && (
        <p className="journey-note">이 주제에 표시할 사연이 없어요. 다른 주제를 골라 주세요.</p>
      )}
      <div className="service-heading">
        <h2>{category ? categories[category] + ' 사연' : '오늘의 사연'}</h2>
        <span>예시 {stories.length}개 · 최신순</span>
      </div>
      <ul className="service-grid">
        {stories.map((story, i) => (
          <li key={story.id}>
            <StoryCard story={story} featured={i === 0} voted={voted.includes(story.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
