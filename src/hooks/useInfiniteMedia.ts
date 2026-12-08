'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { fetchMediaList } from '@/lib/jikanClient';
import type { MediaQueryParams, JikanMedia, JikanListResponse } from '@/types/jikan';
import { deduplicateMediaPages } from '@/types/collection';

type Params = Omit<MediaQueryParams, 'page'>;

export function useInfiniteMedia(params: Params, enabled = true) {
  const query = useInfiniteQuery<JikanListResponse<JikanMedia>, Error>({
    queryKey: ['media', params.mode, params.genre ?? null, params.search ?? ''],
    enabled,
    queryFn: ({ pageParam, signal }) =>
      fetchMediaList({ ...params, page: pageParam as number }, signal),
    initialPageParam: 1,
    retry: (failureCount, error) => {
      if (error.message.includes('429')) return false;
      return failureCount < 1;
    },
    retryDelay: 750,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.has_next_page
        ? lastPage.pagination.next_page ?? lastPage.pagination.current_page + 1
        : undefined,
    select: (data) => ({ ...data, pages: deduplicateMediaPages(data.pages) }),
  });

  const nextPageInFlight = useRef(false);
  const { fetchNextPage: queryFetchNextPage, hasNextPage, isFetching } = query;
  const fetchNextPage = useCallback(async () => {
    if (!hasNextPage || isFetching || nextPageInFlight.current) return;
    nextPageInFlight.current = true;
    try {
      await queryFetchNextPage({ cancelRefetch: false });
    } finally {
      nextPageInFlight.current = false;
    }
  }, [queryFetchNextPage, hasNextPage, isFetching]);

  return { ...query, fetchNextPage };
}
