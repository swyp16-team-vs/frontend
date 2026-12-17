// 체험판 결과. 예시 배심원 20명에 내 판결을 더한 값이고 실제 집계와 섞지 않는다.
import type { Draft } from '@/api/poll/draft';
import { shares, type CourtResult } from '../court/model';
import type { Ballot } from './local';
import { leaning, practiceResult, sampleDecision } from './verdict';

// 예시 비율. 위에 있는 이유일수록, 내가 고른 이유일수록 조금 많다.
export function sampleShares(reasons: string[], picked: string[]) {
  const list = reasons.filter((r) => r.trim());
  const weights = list.map((r, i) => list.length - i + (picked.includes(r) ? 1 : 0));
  const sum = weights.reduce((s, w) => s + w, 0) || 1;
  return list.map((body, i) => ({ body, pct: Math.round((weights[i] * 100) / sum) }));
}

export function practiceCourtResult(story: Draft, ballot: Ballot, edit = false): CourtResult {
  const scale = story.mode === 'SCALE';
  const { counts, total, mean } = practiceResult(scale, ballot.score);
  const sum = (from: number, to: number) => counts.slice(from, to).reduce((s, n) => s + n, 0);
  const a = sum(6, 11);
  const b = sum(0, 5);
  const aPct = shares(a, b);
  const ai = sampleDecision(story);
  const reasons: CourtResult['reasons'] = scale
    ? sampleShares(
        story.reasons.COMMON ?? [...story.reasons.A, ...story.reasons.B],
        ballot.reasons,
      ).map((r) => ({ ...r, side: 'COMMON' as const }))
    : (['A', 'B'] as const).flatMap((side) =>
        sampleShares(story.reasons[side], ballot.reasons).map((r) => ({ ...r, side })),
      );
  // 작성자 미리보기에서는 다른 사람 의견 예시를 보여 주지 않는다.
  const opinions = edit
    ? []
    : [
        {
          side: ai.side,
          name: '예시 배심원',
          body: '각자 어떤 상황이었는지 먼저 들어 보고 싶어요.',
          time: '방금 전',
        },
      ];
  return {
    sample: true,
    total,
    // 머리 비율: 정도형은 평균, 양자택일은 A 비율을 10단위로 반올림한다.
    head: scale ? Math.round(mean) : Math.round(aPct / 10),
    a,
    b,
    tie: counts[5],
    aPct,
    counts: scale ? counts : null,
    mine: {
      side: leaning(ballot.score),
      score: ballot.score,
      reasons: ballot.reasons,
      opinion: ballot.opinion,
    },
    reasons,
    opinionCount: opinions.length,
    opinions,
    ai: {
      score: scale ? (ai.side === 'A' ? 7 : 3) : ai.side === 'A' ? 10 : 0,
      body: ai.reason,
    },
  };
}
