import { z } from 'zod';
import {
  draftKey,
  publishedKey,
  ballotPrefix,
  reportPrefix,
  entries,
  editable,
  type Entry,
  type Draft,
} from '@/api/poll/draft';

const ballotSchema = z.object({
  score: z.number().int().min(0).max(10),
  reasons: z.array(z.string()),
  opinion: z.string(),
});
export type Ballot = z.infer<typeof ballotSchema>;

export function listStories() {
  return entries(sessionStorage.getItem(publishedKey));
}
export function publish(story: Draft, original?: Entry) {
  const all = listStories();
  const id = original?.id ?? crypto.randomUUID();
  if (original) {
    const current = all.find((item) => item.id === id);
    if (
      !current ||
      !editable(current, Date.now()) ||
      JSON.stringify(current) !== JSON.stringify(original)
    )
      throw new Error('stale');
  }
  const item = { id, story, created: original?.created ?? Date.now(), votes: 0 };
  sessionStorage.setItem(
    publishedKey,
    JSON.stringify(original ? all.map((old) => (old.id === id ? item : old)) : [item, ...all]),
  );
  if (!original) sessionStorage.removeItem(draftKey);
  return id;
}
export function removeStory(id: string) {
  sessionStorage.setItem(
    publishedKey,
    JSON.stringify(listStories().filter((item) => item.id !== id)),
  );
}
export type Target = 'story' | 'opinion';
export function isHidden(id: string, target: Target = 'story') {
  try {
    return !!sessionStorage.getItem(reportPrefix + target + ':' + id);
  } catch {
    return false;
  }
}
export function hide(id: string, target: Target, reason: string) {
  sessionStorage.setItem(reportPrefix + target + ':' + id, reason);
}

export function readBallot(id: string) {
  try {
    const item = sessionStorage.getItem(ballotPrefix + id);
    return item ? ballotSchema.parse(JSON.parse(item)) : null;
  } catch {
    return null;
  }
}

export function saveBallot(id: string, vote: Ballot) {
  try {
    sessionStorage.setItem(ballotPrefix + id, JSON.stringify(vote));
    return true;
  } catch {
    return false;
  }
}
