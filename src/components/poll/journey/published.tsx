import { useEffect, useState, startTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { readPublished } from './local';
import { sampleDecision } from './verdict';
import { Share } from './share';
import { publishedKey, type Draft } from '@/api/poll/draft';

export function Published() {
  const [story, setStory] = useState<Draft | null>();
  const [remove, setRemove] = useState(false);
  const [error, setError] = useState(false);
  const router = useRouter();
  useEffect(() => {
    startTransition(() => setStory(readPublished()));
  }, []);
  if (story === undefined) return <p role="status">사연을 확인하고 있어요.</p>;
  if (!story)
    return (
      <section className="journey-stack">
        <h2>이 탭에 올린 사연이 없어요</h2>
        <p>탭을 닫거나 로그아웃하면 저장한 사연이 사라져요.</p>
        <Link className="poll-browse-link" href="/polls/new">
          새 사연 쓰기
        </Link>
      </section>
    );
  return (
    <section className="journey-stack">
      <h2>이 탭에 사연을 올렸어요</h2>
      <p className="poll-browse-muted">
        링크를 보내면 친구도 판결할 수 있어요. 테스트용이라 서로의 판결은 합산되지 않아요.
      </p>
      <article className="poll-browse-panel">
        <p>
          {story.category} · {story.duration}
        </p>
        <h2>{story.title}</h2>
        <dl className="poll-browse-positions">
          <div>
            <dt>A편</dt>
            <dd>{story.A}</dd>
          </div>
          <div>
            <dt>B편</dt>
            <dd>{story.B}</dd>
          </div>
        </dl>
        <p className="poll-browse-body">{story.body}</p>
      </article>
      <section className="poll-browse-panel">
        <h3>AI 판사 · 예시</h3>
        <p>
          {sampleDecision(story).label} · {sampleDecision(story).reason}
        </p>
      </section>
      <Share story={story} />
      <Link href="/" className="poll-browse-link">
        피드로 돌아가기
      </Link>
      <Button
        variant="secondary"
        onClick={() => {
          setError(false);
          setRemove(true);
        }}
      >
        이 탭에서 삭제
      </Button>
      <ConfirmDialog
        open={remove}
        title="이 사연을 지울까요?"
        description="이미 보낸 링크에는 사연이 남아 있어요."
        confirmLabel="삭제"
        confirmVariant="danger"
        onClose={() => setRemove(false)}
        onConfirm={() => {
          try {
            sessionStorage.removeItem(publishedKey);
            router.replace('/');
          } catch {
            setError(true);
          }
        }}
      >
        {error && <p role="alert">삭제하지 못했어요.</p>}
      </ConfirmDialog>
    </section>
  );
}
