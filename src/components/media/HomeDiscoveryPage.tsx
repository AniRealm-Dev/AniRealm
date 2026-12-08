'use client';

import { useInfiniteMedia } from '@/hooks/useInfiniteMedia';
import { useAppStore } from '@/store/useAppStore';
import { TopNav } from '@/components/layout/TopNav';
import { AuthModal } from '@/components/auth/AuthModal';
import { DetailModal } from './DetailModal';
import { FeaturedMediaHero } from './FeaturedMediaHero';
import { MediaGrid } from './MediaGrid';
import { MediaShelf } from './MediaShelf';
import { GenreTags } from '@/components/ui/GenreTags';
import type { JikanMedia } from '@/types/jikan';

function pageItems(query: ReturnType<typeof useInfiniteMedia>): JikanMedia[] {
  return (query.data?.pages ?? []).flatMap((page) => page.data);
}

export function HomeDiscoveryPage() {
  const { genre, searchQuery } = useAppStore();
  const searching = Boolean(genre || searchQuery.trim());

  const anime = useInfiniteMedia({ mode: 'top/anime', genre, search: searchQuery });
  const popularAnime = useInfiniteMedia({ mode: 'popular/anime' }, !searching);
  const airingAnime = useInfiniteMedia({ mode: 'seasons/now' }, !searching);
  const popularManga = useInfiniteMedia({ mode: 'popular/manga' }, !searching);
  const popularNovels = useInfiniteMedia({ mode: 'popular/lightnovel' }, !searching);
  const mangaSearch = useInfiniteMedia({ mode: 'top/manga', genre, search: searchQuery }, searching);
  const novelSearch = useInfiniteMedia({ mode: 'top/lightnovel', genre, search: searchQuery }, searching);

  const animeItems = pageItems(anime);
  const popularAnimeItems = pageItems(popularAnime);
  const airingItems = pageItems(airingAnime);
  const popularMangaItems = pageItems(popularManga);
  const popularNovelItems = pageItems(popularNovels);
  const mangaItems = pageItems(mangaSearch);
  const novelItems = pageItems(novelSearch);

  return (
    <>
      {!searching && <TopNav overlay />}
      {searching && <TopNav />}

      {!searching ? (
        <>
          <h1 className="sr-only">Discover anime, manga, and novels</h1>
          <FeaturedMediaHero cinematic kind="anime" items={animeItems} isLoading={anime.isLoading} isError={anime.isError} onRetry={() => { void anime.refetch(); }} />
          <div className="relative z-10 -mt-2">
            <MediaShelf title="Currently Airing" items={airingItems} isLoading={airingAnime.isLoading} isError={airingAnime.isError} onRetry={() => { void airingAnime.refetch(); }} seeAllHref="/anime" />
          </div>
          <MediaShelf title="Popular Anime" items={popularAnimeItems} isLoading={popularAnime.isLoading} isError={popularAnime.isError} onRetry={() => { void popularAnime.refetch(); }} seeAllHref="/trending" ranked />
          <MediaShelf title="Popular Manga" items={popularMangaItems} isLoading={popularManga.isLoading} isError={popularManga.isError} onRetry={() => { void popularManga.refetch(); }} seeAllHref="/manga?sort=popular" />
          <MediaShelf title="Popular Novels" items={popularNovelItems} isLoading={popularNovels.isLoading} isError={popularNovels.isError} onRetry={() => { void popularNovels.refetch(); }} seeAllHref="/novels?sort=popular" />
          <section aria-label="Browse anime by genre" className="mb-8">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">A good place to start</p>
            <h2 className="mb-3 text-xl font-bold text-white">Explore anime by genre</h2>
            <GenreTags />
          </section>
        </>
      ) : (
        <section aria-label="Search all media categories" className="space-y-10">
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Search all titles</h1>
          <p className="text-sm text-neutral-400">Results for <span className="font-semibold text-white">{searchQuery || 'selected genre'}</span></p>
          <div>
            <h2 className="mb-3 text-xl font-bold text-white">Anime</h2>
            <MediaGrid items={animeItems} isLoading={anime.isLoading} isFetchingNext={anime.isFetchingNextPage} hasNextPage={Boolean(anime.hasNextPage)} isError={anime.isError} isNextPageError={anime.isFetchNextPageError} error={anime.error} onRetry={() => { void anime.refetch(); }} onRetryMore={() => { void anime.fetchNextPage(); }} onLoadMore={() => { void anime.fetchNextPage(); }} emptyMessage="No anime match this search." />
          </div>
          <div>
            <h2 className="mb-3 text-xl font-bold text-white">Manga</h2>
            <MediaGrid items={mangaItems} isLoading={mangaSearch.isLoading} isFetchingNext={mangaSearch.isFetchingNextPage} hasNextPage={Boolean(mangaSearch.hasNextPage)} isError={mangaSearch.isError} isNextPageError={mangaSearch.isFetchNextPageError} error={mangaSearch.error} onRetry={() => { void mangaSearch.refetch(); }} onRetryMore={() => { void mangaSearch.fetchNextPage(); }} onLoadMore={() => { void mangaSearch.fetchNextPage(); }} emptyMessage="No manga match this search." />
          </div>
          <div>
            <h2 className="mb-3 text-xl font-bold text-white">Novels</h2>
            <MediaGrid items={novelItems} isLoading={novelSearch.isLoading} isFetchingNext={novelSearch.isFetchingNextPage} hasNextPage={Boolean(novelSearch.hasNextPage)} isError={novelSearch.isError} isNextPageError={novelSearch.isFetchNextPageError} error={novelSearch.error} onRetry={() => { void novelSearch.refetch(); }} onRetryMore={() => { void novelSearch.fetchNextPage(); }} onLoadMore={() => { void novelSearch.fetchNextPage(); }} emptyMessage="No novels match this search." />
          </div>
        </section>
      )}

      <DetailModal />
      <AuthModal />
    </>
  );
}
