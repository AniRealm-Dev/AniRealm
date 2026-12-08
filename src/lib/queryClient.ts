import { QueryClient } from '@tanstack/react-query';

// Singleton shared across the app — placed outside component tree to prevent
// QueryClient recreation on every render.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,   // 5 min: re-use cache between route navigations
      gcTime:    15 * 60 * 1000,  // 15 min: keep unused data in memory
      // A 429 must wait for a user retry so provider Retry-After is respected.
      retry: false,
    },
  },
});
