'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { getGroup, subscribeGroup } from '@/lib/analytics';

// 이 기기에만 남기는 표시(처음 한 번 보는 안내, 신고해서 가린 사연). 서버 기록이 아니다.
// 저장소가 막혀 있으면 이 화면을 떠날 때까지만 기억한다.
const HINT = 'court:hint-seen';
const GUIDE = 'guide:seen';
const LOGIN_OFFER = 'login:first-vote';
const INSTALL_CLOSED = 'install:closed';
const INSTALL_ASKED = 'install:asked';
const VOTES = 'install:votes';
const OPINIONS = 'opinion:reported';
const REPORTED = 'poll:reported';

const memory = new Map<string, string>();
const listeners = new Set<() => void>();

function read(key: string) {
  try {
    return memory.get(key) ?? localStorage.getItem(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  listeners.forEach((notify) => notify());
}
function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener('storage', notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener('storage', notify);
  };
}

// 서버에서는 본 것으로 두어, 이미 본 사람에게 안내가 깜빡이지 않게 한다.
function useFirstTime(key: string) {
  const seen = useSyncExternalStore(
    subscribe,
    () => read(key) !== null,
    () => true,
  );
  const dismiss = useCallback(() => {
    if (read(key) === null) write(key, '1');
  }, [key]);
  return [!seen, dismiss] as const;
}
export function useCourtHint() {
  const group = useSyncExternalStore(subscribeGroup, getGroup, () => undefined);
  const [first, dismiss] = useFirstTime(HINT);
  return [first && group === 'A', dismiss] as const;
}
// 판결 화면에 처음 들어온 기기에 한 번 여는 조작 안내.
export const useFirstGuide = () => useFirstTime(GUIDE);

// 첫 판결 뒤 로그인 안내. 처음 부를 때만 true다.
export function takeLoginOffer() {
  if (read(LOGIN_OFFER) !== null) return false;
  write(LOGIN_OFFER, '1');
  return true;
}

// 피드의 설치 안내. ✕로 닫거나 설치하면 다시 권하지 않는다.
export const useInstallOffer = () => useFirstTime(INSTALL_CLOSED);

// 판결을 이만큼 한 기기에는 결과를 본 뒤 설치를 한 번 더 권한다. 피드 안내를 닫았어도 권한다.
const ASK_AFTER_VOTES = 3;
const voteCount = () => Number(read(VOTES)) || 0;
export function countVote() {
  if (voteCount() < ASK_AFTER_VOTES) write(VOTES, String(voteCount() + 1));
}
// 권할 때가 됐으면 처음 부를 때만 true다.
export function takeInstallAsk() {
  if (voteCount() < ASK_AFTER_VOTES || read(INSTALL_ASKED) !== null) return false;
  write(INSTALL_ASKED, '1');
  return true;
}
// 설치한 기기에는 어디서도 다시 권하지 않는다.
export function stopInstallOffers() {
  write(INSTALL_CLOSED, '1');
  write(INSTALL_ASKED, '1');
}

function reported(raw = read(REPORTED)): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.filter((slug) => typeof slug === 'string') : [];
  } catch {
    return [];
  }
}
export const isReported = (slug: string) => reported().includes(slug);
export function hideReported(slug: string) {
  if (!isReported(slug)) write(REPORTED, JSON.stringify([...reported(), slug]));
}
export function useReported(slug: string) {
  return useSyncExternalStore(
    subscribe,
    () => isReported(slug),
    () => false,
  );
}
export function hideOpinion(id: string) {
  const ids = reported(read(OPINIONS));
  if (!ids.includes(id)) write(OPINIONS, JSON.stringify([...ids, id]));
}
export function useReportedList(key = REPORTED) {
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  return useMemo(() => reported(raw), [raw]);
}

export const useHiddenOpinions = () => useReportedList(OPINIONS);
