import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api';

/** Retries only transient failures (network / 5xx); 4xx are deterministic. */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) =>
          failureCount < 2 && (!(error instanceof ApiError) || error.status === 0 || error.status >= 500),
      },
      mutations: { retry: false },
    },
  });
}
