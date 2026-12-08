'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useCollection } from '@/hooks/useCollection';
import { useAuth } from '@/hooks/useAuth';
import { useAppStore } from '@/store/useAppStore';
import { MediaCard }     from '@/components/media/MediaCard';
import { DetailModal }   from '@/components/media/DetailModal';
import { AuthModal }     from '@/components/auth/AuthModal';
import { TopNav }        from '@/components/layout/TopNav';
import type { JikanMedia } from '@/types/jikan';
import { filterCollectionEntries, getCollectionEntryKind, mediaIdentity } from '@/types/collection';
import type { CollectionMediaType, CollectionStatus } from '@/types/collection';
import { SkeletonGrid } from '@/components/ui/Skeleton';

const MEDIA_TABS: { value: CollectionMediaType; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'anime', label: 'Anime' },
  { value: 'manga', label: 'Manga' },
  { value: 'novel', label: 'Novels' },
];

const STATUSES: { value: 'all' | CollectionStatus; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'plan_to_watch', label: 'Plan to Watch / Read' },
  { value: 'watching', label: 'Watching / Reading' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'dropped', label: 'Dropped' },
];

const SORT_OPTIONS = [
  { value: 'added', label: 'Recently added' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'score', label: 'Highest score' },
] as const;
type CollectionSort = typeof SORT_OPTIONS[number]['value'];

function statusLabel(status: 'all' | CollectionStatus, mediaType: CollectionMediaType): string {
  if (status === 'all') return 'All statuses';
  if (mediaType === 'anime') {
    return status === 'plan_to_watch' ? 'Plan to Watch' : status === 'watching' ? 'Watching' : STATUSES.find((item) => item.value === status)!.label;
  }
  if (mediaType === 'manga' || mediaType === 'novel') {
    return status === 'plan_to_watch' ? 'Plan to Read' : status === 'watching' ? 'Reading' : STATUSES.find((item) => item.value === status)!.label;
  }
  return STATUSES.find((item) => item.value === status)!.label;
}

export default function CollectionPage() {
  const { collection, profileUsername, isLoading, loadError, retryLoad } = useCollection();
  const { user, loading: authLoading } = useAuth();
  const { searchQuery, setSearchQuery } = useAppStore();
  const [activeMediaType, setActiveMediaType] = useState<CollectionMediaType>('all');
  const [activeStatus, setActiveStatus] = useState<'all' | CollectionStatus>('all');
  const [sortBy, setSortBy] = useState<CollectionSort>('added');

  // Convert slim CollectionEntry → minimal JikanMedia shape for MediaCard
  const visibleEntries = useMemo(
    () => filterCollectionEntries(collection, { mediaType: activeMediaType, status: activeStatus, query: searchQuery }),
    [collection, activeMediaType, activeStatus, searchQuery],
  );
  const totalEntries = useMemo(() => filterCollectionEntries(collection).length, [collection]);
  const statusCounts = useMemo(() => Object.fromEntries(STATUSES.map(({ value }) => [
    value,
    filterCollectionEntries(collection, { mediaType: activeMediaType, status: value, query: searchQuery }).length,
  ])) as Record<'all' | CollectionStatus, number>, [collection, activeMediaType, searchQuery]);
  const mediaCounts = useMemo(() => Object.fromEntries(MEDIA_TABS.map(({ value }) => [
    value,
    filterCollectionEntries(collection, { mediaType: value, status: activeStatus, query: searchQuery }).length,
  ])) as Record<CollectionMediaType, number>, [collection, activeStatus, searchQuery]);
  const libraryStats = useMemo(() => ({
    anime: filterCollectionEntries(collection, { mediaType: 'anime' }).length,
    manga: filterCollectionEntries(collection, { mediaType: 'manga' }).length,
    novels: filterCollectionEntries(collection, { mediaType: 'novel' }).length,
    completed: filterCollectionEntries(collection, { status: 'completed' }).length,
  }), [collection]);
  const sortedEntries = useMemo(() => [...visibleEntries].sort((a, b) => {
    if (sortBy === 'title') return (a.title_english || a.title).localeCompare(b.title_english || b.title);
    if (sortBy === 'score') return (b.score ?? -1) - (a.score ?? -1);
    return b.addedAt - a.addedAt;
  }), [visibleEntries, sortBy]);
  const exploreHref = activeMediaType === 'novel' ? '/novels' : activeMediaType === 'manga' ? '/manga' : '/anime';
  const exploreLabel = activeMediaType === 'novel' ? 'Explore novels' : activeMediaType === 'manga' ? 'Explore manga' : 'Explore anime';
  const displayName = profileUsername || user?.displayName?.trim() || 'AniRealm member';
  const initials = displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const items = sortedEntries
    .map((e): JikanMedia => ({
      mal_id:         e.mal_id,
      provider_id:    e.provider_id,
      media_kind:     getCollectionEntryKind(e) ?? undefined,
      score_source:   e.score_source,
      title:          e.title,
      title_english:  e.title_english,
      images:         { jpg: { image_url: e.img, small_image_url: e.img, large_image_url: e.img } },
      type:           e.type as never,
      score:          e.score,
      url: '', synopsis: null, genres: [], themes: [],
    } as unknown as JikanMedia));

  return (
    <>
      <TopNav />
      <section className="mb-7 overflow-hidden rounded-[1.6rem] border border-white/[0.09] bg-[radial-gradient(ellipse_at_83%_8%,rgba(139,92,246,0.18),transparent_40%),linear-gradient(120deg,rgba(24,22,34,0.96),rgba(11,10,16,0.96))] px-5 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] sm:px-8 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-violet-200/20 bg-gradient-to-br from-violet-300/20 to-white/[0.04] text-lg font-black tracking-tight text-violet-50 shadow-[0_8px_24px_rgba(81,52,140,0.16)]" aria-label={user ? `Profile initials ${initials || 'A'}` : 'Guest library'}>
              {user ? initials || 'A' : <i className="fas fa-bookmark text-base" aria-hidden />}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-violet-300">Your personal library</p>
              <h1 className="mt-1 truncate text-2xl font-extrabold tracking-tight text-white sm:text-3xl">My Collection</h1>
              <p className="mt-1 truncate text-xs text-neutral-400 sm:text-sm">
                {authLoading ? 'Checking account…' : user ? `Welcome back, ${displayName}` : 'Guest library · saved on this device'}
              </p>
            </div>
          </div>
          <span className="rounded-full border border-violet-200/20 bg-violet-300/[0.08] px-3 py-1.5 text-xs font-semibold text-violet-100" aria-live="polite">
            {isLoading ? 'Loading saved titles…' : loadError ? 'Library unavailable' : `${visibleEntries.length} shown · ${totalEntries} saved`}
          </span>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: 'Anime', value: libraryStats.anime },
            { label: 'Manga', value: libraryStats.manga },
            { label: 'Novels', value: libraryStats.novels },
            { label: 'Completed', value: libraryStats.completed },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-500">{label}</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-white">{isLoading ? '—' : value}</p>
            </div>
          ))}
        </div>
      </section>

      <nav aria-label="Collection media type" className="mb-3 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {MEDIA_TABS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={activeMediaType === value}
            onClick={() => setActiveMediaType(value)}
            className={`flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 motion-reduce:transition-none ${activeMediaType === value ? 'border-violet-300/30 bg-violet-300/15 text-violet-100' : 'border-white/10 bg-white/[0.025] text-neutral-400 hover:border-white/20 hover:text-white'}`}
          >
            {label}<span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px]">{mediaCounts[value]}</span>
          </button>
        ))}
      </nav>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Collection status filters" className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {STATUSES.map(({ value }) => (
          <button
            key={value}
            type="button"
            aria-pressed={activeStatus === value}
            onClick={() => setActiveStatus(value)}
            className={`flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 motion-reduce:transition-none ${activeStatus === value ? 'border-violet-300/30 bg-violet-300/15 text-violet-100' : 'border-white/10 bg-white/[0.025] text-neutral-400 hover:border-white/20 hover:text-white'}`}
          >
            {statusLabel(value, activeMediaType)}<span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px]">{statusCounts[value]}</span>
          </button>
        ))}
        </nav>
        <label className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.025] px-3 py-2 text-xs text-neutral-400">
          <span className="sr-only">Sort collection</span>
          <i className="fas fa-arrow-down-wide-short text-violet-200/80" aria-hidden />
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value as CollectionSort)} aria-label="Sort collection" className="min-h-7 bg-transparent text-xs font-semibold text-neutral-200 outline-none focus-visible:text-white">
            {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value} className="bg-[#15131c]">{option.label}</option>)}
          </select>
        </label>
      </div>

      {isLoading ? (
        <div className="mt-2 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 md:gap-8" role="status" aria-label="Loading your collection">
          <SkeletonGrid count={8} />
        </div>
      ) : loadError ? (
        <div className="mx-auto max-w-lg rounded-2xl border border-amber-200/15 bg-amber-200/[0.04] px-5 py-6 text-center text-sm text-neutral-300" role="alert">
          <p>Your collection could not be loaded. Your saved entries have not been cleared.</p>
          <button type="button" onClick={retryLoad} className="mt-4 rounded-lg border border-white/15 px-4 py-2 font-semibold text-violet-200 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">Try again</button>
        </div>
      ) : totalEntries === 0 ? (
        <div className="mx-auto max-w-lg rounded-3xl border border-dashed border-white/10 bg-white/[0.025] px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-300/10 text-xl text-violet-200"><i className="fas fa-bookmark" aria-hidden /></span>
          <h2 className="mt-4 text-lg font-bold text-white">Your library is ready for its first title</h2>
          <p className="mt-2 text-sm leading-6 text-neutral-400">Save anime, manga, or novels from their cards and choose a status to keep everything organized.</p>
          <Link href="/anime" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-violet-500 px-4 text-sm font-bold text-white transition-colors hover:bg-violet-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">Explore anime</Link>
        </div>
      ) : items.length === 0 ? (
        <div className="mx-auto max-w-md rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-10 text-center text-neutral-400">
          <p>{searchQuery ? `No ${activeMediaType === 'all' ? '' : `${MEDIA_TABS.find((tab) => tab.value === activeMediaType)?.label.toLowerCase()} `}titles match “${searchQuery}” in ${statusLabel(activeStatus, activeMediaType)}.` : `No ${activeMediaType === 'all' ? '' : `${MEDIA_TABS.find((tab) => tab.value === activeMediaType)?.label.toLowerCase()} `}titles are in ${statusLabel(activeStatus, activeMediaType)} yet.`}</p>
          <div className="mt-3 flex justify-center gap-4">
            {searchQuery && <button type="button" onClick={() => setSearchQuery('')} className="rounded px-2 py-1 text-sm font-semibold text-violet-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">Clear search</button>}
            {activeStatus !== 'all' && <button type="button" onClick={() => setActiveStatus('all')} className="rounded px-2 py-1 text-sm font-semibold text-violet-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">View all statuses</button>}
            {activeMediaType !== 'all' && <button type="button" onClick={() => setActiveMediaType('all')} className="rounded px-2 py-1 text-sm font-semibold text-violet-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">View all media</button>}
          </div>
          <Link href={exploreHref} className="mt-4 inline-flex min-h-10 items-center rounded-lg border border-violet-200/15 px-4 text-sm font-semibold text-violet-100 transition-colors hover:bg-violet-300/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">{exploreLabel}</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6 md:gap-8 mt-2">
          {items.map((item) => (
            <MediaCard key={mediaIdentity(item)} item={item} />
          ))}
        </div>
      )}

      <DetailModal />
      <AuthModal />
    </>
  );
}
