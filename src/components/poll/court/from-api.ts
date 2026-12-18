// 사연 상세 응답을 판결 카드의 형태로 바꾼다. 결과 응답은 model.ts의 fromVoteResult가 맡는다.
import { categories, type PollDetail } from '@/api/poll/schema';
import { deadlineLabel, type CourtStory } from './model';

// 명세: 사연 상세의 이유 선택지에는 서버가 추가한 「기타」가 들어 있다.
const OTHER = '기타';

export function fromPoll(poll: PollDetail, now: number): CourtStory {
  const reasons: CourtStory['reasons'] = { A: [], B: [] };
  const reasonIds: NonNullable<CourtStory['reasonIds']> = { A: [], B: [] };
  const otherIds: NonNullable<CourtStory['otherIds']> = {};
  for (const option of poll.reasonOptions) {
    // 빈 문구는 확인창에서도 빠지므로 id 순서가 어긋나지 않게 여기서 함께 뺀다.
    if (!option.body.trim()) continue;
    if (option.body.trim() === OTHER) {
      otherIds[option.side] = option.publicId;
      continue;
    }
    (reasons[option.side] ??= []).push(option.body.trim());
    (reasonIds[option.side] ??= []).push(option.publicId);
  }
  return {
    title: poll.title,
    category: categories[poll.category],
    mode: poll.judgeType,
    A: poll.optionA,
    B: poll.optionB,
    body: poll.body,
    left: deadlineLabel(poll.expiresAt, now, poll.closed),
    reasons,
    reasonIds,
    otherIds,
  };
}
