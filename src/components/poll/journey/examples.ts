import type { Draft } from '@/api/poll/draft';

// API 확정 전 화면 전용 예시. 사용자 입력을 외부로 보내지 않는다.
export const examples: Draft[] = [
  {
    title: '친구 생일 저녁, 계산은 누가 할까요?',
    category: '우정',
    mode: 'BINARY',
    duration: '24시간',
    A: '친구들이 사주기',
    B: '각자 계산하기',
    body: '친구 네 명이 생일마다 만나기로 했어요. 이번에 고른 식당은 평소보다 조금 비싸요. 케이크도 준비했는데 식사까지 선물해야 할까요?',
    reasons: {
      A: ['일 년에 한 번이니까', '기분 좋은 선물이 돼요', '다음 생일에도 돌아와요'],
      B: ['부담이 적어요', '케이크로 충분해요', '형편이 다르니까요'],
    },
  },
  {
    title: '회의가 늦어진 건 누구 책임일까요?',
    category: '직장',
    mode: 'SCALE',
    duration: '6시간',
    A: '자료를 늦게 보낸 동료',
    B: '일정을 바꾼 팀장',
    body: '팀장이 회의를 한 시간 앞당겼어요. 동료는 바뀐 일정을 확인했지만 원래 시간에 자료를 보냈고 결국 모두가 기다렸어요.',
    reasons: {
      A: ['변경을 확인했어요', '미리 알릴 수 있었어요', '자료가 꼭 필요했어요'],
      B: ['갑작스러운 변경이에요', '준비 시간이 부족했어요', '먼저 조율해야 해요'],
    },
  },
];

export function sampleReasons(draft: Draft) {
  const make = (label: string) => [
    label.trim() + ' 쪽이 더 합리적이에요',
    '상황을 고려했어요',
    '제 경험과 비슷해요',
  ];
  return { A: make(draft.A), B: make(draft.B) };
}
