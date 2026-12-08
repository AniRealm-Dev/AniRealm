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
  const { genre, searchQuery, setMode } = useAppStore();

  // Sync store on first mount
  useEffect(() => { setMode(defaultMode); }, [defaultMode, setMode]);

  const {
    data, isLoading, isError, isFetchNextPageError, error, isFetchingNextPage, hasNextPage, fetchNextPage, refetch,
  } = useInfiniteMedia({ mode: defaultMode, genre, search: searchQuery });

  const items: JikanMedia[] = (data?.pages ?? []).flatMap((p) => p.data);

  return (
    <>
      <TopNav />
      <header className="mb-7 border-b border-white/[0.07] pb-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-violet-300">AniRealm · {defaultMode === 'popular/anime' ? 'Popularity ranking' : 'Seasonal anime'}</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-neutral-400">{defaultMode === 'popular/anime' ? 'Anime ordered by Kitsu user popularity. Rankings reflect catalog activity, not live viewership.' : 'Explore anime marked as currently airing by the catalog and follow the titles that interest you.'}</p>
      </header>

      <section aria-label="Browse titles by genre" className="mb-2">
        <div className="mb-2 flex items-end justify-between gap-4 px-1">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-500">Refine your journey</p>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-white sm:text-xl">Browse by genre</h2>
          </div>
          <span className="hidden text-xs text-neutral-500 sm:block">Choose a category to update the collection</span>
        </div>
        <GenreTags />
      </section>

      <MediaGrid
        items={items}
        isLoading={isLoading}
        isFetchingNext={isFetchingNextPage}
        hasNextPage={!!hasNextPage}
        isError={isError}
        isNextPageError={isFetchNextPageError}
        error={error}
        onRetry={() => { void refetch(); }}
        onRetryMore={() => { void fetchNextPage(); }}
        onLoadMore={fetchNextPage}
        emptyMessage="No titles found. Try a different filter or search term."
      />

      {/* Global modals live here so they can be triggered from cards */}
      <DetailModal />
      <AuthModal />
    </>
  );
}
