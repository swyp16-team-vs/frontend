'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError } from '@/api/error';
import { reasons, type Target } from '@/api/report/reasons';
import { reportContent } from '@/api/report/api';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { SelectionChip } from '@/components/ui/selection-chip';

function reportError(error: unknown) {
  if (!(error instanceof ApiError)) return '연결이 끊겼어요. 다시 시도해 주세요.';
  if (error.code === 'REPORT_TARGET_NOT_FOUND') return '이미 볼 수 없는 내용이에요.';
  if (error.status === 429) return '요청이 많아요. 잠시 후 다시 시도해 주세요.';
  // 기기를 구별하는 쿠키가 없으면 400이다.
  if (error.code === 'COMMON_BAD_REQUEST')
    return '쿠키가 막혀 있어 신고할 수 없어요. 쿠키를 허용하고 다시 시도해 주세요.';
  return '신고하지 못했어요. 다시 시도해 주세요.';
}

export function ReportSheet({
  targetType,
  targetId,
  onClose,
  onReported,
}: {
  targetType: Target;
  targetId: string;
  onClose: () => void;
  onReported: () => void;
}) {
  const [reason, setReason] = useState('');
  const report = useMutation({
    mutationFn: (value: string) => reportContent(targetType, targetId, value),
    onSuccess: onReported,
  });
  return (
    <BottomSheet
      open
      title={targetType === 'POLL' ? '사연 신고' : '기타 의견 신고'}
      closePlacement="footer"
      closeLabel="취소"
      onClose={() => {
        if (!report.isPending) onClose();
      }}
      footer={
        <Button
          variant="danger"
          disabled={!reason}
          loading={report.isPending}
          onClick={() => reason && report.mutate(reason)}
        >
          신고하기
        </Button>
      }
    >
      <div className="grid gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="신고 이유">
          {Object.entries(reasons[targetType]).map(([value, label]) => (
            <SelectionChip
              key={value}
              disabled={report.isPending}
              selected={reason === value}
              onClick={() => setReason(value)}
            >
              {label}
            </SelectionChip>
          ))}
        </div>
        <p className="text-caption-regular text-text-3">
          신고한 내용은 내 화면에서 바로 가려져요. 신고가 쌓이면 모두에게 가려지고 운영진이
          검토해요.
        </p>
        {report.isError && (
          <p role="alert" className="text-caption-bold text-status-danger">
            {reportError(report.error)}
          </p>
        )}
      </div>
    </BottomSheet>
  );
}
