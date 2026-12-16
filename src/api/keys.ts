// 렌더링·캐시 전략 문서 "쿼리 키 지도" 기준
export const queryKeys = {
  polls: (filter?: unknown) => ['polls', filter] as const,
  poll: (slug: string) => ['poll', slug] as const,
  votesToday: () => ['votes', 'today'] as const,

  me: {
    feed: (filter?: unknown) => ['me', 'feed', filter] as const,
    viewer: (slug: string) => ['me', 'viewer', slug] as const,
    next: (slug: string) => ['me', 'next', slug] as const,
    profile: () => ['me', 'profile'] as const,
    nicknameCandidate: () => ['me', 'nicknameCandidate'] as const,
    summary: () => ['me', 'summary'] as const,
    pollCounts: () => ['me', 'pollCounts'] as const,
    polls: (params?: unknown) => ['me', 'polls', params] as const,
    poll: (slug: string) => ['me', 'poll', slug] as const,
    result: (slug: string) => ['me', 'result', slug] as const,
    opinions: (slug: string) => ['me', 'result', slug, 'opinions'] as const,
    badges: () => ['me', 'badges'] as const,
  },

  shareToken: (slug: string) => ['shareToken', slug] as const,
} as const;
