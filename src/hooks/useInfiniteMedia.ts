'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchMediaList } from '@/lib/jikanClient';
import type { MediaQueryParams, JikanMedia, JikanListResponse } from '@/types/jikan';

type Params = Omit<MediaQueryParams, 'page'>;

export function useInfiniteMedia(params: Params) {
  return useInfiniteQuery<JikanListResponse<JikanMedia>, Error>({
    queryKey: ['media', params.mode, params.genre ?? null, params.search ?? ''],
    queryFn: ({ pageParam }) =>
      fetchMediaList({ ...params, page: pageParam as number }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.has_next_page
        ? lastPage.pagination.current_page + 1
        : undefined,
  });
}
