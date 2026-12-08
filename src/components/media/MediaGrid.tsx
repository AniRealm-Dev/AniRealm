'use client';

import { useInView } from 'react-intersection-observer';
import { MediaCard }   from './MediaCard';
import { SkeletonGrid } from '@/components/ui/Skeleton';
import { mediaIdentity } from '@/types/collection';
import type { JikanMedia } from '@/types/jikan';

interface MediaGridProps {
  items:         JikanMedia[];
  isLoading:     boolean;
  isFetchingNext: boolean;
  hasNextPage:   boolean;
  isError:       boolean;
  isNextPageError?: boolean;
  error?:        Error | null;
  onRetry:       () => void;
  onRetryMore?:  () => void;
  onLoadMore:    () => void;
  emptyMessage?: string;
}

export function MediaGrid({
  items, isLoading, isFetchingNext, hasNextPage, isError, isNextPageError = false, error, onRetry, onRetryMore, onLoadMore, emptyMessage,
}: MediaGridProps) {
  const { ref: sentinelRef } = useInView({
    threshold: 0.1,
    onChange: (inView) => { if (inView && hasNextPage && !isFetchingNext) onLoadMore(); },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6 md:gap-8 mt-8">
        <SkeletonGrid />
      </div>
    );
  }

  if (!items.length) {
    const status = error?.message.match(/^Catalog API error: (\d{3})/)?.[1];
    const upstreamMessage = error?.message.match(/^Catalog API error: \d{3}:\s*(.+)$/)?.[1];
    const errorMessage = status
      ? upstreamMessage ?? `The catalog service returned HTTP ${status}. Please retry shortly.`
        : error?.message.includes('invalid list response')
        ? 'The catalog service returned data in an unexpected format.'
        : 'Catalog data could not be loaded. Please retry or check back shortly.';
    return (
      <div className="col-span-full text-center py-16 text-neutral-400 text-base" role={isError ? 'alert' : undefined}>
        <p>{isError ? errorMessage : emptyMessage ?? 'No results found.'}</p>
        {isError && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 rounded-xl border border-primary/40 px-4 py-2 text-sm font-semibold text-violet-200 transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6 md:gap-8 mt-8">
        {items.map((item) => (
          <MediaCard key={mediaIdentity(item)} item={item} />
        ))}
      </div>

      {/* Infinite scroll sentinel */}
      <div ref={sentinelRef} className="h-8" aria-hidden />
      {isFetchingNext && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6 md:gap-8 mt-6">
          <SkeletonGrid count={6} />
        </div>
      )}
      {isError && items.length > 0 && (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm text-neutral-400" role="status">
          <span>{isNextPageError ? 'More titles could not be loaded.' : 'Catalog results could not be refreshed.'}</span>
          <button type="button" onClick={isNextPageError ? (onRetryMore ?? onRetry) : onRetry} className="rounded px-1 font-semibold text-violet-300 underline underline-offset-4 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">
            Retry
          </button>
        </div>
      )}
      {hasNextPage && !isError && (
        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isFetchingNext}
            className="rounded-xl border border-violet-300/20 bg-violet-300/[0.06] px-5 py-2.5 text-sm font-semibold text-violet-100 transition-colors hover:border-violet-300/35 hover:bg-violet-300/[0.1] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
          >
            {isFetchingNext ? 'Loading more…' : 'Load more'}
          </button>
        </div>
      )}
    </>
  );
}
