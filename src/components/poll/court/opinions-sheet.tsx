'use client';

import { useState } from 'react';
import { useOtherOpinions } from '@/api/vote/queries';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { fromOpinion } from './model';
import { OpinionList } from './result';

// 「기타 의견 N개 모두 보기」. 열었을 때만 그려서 그때 처음 요청한다.
export function OpinionsSheet({ slug, onClose }: { slug: string; onClose: () => void }) {
  const [now] = useState(() => Date.now());
  const list = useOtherOpinions(slug);
  const pages = list.data?.pages ?? [];
  // 이어 받는 사이 새 의견이 올라와도 같은 의견을 두 번 그리지 않는다.
  const items = [
    ...new Map(pages.flatMap((page) => page.items).map((item) => [item.publicId, item])).values(),
  ].map((item) => fromOpinion(item, now));
  const total = pages.at(0)?.totalCount;

  return (
    <BottomSheet
      open
      title={'기타 의견' + (total === undefined ? '' : ' ' + total.toLocaleString('ko-KR'))}
      onClose={onClose}
    >
      <div className="grid gap-3">
        {items.length > 0 && <OpinionList items={items} />}
        {list.data && !items.length && (
          <p className="text-body-xs text-text-3">아직 기타 의견이 없어요.</p>
        )}
        {list.isPending && (
          <p role="status" className="text-body-xs text-text-3">
            의견을 불러오고 있어요.
          </p>
        )}
        {list.isError && !list.isFetching ? (
          <div className="grid gap-2">
            <p role="alert" className="text-body-xs text-text-3 text-center">
              의견을 불러오지 못했어요.
            </p>
            {/* 기준이 되는 의견이 지워지면 이어 받을 수 없어 처음부터 다시 읽는다. */}
            <Button variant="secondary" onClick={() => void list.refetch()}>
              다시 시도
            </Button>
          </div>
        ) : (
          list.hasNextPage && (
            <Button
              variant="secondary"
              loading={list.isFetchingNextPage}
              onClick={() => void list.fetchNextPage()}
            >
              더 보기
            </Button>
          )
        )}
      </div>
    </BottomSheet>
  );
}
