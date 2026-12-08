'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useInfiniteMedia } from '@/hooks/useInfiniteMedia';
import { useAppStore } from '@/store/useAppStore';
import { MediaGrid } from './MediaGrid';
import { MediaShelf } from './MediaShelf';
import { GenreTags } from '@/components/ui/GenreTags';
import { DetailModal } from './DetailModal';
import { AuthModal } from '@/components/auth/AuthModal';
import { TopNav } from '@/components/layout/TopNav';
import { FeaturedMediaHero } from './FeaturedMediaHero';
import { CatalogSortToggle } from './CatalogSortToggle';
import { fetchRandom } from '@/lib/jikanClient';
import type { JikanMedia, SortMode } from '@/types/jikan';

export function AnimeDiscoveryPage() {
  const router = useRouter();
  const { genre, searchQuery, setMode, openDetail } = useAppStore();
  const [sortMode, setSortMode] = useState<SortMode>('top/anime');
  const [randomKind, setRandomKind] = useState<'anime' | 'manga' | 'novel' | null>(null);
  useEffect(() => { setMode(sortMode); }, [setMode, sortMode]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const kind = params.get('random');
    if (kind === 'anime' || kind === 'manga' || kind === 'novel') {
      setRandomKind(kind);
      router.replace('/anime', { scroll: false });
    }
  }, [router]);

  const randomQuery = useQuery({
    queryKey: ['random-media', randomKind],
    queryFn: ({ signal }) => fetchRandom(randomKind!, signal),
    enabled: randomKind !== null,
    retry: (failureCount, error) => error.message.includes('429') ? false : failureCount < 1,
    retryDelay: 1000,
  });
  useEffect(() => {
    if (!randomQuery.data || !randomKind) return;
    openDetail(randomQuery.data.mal_id, randomKind === 'anime' ? 'anime' : 'manga', randomQuery.data.provider_id);
    setRandomKind(null);
  }, [randomQuery.data, randomKind, openDetail]);

  const catalog = useInfiniteMedia({ mode: sortMode, genre, search: searchQuery });
  const popular = useInfiniteMedia({ mode: 'popular/anime' }, !genre && !searchQuery && sortMode !== 'popular/anime');
  const season = useInfiniteMedia({ mode: 'seasons/now' }, !genre && !searchQuery);
  const items: JikanMedia[] = (catalog.data?.pages ?? []).flatMap((page) => page.data);
  const popularItems: JikanMedia[] = (popular.data?.pages ?? []).flatMap((page) => page.data);
  const seasonalItems: JikanMedia[] = (season.data?.pages ?? []).flatMap((page) => page.data);
  const isSearching = Boolean(genre || searchQuery);

  return (
    <>
      <TopNav />
      <header className="mb-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-violet-300">AniRealm · Anime discovery</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Discover Anime</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-400">Find your next series among top-rated stories and what is airing now.</p>
      </header>

      {randomKind && randomQuery.isLoading && <p className="mb-5 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-neutral-300" role="status">Finding a random {randomKind} title…</p>}
      {randomKind && randomQuery.isError && <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/15 bg-amber-200/[0.04] px-4 py-3 text-sm text-neutral-300" role="alert"><span>Could not load a random title from the catalog.</span><button type="button" onClick={() => { void randomQuery.refetch(); }} className="rounded-lg border border-white/15 px-3 py-2 font-semibold text-violet-200 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">Retry</button></div>}

      {!isSearching && <FeaturedMediaHero kind="anime" items={items} isLoading={catalog.isLoading} isError={catalog.isError} onRetry={() => { void catalog.refetch(); }} />}

      {!isSearching && sortMode !== 'popular/anime' && <MediaShelf title="Popular Anime" items={popularItems} isLoading={popular.isLoading} isError={popular.isError} onRetry={() => { void popular.refetch(); }} seeAllHref="/trending" ranked />}
      {!isSearching && (
        <MediaShelf title="Currently Airing" items={seasonalItems} isLoading={season.isLoading} isError={season.isError} onRetry={() => { void season.refetch(); }} />
      )}

      <section aria-label="Browse anime by genre" className="mb-3">
        <div className="mb-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">Find your next favorite</p>
          <h2 className="mt-1 text-lg font-bold text-white">Browse by genre</h2>
        </div>
        <GenreTags />
      </section>

      <section aria-label={isSearching ? 'Anime search results' : sortMode === 'popular/anime' ? 'Popular Anime' : 'Top Rated Anime'}>
        <div className="mb-1 flex items-end justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{isSearching ? 'Anime Results' : sortMode === 'popular/anime' ? 'Popular Anime' : 'Top Rated Anime'}</h2>
          {!catalog.isLoading && !catalog.isError && <span className="text-xs text-neutral-500">Ratings shown on a 10-point scale</span>}
        </div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-neutral-500">{isSearching ? 'Results update as you search or choose a genre.' : 'Choose between catalog ratings and popularity rankings.'}</p>
          <CatalogSortToggle value={sortMode} topMode="top/anime" popularMode="popular/anime" onChange={setSortMode} />
        </div>
        <MediaGrid items={items} isLoading={catalog.isLoading} isFetchingNext={catalog.isFetchingNextPage} hasNextPage={!!catalog.hasNextPage} isError={catalog.isError} isNextPageError={catalog.isFetchNextPageError} error={catalog.error} onRetry={() => { void catalog.refetch(); }} onRetryMore={() => { void catalog.fetchNextPage(); }} onLoadMore={() => { void catalog.fetchNextPage(); }} emptyMessage="No anime match this search or genre." />
      </section>

      <DetailModal />
      <AuthModal />
    </>
  );
}
