'use client';

import { useInView } from 'react-intersection-observer';
import { MediaCard }   from './MediaCard';
import { SkeletonGrid } from '@/components/ui/Skeleton';
import type { JikanMedia } from '@/types/jikan';

interface MediaGridProps {
  items:         JikanMedia[];
  isLoading:     boolean;
  isFetchingNext: boolean;
  hasNextPage:   boolean;
  onLoadMore:    () => void;
  emptyMessage?: string;
}

export function MediaGrid({
  items, isLoading, isFetchingNext, hasNextPage, onLoadMore, emptyMessage,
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
    return (
      <div className="col-span-full text-center py-16 text-neutral-500 text-base">
        {emptyMessage ?? 'No results found.'}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6 md:gap-8 mt-8">
        {items.map((item, i) => (
          <MediaCard key={item.mal_id} item={item} index={i} />
        ))}
      </div>

      {/* Infinite scroll sentinel */}
      <div ref={sentinelRef} className="h-8" aria-hidden />
      {isFetchingNext && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6 md:gap-8 mt-6">
          <SkeletonGrid count={6} />
        </div>
      )}
    </>
  );
}
