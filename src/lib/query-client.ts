import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/error';

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) => {
          // 4xx는 재시도 안 함, 5xx·네트워크는 최대 2회
          if (error instanceof ApiError && error.status < 500) return false;
          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}
