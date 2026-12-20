'use client';

import { track } from '@/lib/analytics';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api/error';
import { apiFetch } from '@/api/fetch';
import { queryKeys } from '@/api/keys';
import { badgeListSchema, badgePreview, claimedSchema, type Badge } from '@/api/member/badges';
import { BottomSheet } from '../ui/bottom-sheet';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { SelectionChip } from '../ui/selection-chip';
import { useToast } from '../ui/toast';
import { LoadError } from './account-gate';
import { Chevron } from './chevron';
import './badge-collection.css';

const path = '/rewards/me/badges';
const queryKey = queryKeys.me.badges();

async function getBadges() {
  try {
    return badgeListSchema.parse(await apiFetch(path, { cache: 'no-store' })).data;
  } catch (error) {
    // 목록 API가 아직 없는 환경에서도 마이의 나머지 기능은 쓸 수 있다.
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

function Emblem({ badge }: { badge: Badge }) {
  const id = badge.badgeId <= 26 ? badge.badgeId : 1;
  // 시안의 26개 그림을 획득·잠금 순으로 8열에 배치한다.
  const index = (id - 1) * 2 + (badge.isEarned ? 0 : 1);
  return (
    <span
      className="badge-emblem"
      aria-hidden="true"
      style={{
        backgroundPosition: `${((index % 8) * 100) / 7}% ${(Math.floor(index / 8) * 100) / 6}%`,
      }}
    />
  );
}

export function BadgeCollection() {
  const client = useQueryClient();
  const list = useQuery({ queryKey, queryFn: getBadges, retry: false, staleTime: 0 });
  const [open, setOpen] = useState(false);
  const [selected, select] = useState<Badge | null>(null);
  const [category, filter] = useState('전체');
  const trigger = useRef<HTMLButtonElement>(null);
  const tile = useRef<HTMLButtonElement>(null);
  const [showToast, toast] = useToast();
  const seen = useMutation({
    mutationFn: () => apiFetch<void>(path + '/seen', { method: 'POST' }),
    onSuccess: () => client.invalidateQueries({ queryKey }),
    retry: false,
  });
  const available = !!list.data?.totalCount;
  // 토스트 수령과 전체 보기의 읽음 처리는 별개다. 수령 POST는 자동 재시도하지 않는다.
  useEffect(() => {
    if (!available) return;
    const timer = setTimeout(() => {
      void apiFetch(path + '/toasts/claim', { method: 'POST' })
        .then((raw) => {
          const { badges } = claimedSchema.parse(raw).data;
          if (badges.length)
            showToast(
              badges.length === 1
                ? `‘${badges[0].name}’ 배지를 받았어요`
                : `새 배지 ${badges.length}개를 받았어요`,
            );
        })
        .catch(() => {
          /* 수령에 실패해도 목록에서 확인할 수 있다. */
        });
    }, 0);
    return () => clearTimeout(timer);
  }, [available, showToast]);

  if (!list.data)
    return list.isError ? (
      <section className="my-section">
        <LoadError message="배지를 불러오지 못했어요." retry={() => void list.refetch()} />
      </section>
    ) : null;
  if (!available) return null;
  const { badges, totalCount, earnedCount, unseenCount } = list.data;
  const categories = Array.from(new Set(badges.map((b) => b.category)));
  function showAll(event: React.MouseEvent<HTMLButtonElement>) {
    trigger.current = event.currentTarget;
    filter('전체');
    setOpen(true);
    track('badge_opened');
    if (unseenCount && !seen.isPending) seen.mutate();
  }
  return (
    <section className="my-section" aria-labelledby="badge-title">
      <div className="my-heading">
        <h2 id="badge-title">
          배지 {earnedCount}/{totalCount}
        </h2>
        <button
          className="my-more"
          type="button"

          onClick={showAll}
          aria-haspopup="dialog"
        >
          {unseenCount > 0 && <strong className="badge-new">새 배지 {unseenCount}개</strong>}전체
          보기
          <Chevron />
        </button>
      </div>
      <button
        type="button"
        className="badge-preview"
        aria-label="배지 모아 보기"
        onClick={showAll}
        aria-haspopup="dialog"
      >
        {badgePreview(badges).map((b) => (
          <Emblem key={b.badgeId} badge={b} />
        ))}
      </button>
      {!open && !selected && toast}
      <BottomSheet
        title={`배지 ${earnedCount}/${totalCount}`}
        open={open}
        onClose={() => setOpen(false)}
        returnFocusRef={trigger}
      >
        {!selected && toast}
        <p className="my-note">
          받은 배지 {earnedCount}개 · 잠긴 배지 {totalCount - earnedCount}개
        </p>
        {seen.isError && (
          <LoadError message="새 배지 확인을 저장하지 못했어요." retry={() => seen.mutate()} />
        )}
        <div className="badge-filters" role="group" aria-label="배지 분류">
          {['전체', ...categories].map((c) => (
            <SelectionChip key={c} selected={category === c} onClick={() => filter(c)}>
              {c}
            </SelectionChip>
          ))}
        </div>
        {categories
          .filter((c) => category === '전체' || category === c)
          .map((c) => {
            const items = badges.filter((b) => b.category === c);
            return (
              <section key={c} className="badge-group">
                <h3>
                  {c}{' '}
                  <span className="my-note">
                    {items.filter((b) => b.isEarned).length}/{items.length}
                  </span>
                </h3>
                <div className="badge-grid">
                  {items.map((b) => (
                    <button
                      type="button"
                      key={b.badgeId}
                      aria-haspopup="dialog"
                      data-earned={b.isEarned}
                      onClick={(e) => {
                        tile.current = e.currentTarget;
                        select(b);
                      }}
                    >
                      <Emblem badge={b} />
                      {b.isEarned ? (
                        b.name
                      ) : (
                        <>
                          <span className="sr-only">잠긴 배지 힌트</span>
                          {b.hint}
                        </>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
      </BottomSheet>
      {selected && (
        <ConfirmDialog
          open
          eyebrow={selected.category}
          title={selected.isEarned ? selected.name : '잠긴 배지'}
          description={selected.isEarned ? selected.description : selected.hint}
          cancelLabel={null}
          confirmLabel="확인"
          onClose={() => select(null)}
          onConfirm={() => select(null)}
          returnFocusRef={tile}
        >
          {toast}
          <Emblem badge={selected} />
        </ConfirmDialog>
      )}
    </section>
  );
}
