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
import type { SortMode, JikanMedia } from '@/types/jikan';

interface MediaCatalogPageProps {
  kind: 'manga' | 'lightnovel';
  title: string;
  primaryMode: SortMode;
  popularMode: SortMode;
}

export function MediaCatalogPage({ kind, title, primaryMode, popularMode }: MediaCatalogPageProps) {
  const router = useRouter();
  const { genre, searchQuery, setMode, openDetail } = useAppStore();
  const [sortMode, setSortMode] = useState<SortMode>(primaryMode);
  const [randomKind, setRandomKind] = useState<'manga' | 'novel' | null>(null);
  useEffect(() => {
    const initialMode = new URLSearchParams(window.location.search).get('sort') === 'popular' ? popularMode : primaryMode;
    setSortMode(initialMode);
    setMode(initialMode);
  }, [primaryMode, popularMode, setMode]);
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('random');
    const expected = kind === 'manga' ? 'manga' : 'novel';
    if (requested !== expected) return;
    setRandomKind(expected);
    const params = new URLSearchParams(window.location.search);
    params.delete('random');
    router.replace(`${window.location.pathname}${params.size ? `?${params}` : ''}`, { scroll: false });
  }, [kind, router]);
  const randomQuery = useQuery({
    queryKey: ['random-media', randomKind],
    queryFn: ({ signal }) => fetchRandom(randomKind!, signal),
    enabled: randomKind !== null,
    retry: (failureCount, error) => error.message.includes('429') ? false : failureCount < 1,
    retryDelay: 1000,
  });
  useEffect(() => {
    if (!randomKind || !randomQuery.data) return;
    openDetail(randomQuery.data.mal_id, 'manga', randomQuery.data.provider_id);
    setRandomKind(null);
  }, [randomKind, randomQuery.data, openDetail]);
  const primary = useInfiniteMedia({ mode: sortMode, genre, search: searchQuery });
  const popular = useInfiniteMedia({ mode: popularMode }, !genre && !searchQuery && sortMode !== popularMode);
  const items: JikanMedia[] = (primary.data?.pages ?? []).flatMap((page) => page.data);
  const popularItems: JikanMedia[] = (popular.data?.pages ?? []).flatMap((page) => page.data);
  const searching = Boolean(genre || searchQuery);

  return (
    <>
      <TopNav />
      {randomKind && randomQuery.isLoading && <p className="mb-5 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-neutral-300" role="status">Finding a random {randomKind} title…</p>}
      {randomKind && randomQuery.isError && <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/15 bg-amber-200/[0.04] px-4 py-3 text-sm text-neutral-300" role="alert"><span>Could not load a random {randomKind} title.</span><button type="button" onClick={() => { void randomQuery.refetch(); }} className="rounded-lg border border-white/15 px-3 py-2 font-semibold text-violet-200 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">Retry</button></div>}
      <header className="mb-7">
        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-violet-300">AniRealm · {kind === 'manga' ? 'Manga catalog' : 'Novel catalog'}</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-400">{kind === 'manga' ? 'Browse manga by reader ratings, popularity, publication status, and genre.' : 'Browse novel-format titles by community ratings, popularity, publication status, and genre.'}</p>
      </header>

      {!searching && <FeaturedMediaHero kind={kind === 'manga' ? 'manga' : 'novel'} items={items} isLoading={primary.isLoading} isError={primary.isError} onRetry={() => { void primary.refetch(); }} />}
      {!searching && sortMode !== popularMode && <MediaShelf title={kind === 'manga' ? 'Popular Manga' : 'Popular Novels'} items={popularItems} isLoading={popular.isLoading} isError={popular.isError} onRetry={() => { void popular.refetch(); }} seeAllHref={`${kind === 'manga' ? '/manga' : '/novels'}?sort=popular`} />}

      <section aria-label={`Browse ${kind === 'manga' ? 'manga' : 'novels'} by genre`} className="mb-3">
        <div className="mb-2"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">Explore by category</p><h2 className="mt-1 text-lg font-bold text-white">Browse by genre</h2></div>
        <GenreTags />
      </section>

      <section aria-label={searching ? 'Catalog search results' : kind === 'manga' ? 'Top Manga' : 'Top Rated Novels'}>
        <div className="mb-1 flex items-end justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{searching ? 'Search Results' : sortMode === popularMode ? (kind === 'manga' ? 'Popular Manga' : 'Popular Novels') : kind === 'manga' ? 'Top Manga' : 'Top Rated Novels'}</h2>
          {!primary.isLoading && !primary.isError && <span className="text-xs text-neutral-500">{kind === 'manga' ? 'Manga' : 'Novel-format'} records only</span>}
        </div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-neutral-500">{searching ? 'Search and genre filters apply to this ranking.' : 'Switch between score and popularity rankings.'}</p>
          <CatalogSortToggle value={sortMode} topMode={primaryMode} popularMode={popularMode} onChange={(mode) => {
            setSortMode(mode);
            const params = new URLSearchParams(window.location.search);
            if (mode === popularMode) params.set('sort', 'popular');
            else params.delete('sort');
            const query = params.toString();
            window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
          }} />
        </div>
        <MediaGrid items={items} isLoading={primary.isLoading} isFetchingNext={primary.isFetchingNextPage} hasNextPage={!!primary.hasNextPage} isError={primary.isError} isNextPageError={primary.isFetchNextPageError} error={primary.error} onRetry={() => { void primary.refetch(); }} onRetryMore={() => { void primary.fetchNextPage(); }} onLoadMore={() => { void primary.fetchNextPage(); }} emptyMessage={`No ${kind === 'manga' ? 'manga' : 'novels'} match this search or genre.`} />
      </section>

      <DetailModal />
      <AuthModal />
    </>
  );
}
