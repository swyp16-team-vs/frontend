// 렌더링·캐시 전략 문서 "쿼리 키 지도" 기준
export const queryKeys = {
  polls: (filter?: unknown) => ['polls', filter] as const,
  poll: (slug: string) => ['poll', slug] as const,
  votesToday: () => ['votes', 'today'] as const,

  me: {
    feed: (filter?: unknown) => ['me', 'feed', filter] as const,
    // 개수를 세려고 끝까지 읽은 목록.
    feedAll: (filter?: unknown) => ['me', 'feed', 'all', filter] as const,
    viewer: (slug: string) => ['me', 'viewer', slug] as const,
    // 판결 탭이 처음 보여 줄 사연.
    court: () => ['me', 'court'] as const,
    next: (slug: string) => ['me', 'next', slug] as const,
    profile: () => ['me', 'profile'] as const,
    polls: (params?: unknown) => ['me', 'polls', params] as const,
    // 개수·목록을 한꺼번에 무효화할 때 쓴다.
    allPolls: () => ['me', 'polls'] as const,
    poll: (slug: string) => ['me', 'poll', slug] as const,
    result: (slug: string) => ['me', 'result', slug] as const,
    opinions: (slug: string) => ['me', 'result', slug, 'opinions'] as const,
    badges: () => ['me', 'badges'] as const,
  },

  shareToken: (slug: string) => ['shareToken', slug] as const,
} as const;
