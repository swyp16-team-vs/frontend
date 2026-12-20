'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api/error';
import { apiFetch } from '@/api/fetch';
import { queryKeys } from '@/api/keys';
import { getMe } from '@/api/member/api';
import { pointMessages } from '@/lib/points';
import { ToastContent, SHOW_MS } from '../ui/toast';

const claim = 'judgevs:claim-points';
export function requestPointToasts(profileRefreshing = false) {
  window.dispatchEvent(new CustomEvent(claim, { detail: profileRefreshing }));
}

// 프로필을 이미 읽은 화면에서만 동작한다. 가입 화면에서 인증 요청을 시작하지 않는다.
export function PointNotifications() {
  const profile = useQuery({ queryKey: queryKeys.me.profile(), queryFn: getMe, enabled: false });
  if (!profile.data || (profile.error instanceof ApiError && profile.error.status === 401))
    return null;
  return <MemberNotifications />;
}

function MemberNotifications() {
  const client = useQueryClient();
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const [messages, setMessages] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const advance = useCallback(() => {
    setMessages((current) => current.slice(1));
    setIndex((n) => n + 1);
  }, []);

  useEffect(() => {
    let stopped = false;
    let running = false;
    let pending = false;
    async function collect(event?: Event) {
      if (document.hidden) return;
      if (running) {
        pending = true;
        return;
      }
      running = true;
      try {
        const raw = await apiFetch('/rewards/me/points/toasts/claim', { method: 'POST' });
        if (stopped) return;
        const batch = pointMessages(raw);
        if (batch.length) {
          setMessages((current) => current.concat(batch));
          if (!(event instanceof CustomEvent && event.detail === true))
            void client.invalidateQueries({ queryKey: queryKeys.me.profile() });
        }
      } catch {
        // 수령 실패는 판결 실패가 아니다. 다음 진입·복귀·판결 때 다시 확인한다.
      } finally {
        running = false;
        if (pending && !stopped) {
          pending = false;
          void collect();
        }
      }
    }
    window.addEventListener(claim, collect);
    document.addEventListener('visibilitychange', collect);
    const timer = setTimeout(collect, 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener(claim, collect);
      document.removeEventListener('visibilitychange', collect);
    };
  }, [client]);

  useEffect(() => {
    if (pathname === '/me' && previousPath.current !== pathname) requestPointToasts();
    previousPath.current = pathname;
  }, [pathname]);

  return messages.length ? <PointToast key={index} text={messages[0]} advance={advance} /> : null;
}

// 결과 시트가 열리면 바깥 알림은 보이지 않는다. 다른 알림이 끝난 뒤 열린 창에 표시한다.
function PointToast({ text, advance }: { text: string; advance: () => void }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    function sync() {
      const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
      const target = dialogs[dialogs.length - 1] ?? document.body;
      const busy = Array.from(target.querySelectorAll('.ui-toast:not([data-points])')).some(
        (el) => el.getClientRects().length > 0,
      );
      setHost(document.hidden || busy ? null : target);
    }
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { subtree: true, childList: true, attributeFilter: ['open'] });
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  useEffect(() => {
    if (!host) return;
    const timer = setTimeout(advance, SHOW_MS);
    return () => clearTimeout(timer);
  }, [advance, host, text]);
  return (
    host &&
    createPortal(
      <div className="ui-toast-region" role="status">
        <span className="ui-toast" data-points="">
          <ToastContent text={text} />
        </span>
      </div>,
      host,
    )
  );
}
