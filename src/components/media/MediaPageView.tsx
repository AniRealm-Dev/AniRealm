'use client';

import { useEffect } from 'react';
import { useInfiniteMedia } from '@/hooks/useInfiniteMedia';
import { useAppStore }      from '@/store/useAppStore';
import { MediaGrid }        from './MediaGrid';
import { GenreTags }        from '@/components/ui/GenreTags';
import { DetailModal }      from './DetailModal';
import { AuthModal }        from '@/components/auth/AuthModal';
import { TopNav }           from '@/components/layout/TopNav';
import type { SortMode, JikanMedia } from '@/types/jikan';

interface MediaPageViewProps {
  defaultMode: SortMode;
  title:       string;
}

export function MediaPageView({ defaultMode, title }: MediaPageViewProps) {
  const { mode, genre, searchQuery, setMode } = useAppStore();

  // Sync store on first mount
  useEffect(() => { setMode(defaultMode); }, [defaultMode, setMode]);

  const {
    data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage,
  } = useInfiniteMedia({ mode: mode || defaultMode, genre, search: searchQuery });

  const items: JikanMedia[] = (data?.pages ?? []).flatMap((p) => p.data);

  return (
    <>
      <TopNav />
      <section>
        <h1 className="text-5xl font-extrabold tracking-tighter">{title}</h1>
        <div className="w-16 h-1.5 bg-primary rounded-full mt-4 mb-7" />
        <GenreTags />
      </section>

      <MediaGrid
        items={items}
        isLoading={isLoading}
        isFetchingNext={isFetchingNextPage}
        hasNextPage={!!hasNextPage}
        onLoadMore={fetchNextPage}
        emptyMessage="No titles found. Try a different filter or search term."
      />

      {/* Global modals live here so they can be triggered from cards */}
      <DetailModal />
      <AuthModal />
    </>
  );
}
