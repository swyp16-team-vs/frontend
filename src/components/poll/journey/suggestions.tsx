import { useState, useEffect, useRef } from 'react';
import { suggestReasons } from '@/api/ai/api';
import { reasonRequest } from '@/api/ai/reasons';
import { ApiError } from '@/api/error';
import { buildKakaoStartUrl } from '@/api/auth/api';
import type { Draft } from '@/api/poll/draft';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

const mock = process.env.NODE_ENV === 'development';
export function Suggestions({
  draft,
  apply,
  canLogin,
}: {
  draft: Draft;
  apply: (reasons: Draft['reasons']) => void;
  canLogin: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [remaining, setRemaining] = useState<number>();
  const [message, setMessage] = useState('');
  const [login, setLogin] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      pending.current?.abort();
      pending.current = null;
    },
    [],
  );
  function close() {
    pending.current?.abort();
    pending.current = null;
    setOpen(false);
    setMessage('');
    setLogin(false);
  }
  async function generate() {
    if (pending.current) return;
    const request = reasonRequest(draft);
    if (!request.success) {
      setMessage('제목과 각 선택지는 100자, 설명은 3,000자 이내로 줄여 주세요.');
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setMessage('');
    setLogin(false);
    try {
      const { reasons, remainingToday } = await suggestReasons(
        request.data,
        AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]),
      );
      if (controller.signal.aborted) return;
      apply(reasons);
      setRemaining(remainingToday);
      close();
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err instanceof ApiError && err.status === 401) {
        setLogin(true);
        setMessage('로그인 후 다시 시도해 주세요. 입력한 내용은 그대로예요.');
      } else if (err instanceof ApiError && err.status === 429) {
        setRemaining(0);
        setMessage('오늘은 더 만들 수 없어요. 기존 이유로 계속할 수 있어요.');
      } else setMessage('이유를 불러오지 못했어요. 기존 이유는 그대로예요. 다시 시도해 주세요.');
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }
  return (
    <>
      <Button variant="secondary" disabled={remaining === 0} onClick={() => setOpen(true)}>
        {mock ? 'AI 이유 생성 테스트' : 'AI로 이유 만들기'}
      </Button>
      {remaining !== undefined && (
        <p role="status">
          {mock ? '예시 · ' : ''}오늘 남은 생성 횟수 {remaining}회
        </p>
      )}
      <ConfirmDialog
        open={open}
        title="판결 이유를 새로 만들까요?"
        description={
          mock
            ? '개발용 예시로 기존 이유를 교체해요. 실제 AI를 호출하지 않아요.'
            : '제목·선택지·설명을 AI 분석에 보내요. 개인 정보는 빼 주세요. 생성에 성공하면 기존 이유가 바뀌고 오늘 횟수가 차감돼요.'
        }
        confirmDisabled={remaining === 0}
        confirmLabel={message ? '다시 시도' : '생성하기'}
        onConfirm={generate}
        onClose={close}
      >
        {message && <p role="alert">{message}</p>}
        {login && canLogin && !mock && (
          <a className="poll-browse-link" href={buildKakaoStartUrl({ returnTo: '/polls/new' })}>
            카카오로 로그인하기
          </a>
        )}
      </ConfirmDialog>
    </>
  );
}
