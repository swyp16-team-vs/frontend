import { z } from 'zod';
import { draftKey, publishedKey, ballotPrefix, restoreDraft, type Draft } from '@/api/poll/draft';

const ballotSchema = z.object({
  score: z.number().int().min(0).max(10),
  reasons: z.array(z.string()),
  opinion: z.string(),
});
export type Ballot = z.infer<typeof ballotSchema>;

export function readPublished() {
  try {
    return restoreDraft(sessionStorage.getItem(publishedKey));
  } catch {
    return null;
  }
}
export function publish(story: Draft) {
  sessionStorage.setItem(publishedKey, JSON.stringify(story));
  sessionStorage.removeItem(draftKey);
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
