// 판결 카드와 결과 시트가 읽는 화면용 형태.
// 체험판 Draft와 실제 사연 API 응답을 각각 이 형태로 바꿔 같은 컴포넌트를 쓴다.
// Node 테스트가 바로 읽도록 이 파일에는 타입 외의 import를 두지 않는다.
import type { Draft } from '@/api/poll/draft';
import type { OtherOpinion, VoteRequest, VoteResult } from '@/api/vote/schema';
import type { Submission } from './flow';

export type Side = 'A' | 'B';
export type ReasonSide = Side | 'COMMON';

// 서버가 이유 목록마다 붙이는 선택지(BE ReasonOptions.OTHER_REASON). 화면에서는 「기타」로 쓴다.
const OTHER_REASON = '기타: 자유로운 의견';
export const isOtherReason = (body: string) => body.trim() === OTHER_REASON;
const reasonLabel = (body: string) => (isOtherReason(body) ? '기타' : body);

export type CourtStory = {
  title: string;
  // 표시명(우정, 연애 …). 카테고리 색 변수와 아이콘 이름에 그대로 쓴다.
  category: string;
  mode: 'BINARY' | 'SCALE';
  A: string;
  B: string;
  body: string;
  left: { text: string; soon: boolean };
  reasons: { A: string[]; B: string[]; COMMON?: string[] };
  // 실제 사연에서만 있다. reasons와 같은 순서의 publicId다.
  reasonIds?: { A: string[]; B: string[]; COMMON?: string[] };
  // 서버가 붙인 「기타」 선택지의 publicId. 확인창의 기타 칩이 대신하고, 의견을 적으면 함께 보낸다.
  otherIds?: Partial<Record<ReasonSide, string>>;
};

// side가 null이면 정도형 5:5로 판결한 사람의 의견이다.
export type Opinion = { id?: string; side: Side | null; name: string; body: string; time: string };

export type CourtResult = {
  // 체험판 예시 값이면 화면에 「예시」라고 적는다.
  sample: boolean;
  total: number;
  // 머리 비율의 A 몫(0~10).
  head: number;
  a: number;
  b: number;
  tie: number;
  aPct: number;
  // 정도형 0~10점별 표 수. 인덱스가 A에 준 점수다.
  counts: number[] | null;
  // 작성자와 마감 사연을 보는 사람은 내 판결이 없다.
  mine: {
    side: Side | null;
    // 명세의 myVote에는 정도형 점수가 없어 방금 제출한 화면에서만 안다.
    score: number | null;
    reasons: string[];
    opinion: string;
  } | null;
  reasons: { side: ReasonSide; body: string; pct: number | null }[];
  opinionCount: number;
  opinions: Opinion[];
  // score는 A의 몫이다. 양자택일은 A 10, B 0으로 둔다.
  ai: { score: number; body: string } | null;
};

// 칩은 「41분」「5시간」「D-5」, 6시간 미만은 마감 임박이다.
export function deadlineLabel(expiresAt: string, now: number, closed = false) {
  const ms = Date.parse(expiresAt) - now;
  if (closed || !(ms > 0)) return { text: '마감', soon: false };
  const minutes = Math.ceil(ms / 60_000);
  if (minutes < 60) return { text: minutes + '분', soon: true };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { text: hours + '시간', soon: hours < 6 };
  return { text: 'D-' + Math.ceil(ms / 86_400_000), soon: false };
}

// 체험판 사연은 고른 기간을 그대로 남은 시간으로 보여 준다.
export function durationLeft(duration: Draft['duration']) {
  if (duration === '일주일') return { text: 'D-7', soon: false };
  const day = /^(\d+)일$/.exec(duration);
  if (day) return { text: 'D-' + day[1], soon: false };
  if (duration === '24시간') return { text: 'D-1', soon: false };
  const hour = /^(\d+)시간$/.exec(duration);
  return { text: duration, soon: !!hour && Number(hour[1]) < 6 };
}

export function fromDraft(draft: Draft): CourtStory {
  return {
    title: draft.title,
    category: draft.category,
    mode: draft.mode,
    A: draft.A,
    B: draft.B,
    body: draft.body,
    left: durationLeft(draft.duration),
    reasons: draft.reasons,
  };
}

// 머리 비율·편별 비율. 정도형의 5:5 표는 A·B 비율에서 뺀다.
export function shares(a: number, b: number) {
  return a + b ? Math.round((a * 100) / (a + b)) : 50;
}

export function timeAgo(at: string, now: number) {
  const minutes = Math.floor((now - Date.parse(at)) / 60_000);
  if (!(minutes >= 1)) return '방금 전';
  if (minutes < 60) return minutes + '분 전';
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + '시간 전';
  return Math.floor(hours / 24) + '일 전';
}

export function fromOpinion(item: OtherOpinion, now: number): Opinion {
  return {
    id: item.publicId,
    side: item.side === 'NEUTRAL' ? null : item.side,
    name: item.nickname ?? '배심원',
    body: item.body,
    time: timeAgo(item.createdAt, now),
  };
}

// score: 방금 제출한 정도형 점수. 명세의 myVote에는 점수가 없어 다시 열면 모른다.
// opinion: 방금 적은 기타 의견. 결과 응답에는 내 의견 본문이 없다.
export function fromVoteResult(
  result: VoteResult,
  now: number,
  mine?: { score: number | null; opinion: string },
): CourtResult {
  const scale = result.poll.judgeType === 'SCALE';
  const human = result.humanResult;
  const a = human?.sideCounts.A ?? 0;
  const b = human?.sideCounts.B ?? 0;
  const vote = result.myVote;
  const side = vote && vote.side !== 'NEUTRAL' ? vote.side : null;
  const binaryScore = side === 'A' ? 10 : side === 'B' ? 0 : null;
  const ai = result.aiResult;
  return {
    sample: false,
    total: result.totalVotes,
    head: human?.result.A ?? 5,
    a,
    b,
    tie: human?.sideCounts.NEUTRAL ?? 0,
    aPct: shares(a, b),
    counts: scale ? (human?.distribution ?? null) : null,
    mine: vote && {
      side,
      score: scale ? (mine?.score ?? (vote.side === 'NEUTRAL' ? 5 : null)) : binaryScore,
      reasons: vote.selectedReasons.map((r) => reasonLabel(r.body)),
      opinion: mine?.opinion ?? '',
    },
    reasons: result.reasonResults.map((r) => ({
      side: r.side,
      body: reasonLabel(r.body),
      pct: r.percentage,
    })),
    opinionCount: result.otherOpinionCount,
    opinions: result.otherOpinions.map((item) => fromOpinion(item, now)),
    ai: ai && {
      score: ai.score ?? (ai.side === 'B' ? 0 : 10),
      body: ai.body,
    },
  };
}

const inputMethods = {
  swipe: 'SWIPE',
  slider: 'SLIDER',
  button: 'BUTTON',
  neutral: 'BUTTON',
} as const;

// 확인창에서 고른 내용을 투표 요청으로 바꾼다. 양자택일은 side, 정도형은 score만 보낸다.
export function toVoteRequest(story: CourtStory, s: Submission, ref?: string): VoteRequest {
  const group = s.side ?? 'COMMON';
  const ids = story.reasonIds?.[group] ?? [];
  const reasonPublicIds = s.picked.map((i) => ids[i]).filter(Boolean);
  const other = story.otherIds?.[group];
  if (s.opinion && other) reasonPublicIds.push(other);
  return {
    inputMethod: inputMethods[s.method],
    ...(story.mode === 'BINARY' ? { side: s.score > 5 ? 'A' : 'B' } : { score: s.score }),
    reasonPublicIds,
    ...(s.opinion ? { otherOpinion: s.opinion } : {}),
    fullRead: s.fullRead,
    ...(ref ? { ref } : {}),
  };
}
