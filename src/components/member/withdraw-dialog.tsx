'use client';

import { type RefObject, useId, useState } from 'react';
import { ApiError } from '@/api/error';
import { useMyRecord, useWithdrawMember } from '@/api/member/queries';
import { ConfirmDialog } from '../ui/confirm-dialog';
import './withdraw-dialog.css';

type WithdrawDialogProps = {
  returnFocusRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
};

export function WithdrawDialog({ returnFocusRef, onClose }: WithdrawDialogProps) {
  const inputId = useId();
  const [text, setText] = useState('');
  const { data: record } = useMyRecord();
  const withdraw = useWithdrawMember();
  // 성공하면 피드로 옮겨 가는 동안에도 닫거나 다시 보내지 못하게 한다.
  const busy = withdraw.isPending || withdraw.isSuccess;
  const count = record ? record.openCount + record.closedCount : 0;

  return (
    <ConfirmDialog
      open
      eyebrow="계정 탈퇴"
      title="탈퇴하면 이렇게 처리돼요"
      confirmLabel="탈퇴하기"
      confirmVariant="danger"
      confirmDisabled={text.trim() !== '탈퇴'}
      loading={busy}
      returnFocusRef={returnFocusRef}
      onClose={() => {
        if (!busy) onClose();
      }}
      onConfirm={() => withdraw.mutate({ confirmation: '탈퇴' })}
    >
      <ul className="withdraw-list">
        <li>
          내가 올린 사연{count > 0 ? ` ${count.toLocaleString('ko-KR')}개와` : '과'} 그 사연에 달린
          투표, 기타 의견이 모두 지워져요
        </li>
        <li>다른 사연에 쓴 기타 의견도 지워져요</li>
        <li>다른 사연에 남긴 판결은 결과가 바뀌지 않도록 익명으로 남아요</li>
        <li>레벨, 포인트, 배지가 사라지고 되돌릴 수 없어요</li>
      </ul>
      <label className="withdraw-label" htmlFor={inputId}>
        확인을 위해 「탈퇴」라고 적어 주세요
      </label>
      <input
        id={inputId}
        className="withdraw-input"
        value={text}
        placeholder="탈퇴"
        autoComplete="off"
        readOnly={busy}
        onChange={(e) => setText(e.target.value)}
      />
      {withdraw.isError && (
        <p className="my-alert withdraw-alert" role="alert">
          {withdraw.error instanceof ApiError && withdraw.error.status === 401
            ? '로그인이 끝났어요. 다시 로그인한 뒤 탈퇴해 주세요.'
            : '탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.'}
        </p>
      )}
    </ConfirmDialog>
  );
}
