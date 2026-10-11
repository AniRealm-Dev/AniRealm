import { QueryClient } from '@tanstack/react-query';

// Singleton shared across the app — placed outside component tree to prevent
// QueryClient recreation on every render.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,   // 5 min: re-use cache between route navigations
      gcTime:    15 * 60 * 1000,  // 15 min: keep unused data in memory
      retry: (failureCount, error: unknown) => {
        // Back off on Jikan 429 rate-limit responses — up to 3 retries
        if (error instanceof Error && error.message.includes('429')) {
          return failureCount < 3;
        }
        return false;
      },
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 30_000),
    },
  },
});
