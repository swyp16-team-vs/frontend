'use client';

import { record } from './events';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { storyFragment, type Draft } from '@/api/poll/draft';

export function Share({ story, id, compact }: { story: Draft; id?: string; compact?: boolean }) {
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState('');
  const [manual, setManual] = useState('');
  async function share() {
    setConfirm(false);
    setManual('');
    setMessage('');
    const fragment = id ? '' : storyFragment(story);
    if (fragment === null) {
      setMessage('링크로 보내기에는 사연이 너무 길어요. 설명을 줄여 주세요.');
      return;
    }
    const url =
      location.origin +
      '/polls/new' +
      (id ? '?practice=1&case=' + encodeURIComponent(id) : '?shared=1' + fragment);
    try {
      if (navigator.share) {
        await navigator.share({
          text: '이 사연, 너라면 몇 대 몇이야?',
          url,
        });
        record('share');
      } else {
        await navigator.clipboard.writeText(url);
        record('copy_link');
        setMessage('링크를 복사했어요.');
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setManual(url);
      setMessage('공유할 수 없어요. 아래 링크를 직접 복사해 주세요.');
    }
  }
  return (
    <div className="share-story">
      <Button
        aria-label={compact ? '사연 공유하기' : undefined}
        variant={compact || id ? 'secondary' : 'primary'}
        onClick={() => (id ? share() : setConfirm(true))}
      >
        {compact ? (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 15V3m-5 5 5-5 5 5M4 13v7h16v-7" />
          </svg>
        ) : id ? (
          '사연 공유하기'
        ) : (
          '친구에게 판결 부탁하기'
        )}
      </Button>
      {message && <p role="status">{message}</p>}
      {manual && (
        <input
          aria-label="직접 복사할 링크"
          readOnly
          value={manual}
          onFocus={(e) => e.target.select()}
        />
      )}
      <ConfirmDialog
        open={confirm}
        title="사연을 링크로 보낼까요?"
        description="제목, 설명, 선택지와 이유가 링크와 브라우저 방문 기록에 남을 수 있어요. 링크를 가진 누구나 내용을 볼 수 있고 보낸 뒤에는 회수할 수 없어요. 개인 정보가 없는지 확인해 주세요."
        confirmLabel="공유하기"
        onClose={() => setConfirm(false)}
        onConfirm={share}
      />
    </div>
  );
}
