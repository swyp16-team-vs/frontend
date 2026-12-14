import { z } from 'zod';

export const publishedKey = 'poll:published:v1';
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
  reasons: z.object({ A: z.array(z.string()).max(3), B: z.array(z.string()).max(3) }),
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
