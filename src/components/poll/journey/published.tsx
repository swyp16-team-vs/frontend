import { useEffect, useState, startTransition } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SelectionChip } from '@/components/ui/selection-chip';
import { listStories, removeStory } from './local';
import { deadline, editable, type Entry } from '@/api/poll/draft';
import { sampleDecision } from './verdict';
import { Share } from './share';
import { record } from './events';

export function Published({
  selected,
  onEdit,
}: {
  selected: string | null;
  onEdit: (entry: Entry) => void;
}) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<{
    items: Entry[];
    now: number;
    legacyError: boolean;
  } | null>();
  const closed = useSearchParams().get('tab') === 'closed';
  const listUrl = '/polls/new?mine=1' + (closed ? '&tab=closed' : '');
  function setClosed(value: boolean) {
    router.replace('/polls/new?mine=1' + (value ? '&tab=closed' : ''), { scroll: false });
  }
  const [remove, setRemove] = useState(false);
  const [error, setError] = useState(false);
  function refresh() {
    try {
      setSnapshot({ ...listStories(), now: Date.now() });
    } catch {
      setSnapshot(null);
    }
  }
  useEffect(() => {
    startTransition(refresh);
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, []);
  if (snapshot === undefined) return <p role="status">내 사연을 불러오고 있어요.</p>;
  if (!snapshot)
    return (
      <section className="journey-stack">
        <p role="alert">이 탭의 저장 내용을 읽지 못했어요. 저장 설정을 확인해 주세요.</p>
        <Button onClick={refresh}>다시 시도</Button>
      </section>
    );
  const { items, now } = snapshot;
  const current = items.find((item) => item.id === selected);
  const open = items.filter((item) => deadline(item) > now);
  const ended = items.filter((item) => deadline(item) <= now);
  const visible = closed ? ended : open;
  function back() {
    router.replace(listUrl, { scroll: false });
  }
  return (
    <section className="journey-stack">
      {snapshot.legacyError && (
        <p role="status">이전 버전의 사연을 읽지 못했어요. 원본은 이 탭에 남겨 두었어요.</p>
      )}
      <div className="mine-summary">
        <p>이 탭에 올린 사연</p>
        <h2>총 {items.length}건</h2>
        <p>탭을 닫으면 사연이 사라져요. 공유한 링크의 판결은 합산되지 않아요.</p>
      </div>
      <div className="poll-browse-filters">
        <SelectionChip selected={!closed} onClick={() => setClosed(false)}>
          진행 중 {open.length}
        </SelectionChip>
        <SelectionChip selected={closed} onClick={() => setClosed(true)}>
          마감 {ended.length}
        </SelectionChip>
      </div>
      {selected && !current && <p role="status">삭제했거나 이 탭에 없는 사연이에요.</p>}
      {!visible.length && (
        <div className="poll-browse-panel">
          <h3>{closed ? '마감된 사연이 없어요' : '진행 중인 사연이 없어요'}</h3>
          <Link className="poll-browse-link" href="/polls/new">
            새 사연 쓰기
          </Link>
        </div>
      )}
      {visible.map((item) => (
        <Link
          key={item.id}
          href={listUrl + '&item=' + item.id}
          scroll={false}
          className="poll-browse-panel mine-card"
        >
          <p className="service-meta">
            {item.story.category} · {closed ? '마감' : '진행 중'} ·{' '}
            {item.story.mode === 'BINARY' ? '양자택일' : '정도형'}
          </p>
          <h3>{item.story.title}</h3>
          <div className="service-match">
            <span>A · {item.story.A}</span>
            <span>B · {item.story.B}</span>
          </div>
          <strong>
            관리하기 <span aria-hidden="true">→</span>
          </strong>
        </Link>
      ))}
      {current && (
        <>
          <BottomSheet open={!remove} title="내 사연 관리" onClose={back}>
            <div className="journey journey-stack">
              <p className="poll-browse-muted">
                {current.story.category} ·{' '}
                {deadline(current) <= now
                  ? '마감'
                  : current.created
                    ? new Date(deadline(current)).toLocaleString('ko-KR', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }) + ' 마감 예정'
                    : '기한 ' + current.story.duration}
              </p>
              <h2>{current.story.title}</h2>
              <div className="service-match">
                <span>A · {current.story.A}</span>
                <span>B · {current.story.B}</span>
              </div>
              {current.story.body && <p className="poll-browse-body">{current.story.body}</p>}
              <div className="poll-browse-panel">
                <h3>AI 판사 · 예시</h3>
                <p>
                  {sampleDecision(current.story).label} · {sampleDecision(current.story).reason}
                </p>
              </div>
              <p>체험판에서는 실제 투표 수와 결과를 집계하지 않아요.</p>
              {deadline(current) > now && <Share story={current.story} />}
              {editable(current, now) ? (
                <Button variant="secondary" onClick={() => onEdit(current)}>
                  사연 수정
                </Button>
              ) : (
                <p>판결이 시작됐거나 마감된 사연은 수정할 수 없어요.</p>
              )}
              <Button
                variant="danger"
                onClick={() => {
                  setError(false);
                  setRemove(true);
                }}
              >
                사연 삭제
              </Button>
            </div>
          </BottomSheet>
          <ConfirmDialog
            open={remove}
            title="사연을 삭제할까요?"
            description="이 탭에서 삭제하면 되돌릴 수 없어요. 이미 보낸 링크에는 사연이 남아 있어요."
            confirmVariant="danger"
            confirmLabel="삭제하기"
            onClose={() => setRemove(false)}
            onConfirm={() => {
              try {
                removeStory(current.id);
                record('delete');
                setRemove(false);
                refresh();
                back();
              } catch {
                setError(true);
              }
            }}
          >
            {error && <p role="alert">삭제하지 못했어요. 다시 시도해 주세요.</p>}
          </ConfirmDialog>
        </>
      )}
    </section>
  );
}
