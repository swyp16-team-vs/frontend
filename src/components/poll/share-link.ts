'use client';

import { track } from '@/lib/analytics';
import { useState } from 'react';
import { ApiError } from '@/api/error';
import { useShareToken } from '@/api/member/queries';

// Safari는 누른 뒤 응답을 기다리면 복사를 막는다. 쓰기를 먼저 시작하고 내용은 나중에 넘긴다.
async function copyLater(text: Promise<string>) {
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
    const blob = text.then((value) => new Blob([value], { type: 'text/plain' }));
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
  } else await navigator.clipboard.writeText(await text);
}

// 공유 토큰(ref)이 붙은 링크를 복사하고 결과를 toast로 알린다. 기기 공유창은 띄우지 않는다.
export function useShareLink(slug: string, showToast: (text: string) => void) {
  const [sharing, setSharing] = useState(false);
  const getToken = useShareToken(slug);

  async function share() {
    if (sharing) return;
    setSharing(true);
    const base = location.origin + '/polls/' + encodeURIComponent(slug);
    const link = getToken().then(
      (token) => base + '?ref=' + encodeURIComponent(token),
      (error) => {
        // 볼 수 없는 사연은 보내지 않는다. 그 밖의 실패는 유입만 세지 못할 뿐 링크는 열린다.
        if (error instanceof ApiError && error.status === 404) throw error;
        return base;
      },
    );
    let hidden = false;
    link.catch(() => (hidden = true));
    try {
      await copyLater(link);
      track('share_copied');
      showToast('링크를 복사했어요');
    } catch {
      showToast(
        hidden
          ? '지금은 공유할 수 없는 사연이에요'
          : '링크를 복사하지 못했어요. 다시 시도해 주세요',
      );
    } finally {
      setSharing(false);
    }
  }
  return [sharing, share] as const;
}
