import { z } from 'zod';

export const legacyPublishedKey = 'poll:published:v1';
export const publishedKey = 'poll:published:v2';
export const ballotPrefix = 'poll:vote:';
export const draftKey = 'poll:draft:v1';
export const durations = ['3시간', '6시간', '12시간', '24시간', '3일', '일주일'] as const;
export const sides = ['A', 'B'] as const;

const draftSchema = z.object({
  title: z.string(),
  category: z.string(),
  mode: z.enum(['BINARY', 'SCALE']),
  duration: z.enum(durations),
  A: z.string(),
  B: z.string(),
  body: z.string(),
  reasonsReviewed: z.boolean().optional(),
  reasons: z.object({
    A: z.array(z.string()).max(3),
    B: z.array(z.string()).max(3),
    COMMON: z.array(z.string()).max(6).optional(),
  }),
});
export type Draft = z.infer<typeof draftSchema>;

export function blankDraft(): Draft {
  return {
    title: '',
    category: '',
    mode: 'BINARY',
    duration: '24시간',
    A: '',
    B: '',
    body: '',
    reasons: { A: [], B: [] },
  };
}

export function restoreDraft(raw: string | null): Draft | null {
  if (!raw) return null;
  try {
    return draftSchema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    return null;
  }
}

export function validateDraft(draft: Draft, topics: readonly string[]) {
  if (Array.from(draft.title.trim()).length < 2) return '제목을 두 글자 이상 적어 주세요.';
  if (!topics.includes(draft.category)) return '카테고리를 골라 주세요.';
  if (!draft.A.trim() || !draft.B.trim()) return 'A편과 B편을 모두 적어 주세요.';
  if (draft.A.trim() === draft.B.trim()) return '두 선택지를 다르게 적어 주세요.';
  return null;
}

// 공유용 데이터는 URL의 # 뒤에만 둔다. 인코딩은 암호화가 아니다.
const maxFragment = 8000;
const sharedSchema = draftSchema.omit({ reasonsReviewed: true });
export function storyFragment(story: Draft) {
  const data = sharedSchema.safeParse(story).data;
  if (!data) return null;
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  if (bytes.length > (maxFragment * 3) / 4) return null;
  return (
    '#v1.' +
    btoa(String.fromCharCode(...bytes))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '')
  );
}

export function parseFragment(hash: string, topics: readonly string[]) {
  if (hash.length > maxFragment + 4 || !/^#v1\.[\w-]+$/.test(hash)) return null;
  try {
    const encoded = hash.slice(4).replaceAll('-', '+').replaceAll('_', '/');
    const draft = restoreDraft(
      new TextDecoder('utf-8', { fatal: true }).decode(
        Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)),
      ),
    );
    return draft && !validateDraft(draft, topics) && storyFragment(draft) === hash ? draft : null;
  } catch {
    return null;
  }
}

export const reportPrefix = 'poll:hidden:';
const hours = { '3시간': 3, '6시간': 6, '12시간': 12, '24시간': 24, '3일': 72, 일주일: 168 };
const entrySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  story: draftSchema,
  created: z.number().nonnegative(),
  votes: z.number().int().nonnegative(),
});
export type Entry = z.infer<typeof entrySchema>;
export function entries(raw: string | null): Entry[] {
  if (!raw) return [];
  const value = JSON.parse(raw);
  // 이전 체험판은 날짜 없이 한 건만 저장했다.
  const legacy = draftSchema.safeParse(value);
  if (legacy.success) return [{ id: 'legacy', story: legacy.data, created: 0, votes: 0 }];
  return z.array(entrySchema).parse(value);
}
// 구버전으로 돌아가서 새로 쓴 글도 다음 조회에서 합친다. v2 쓰기 실패 시 원본을 남긴다.
export function loadStories(storage: Storage) {
  const current = entries(storage.getItem(publishedKey));
  const old = storage.getItem(legacyPublishedKey);
  if (!old) return current;
  const merged = [...current];
  for (const entry of entries(old)) {
    if (
      merged.some(
        (item) =>
          item.id === entry.id && JSON.stringify(item.story) === JSON.stringify(entry.story),
      )
    )
      continue;
    let id = entry.id;
    while (merged.some((item) => item.id === id)) id += '-old';
    merged.unshift({ ...entry, id });
  }
  storage.setItem(publishedKey, JSON.stringify(merged));
  storage.removeItem(legacyPublishedKey);
  return merged;
}
export function deadline(item: Entry) {
  return item.created ? item.created + hours[item.story.duration] * 3600000 : Infinity;
}
export function editable(item: Entry, now: number) {
  return item.votes === 0 && deadline(item) > now;
}
export function needsReasons(a: Draft, b: Draft) {
  return (
    a.title !== b.title || a.mode !== b.mode || a.A !== b.A || a.B !== b.B || a.body !== b.body
  );
}
export function clearPollSession(storage: Storage) {
  for (const key of Object.keys(storage)) {
    if (
      key === draftKey ||
      key === legacyPublishedKey ||
      key === publishedKey ||
      key.startsWith(ballotPrefix) ||
      key.startsWith(reportPrefix)
    )
      storage.removeItem(key);
  }
}
