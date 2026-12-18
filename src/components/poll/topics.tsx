'use client';
import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { feedHref } from '@/api/poll/feed';
import { categories, type PollCategory } from '@/api/poll/schema';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { SelectionChip } from '@/components/ui/selection-chip';
import { TopicIcon } from './topic-icon';
import { Button } from '../ui/button';
import './service.css';

export function Topics({ category, open: openOnly }: { category?: PollCategory; open: boolean }) {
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
  const href = (id: string) =>
    feedHref({ category: (id || undefined) as PollCategory | undefined, open: openOnly });
  return (
    <>
      <div className={['service-topics', hide && 'topics-hide'].filter(Boolean).join(' ')}>
        <nav ref={strip} className="poll-browse-filters" aria-label="사연 카테고리">
          <button
            type="button"
            className="available-filter"
            aria-pressed={openOnly}
            onClick={() => router.push(feedHref({ category, open: !openOnly }))}
          >
            판결 가능한 사연만
          </button>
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
