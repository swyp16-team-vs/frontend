import { useState } from 'react';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { hide, type Target } from './local';
import { record } from './events';

const reasons = {
  story: ['권리침해', '금지 주제', '혐오 표현', '개인정보 노출', '의미 없는 내용'],
  opinion: ['욕설·혐오 표현', '개인정보 노출', '광고·도배', '사연과 관계없는 내용'],
};
export function Report({
  target,
  id,
  close,
  done,
}: {
  target: Target;
  id?: string;
  close: () => void;
  done: () => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState(false);
  function submit() {
    try {
      if (!id) throw new Error('missing');
      hide(id, target, reason);
    } catch {
      setError(true);
      return;
    }
    record(target === 'story' ? 'hide_story' : 'hide_opinion');
    done();
  }
  return (
    <BottomSheet
      open
      title={(target === 'story' ? '사연' : '의견') + ' 신고 이유'}
      closePlacement="footer"
      onClose={close}
      footer={
        <Button variant="danger" disabled={!reason} onClick={submit}>
          신고 체험하고 가리기
        </Button>
      }
    >
      <div className="journey journey-stack">
        <p>이 탭에서만 가려져요. 운영진에게는 전송되지 않아요.</p>
        <div className="report-reasons">
          {reasons[target].map((r) => (
            <button type="button" key={r} aria-pressed={r === reason} onClick={() => setReason(r)}>
              {r}
            </button>
          ))}
        </div>
        {error && (
          <p role="alert">가리지 못했어요. 브라우저 저장 설정을 확인한 뒤 다시 시도해 주세요.</p>
        )}
      </div>
    </BottomSheet>
  );
}
