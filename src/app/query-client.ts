import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../services/api/errors';

export const queryKeys = {
  assignments: ['assignments'] as const,
  agent: ['agent'] as const,
};

const MAX_RETRIES = 2;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 30 * 60_000,
      retry: (failureCount, error) =>
        failureCount < MAX_RETRIES &&
        !(error instanceof ApiError && !error.isRetryable),
      refetchOnWindowFocus: false,
    },
  },
});
