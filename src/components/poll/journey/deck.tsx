import { record } from './events';
import Link from 'next/link';
import { useSyncExternalStore, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { parseFragment, type Draft } from '@/api/poll/draft';
import { categories } from '@/api/poll/schema';
import { examples } from './examples';
import { Jury } from './jury';
import { isHidden, readBallot } from './local';

function listen(fn: () => void) {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
}
function currentHash() {
  return location.hash;
}
function initialHash() {
  return null;
}

export function Deck({ id, shared }: { id: string | null; shared: boolean }) {
  const hash = useSyncExternalStore(listen, currentHash, initialHash);
  const router = useRouter();
  if (hash === null) return <p role="status">사연을 열고 있어요.</p>;
  const index = shared
    ? -1
    : id === null
      ? examples.findIndex((item) => !isHidden(item.id))
      : examples.findIndex((s) => s.id === id);
  const example = examples[index];
  const story = shared ? parseFragment(hash, Object.values(categories)) : example;
  const empty = !shared && id === null && !example;
  if (!story)
    return (
      <section className="journey-stack">
        <h2>{empty ? '표시할 사연이 없어요' : '사연을 열 수 없어요'}</h2>
        <p>
          {empty
            ? '이 탭에서 예시 사연을 모두 가렸어요.'
            : '링크가 끝까지 복사됐는지 확인해 주세요.'}
        </p>
        <Link className="poll-browse-link" href="/">
          피드로 돌아가기
        </Link>
      </section>
    );

  function next() {
    const rest = examples.slice(index + 1).concat(examples.slice(0, Math.max(index, 0)));
    const candidate = rest.find((item) => !isHidden(item.id) && !readBallot(item.id));
    router.replace(candidate ? '/polls/new?practice=1&case=' + candidate.id : '/');
    window.scrollTo(0, 0);
  }
  if (shared) return <SharedStory key={hash} story={story} next={next} />;
  return (
    <Jury
      key={example.id}
      story={story}
      exampleId={example.id}
      initialVote={readBallot(example.id)}
      storageId={example.id}
      next={next}
    />
  );
}

async function ballotId(story: Draft) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(story)),
  );
  return (
    'shared-' + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  );
}
function SharedStory({ story, next }: { story: Draft; next: () => void }) {
  const [id, setId] = useState<string | null>();
  useEffect(() => {
    let active = true;
    record('shared_open');
    ballotId(story)
      .catch(() => null)
      .then((key) => {
        if (active) setId(key);
      });
    return () => {
      active = false;
    };
  }, [story]);
  if (id === undefined) return <p role="status">판결 기록을 확인하고 있어요.</p>;
  return (
    <Jury
      story={story}
      next={next}
      storageId={id ?? undefined}
      initialVote={id ? readBallot(id) : null}
    />
  );
}
