import type { ReactNode } from 'react';
import { Character } from '../member/character';
import './gone.css';

// 시안의 사연 상태 안내. 다시 시도해도 같으므로 다른 곳으로 가는 버튼만 둔다.
const GONE = {
  page: {
    image: 4,
    title: '페이지를 찾을 수 없어요',
    note: '주소가 바뀌었거나 없는 페이지예요.',
  },
  deleted: {
    image: 4,
    title: '삭제된 사연입니다',
    note: '글쓴이가 지운 사연은 다시 볼 수 없어요.',
  },
  missing: { image: 4, title: '사연을 찾을 수 없어요', note: '지워졌거나 주소가 바뀐 사연이에요.' },
  other: { image: 6, title: '내 사연이 아니에요', note: '내가 올린 사연만 관리할 수 있어요.' },
  hidden: {
    image: 6,
    title: '신고가 쌓여 가려진 사연이에요',
    note: '운영진이 검토하고 있어요.',
  },
  pending: {
    image: 6,
    title: '운영진이 검토 중인 사연이에요',
    note: '검토가 끝나면 다시 볼 수 있어요.',
  },
  reported: {
    image: 6,
    title: '신고해서 가린 사연이에요',
    note: '이 기기에서는 보이지 않아요. 운영진이 확인해요.',
  },
  empty: {
    image: 9,
    title: '판결할 사연을 모두 봤어요',
    note: '목록에서 결과를 다시 볼 수 있어요.',
  },
} as const;
export type GoneReason = keyof typeof GONE;

// 사연 조회 404의 이유. 구분할 수 없으면 찾을 수 없음이다.
export function goneFromCode(code: string): GoneReason {
  if (code === 'POLL_DELETED') return 'deleted';
  return code === 'POLL_HIDDEN' ? 'hidden' : 'missing';
}

export function Gone({
  reason,
  as: Title = 'h2',
  children,
}: {
  reason: GoneReason;
  as?: 'h1' | 'h2' | 'h3';
  children: ReactNode;
}) {
  const { image, title, note } = GONE[reason];
  return (
    <div className="poll-gone" role="status">
      <Character image={image} className="poll-gone-art" />
      <Title>{title}</Title>
      <p>{note}</p>
      {children}
    </div>
  );
}
