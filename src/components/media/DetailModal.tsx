'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAppStore } from '@/store/useAppStore';
import { useCollection } from '@/hooks/useCollection';
import { StatusDropdown } from './StatusDropdown';
import { Modal } from '@/components/ui/Modal';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { fetchMediaDetail, fetchAnimeCharacters } from '@/lib/jikanClient';
import { getMediaDestination } from '@/lib/mediaDestinations';
import { firstSafeMediaImageUrl, reportMediaImageFailure, safeCatalogDetailUrl, safeYouTubeVideoId } from '@/lib/mediaUrls';
import type { JikanCharacterEntry } from '@/types/jikan';

export function DetailModal() {
  const { detailItem, detailProviderId, detailKind, closeDetail } = useAppStore();
  const { getStatus, upsert, remove, isLoading: collectionLoading, loadError: collectionError } = useCollection();
  const [posterFailed, setPosterFailed] = useState(false);
  useEffect(() => { setPosterFailed(false); }, [detailItem, detailKind]);

  const { data: media, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['media-detail', detailKind, detailItem, detailProviderId],
    queryFn: ({ signal }) => fetchMediaDetail(detailItem!, detailKind, detailProviderId ?? undefined, signal),
    enabled: detailItem !== null,
    staleTime: 10 * 60 * 1000,
  });

  const {
    data: characters,
    isLoading: charactersLoading,
    isError: charactersError,
    refetch: refetchCharacters,
  } = useQuery({
    queryKey: ['anime-characters', detailProviderId],
    queryFn: ({ signal }) => fetchAnimeCharacters(detailProviderId!, signal),
    enabled: detailItem !== null && detailKind === 'anime' && !!detailProviderId && !!media,
    staleTime: 30 * 60 * 1000,
  });

  const status = media ? getStatus(media.mal_id, detailKind, media.provider_id, media.type) : null;
  const topChars: JikanCharacterEntry[] = (characters?.data ?? []).slice(0, 8);
  const isNovel = media?.type?.toLowerCase().includes('novel') ?? false;
  const mediaLabel = isNovel ? 'Novel' : detailKind === 'anime' ? 'Anime' : 'Manga';
  const destination = media ? getMediaDestination(isNovel ? 'novel' : detailKind) : null;
  const trailerId = media && detailKind === 'anime' && 'trailer' in media
    ? safeYouTubeVideoId(media.trailer?.youtube_id)
    : null;
  const showCharacters = detailKind === 'anime' && (charactersLoading || charactersError || topChars.length > 0);
  const showMediaAside = Boolean(trailerId) || showCharacters;
  const poster = firstSafeMediaImageUrl(
    media?.images?.jpg?.large_image_url,
    media?.images?.jpg?.image_url,
    media?.images?.webp?.large_image_url,
    media?.images?.webp?.image_url,
  );
  const catalogDetailUrl = safeCatalogDetailUrl(media?.url);

  return (
    <Modal open={detailItem !== null} onClose={closeDetail} maxWidth="max-w-5xl" ariaLabel="Media details">
      <div className="max-h-[88dvh] overflow-y-auto overscroll-contain">
        {isLoading ? (
          <div role="status" aria-label="Loading title details"><span className="sr-only">Loading title details…</span><DetailSkeleton /></div>
        ) : isError || !media ? (
          <div className="flex min-h-[24rem] flex-col items-center justify-center gap-4 px-6 text-center text-neutral-300" role="alert">
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-violet-200">AniRealm details</span>
            <h2 className="text-xl font-bold text-white">Details could not be loaded</h2>
            <p className="max-w-md text-sm leading-6 text-neutral-400">The catalog could not return this title right now. Try again in a moment.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => { void refetch(); }} disabled={isFetching} className="min-h-11 rounded-xl border border-violet-300/25 bg-violet-300/[0.07] px-4 text-sm font-semibold text-violet-100 transition-colors hover:bg-violet-300/15 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">
                {isFetching ? 'Retrying…' : 'Retry'}
              </button>
              <button type="button" onClick={closeDetail} className="min-h-11 rounded-xl border border-white/15 px-4 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">Close</button>
            </div>
          </div>
        ) : (
          <div className={`grid min-w-0 ${showMediaAside ? 'lg:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.85fr)]' : 'lg:grid-cols-1'}`}>
            <div className="contents">
              <header className="order-1 grid gap-0 border-b border-white/[0.08] bg-[radial-gradient(ellipse_at_85%_5%,rgba(139,92,246,0.16),transparent_40%),linear-gradient(125deg,#16131f,#0d0c12_68%)] sm:grid-cols-[13rem_minmax(0,1fr)] lg:order-none lg:col-start-1 lg:row-start-1">
                <div className="relative mx-auto aspect-[2/3] w-full max-w-[13rem] overflow-hidden bg-[linear-gradient(145deg,#211a35,#0d0c12)] sm:mx-0 sm:max-w-none">
                  {poster && !posterFailed ? (
                    <Image src={poster} alt={media.title_english || media.title} fill sizes="(max-width: 640px) 208px, 208px" className="object-cover" unoptimized onError={() => { reportMediaImageFailure(poster); setPosterFailed(true); }} />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-violet-100/65" role="img" aria-label={`Poster unavailable for ${media.title}`}>
                      <i className="fas fa-image text-3xl" aria-hidden />
                      <span className="text-[10px] font-semibold uppercase tracking-[0.16em]">Poster unavailable</span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent sm:hidden" aria-hidden />
                </div>

                <div className="flex min-w-0 flex-col justify-center px-5 py-7 sm:px-6 sm:py-8 lg:px-8">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-violet-200/20 bg-violet-300/[0.09] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-100">{mediaLabel}</span>
                    {media.type && <span className="rounded-full border border-white/10 bg-white/[0.035] px-3 py-1 text-[10px] font-semibold text-neutral-300">{media.type}</span>}
                    {media.status && <span className="rounded-full border border-white/10 bg-white/[0.035] px-3 py-1 text-[10px] font-semibold text-neutral-300">{media.status}</span>}
                  </div>
                  <h2 className="mt-4 max-w-3xl text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">{media.title_english || media.title}</h2>
                  {media.title_english && media.title_english !== media.title && <p className="mt-1 text-sm text-neutral-400">{media.title}</p>}

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-neutral-300">
                    <span className="font-bold text-amber-200">★ {media.score == null ? 'Rating unavailable' : `${media.score.toFixed(1)}/10`}</span>
                    {media.score != null && <span className="text-xs text-neutral-500">{media.score_source ? `${media.score_source} community rating` : 'Rating source unavailable'}</span>}
                    {'episodes' in media && media.episodes != null && <span>{media.episodes} episodes</span>}
                    {'chapters' in media && media.chapters != null && <span>{media.chapters} chapters</span>}
                    {'volumes' in media && media.volumes != null && <span>{media.volumes} volumes</span>}
                    {'year' in media && media.year && <span>{media.year}</span>}
                    {'duration' in media && media.duration && <span>{media.duration}</span>}
                    {'rating' in media && media.rating && <span>{media.rating}</span>}
                    {'published' in media && media.published.from && <span>{media.published.from}</span>}
                  </div>

                  {'studios' in media && media.studios?.length > 0 && <p className="mt-3 text-sm text-neutral-400"><span className="font-semibold text-neutral-300">Studio:</span> {media.studios.map((studio) => studio.name).join(', ')}</p>}
                  {'authors' in media && media.authors.length > 0 && <p className="mt-3 text-sm text-neutral-400"><span className="font-semibold text-neutral-300">Author:</span> {media.authors.map((author) => author.name).join(', ')}</p>}

                  {media.genres.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2" aria-label="Genres">
                      {media.genres.map((genre) => <span key={`${media.provider_id ?? media.mal_id}:${genre.mal_id}`} className="rounded-full border border-violet-200/15 bg-violet-300/[0.06] px-3 py-1.5 text-xs font-semibold text-violet-100/90">{genre.name}</span>)}
                    </div>
                  )}
                </div>
              </header>
              <section className="order-3 border-b border-white/[0.08] px-5 py-6 sm:px-6 lg:order-none lg:col-start-1 lg:row-start-2 lg:px-8" aria-labelledby="detail-story-heading">
                <h3 id="detail-story-heading" className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-400">Story</h3>
                <p className="mt-2 max-w-[54rem] whitespace-pre-line text-sm leading-7 text-neutral-300 sm:text-[15px]">{media.synopsis?.trim() || 'A synopsis is not available for this title.'}</p>
              </section>

              <section aria-label="Related title actions" className="order-4 flex flex-wrap items-center gap-3 px-5 py-5 sm:px-6 lg:order-none lg:col-start-1 lg:row-start-3 lg:px-8">
                <p className="w-full text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-500">Collection and links</p>
                <div onClick={(event) => event.stopPropagation()}>
                  <StatusDropdown current={status} onChange={(nextStatus) => upsert(media, nextStatus)} onRemove={() => remove(media.mal_id, detailKind, media.provider_id, media.type)} disabled={collectionLoading || collectionError} mediaLabel={media.title_english || media.title} mediaCategory={isNovel ? 'novel' : detailKind} />
                </div>
                {destination && <a href={destination.href} target="_blank" rel="noopener noreferrer" aria-label={`${destination.actionLabel}; opens a general ${destination.categoryLabel} destination in a new tab`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 text-sm font-bold text-white transition-colors hover:bg-violet-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200 motion-reduce:transition-none">{destination.actionLabel}<i className="fas fa-arrow-up-right-from-square text-xs" aria-hidden /></a>}
                {catalogDetailUrl && <a href={catalogDetailUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-neutral-200 transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200">Catalog details</a>}
                <p className="w-full text-xs leading-5 text-neutral-500">The external {destination?.categoryLabel} link opens a general destination. Title availability may vary.</p>
              </section>
            </div>

            {showMediaAside && <aside className="order-2 space-y-7 border-t border-white/[0.08] bg-[#0b0a10] p-5 sm:p-6 lg:order-none lg:col-start-2 lg:row-start-1 lg:row-span-3 lg:border-l lg:border-t-0 lg:p-7" aria-label="Trailer and characters">
              {trailerId && (
                <section aria-labelledby="detail-trailer-heading">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">Watch preview</p>
                  <h3 id="detail-trailer-heading" className="mt-1 text-lg font-bold text-white">Trailer</h3>
                  <div className="mt-3 aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-lg shadow-black/20">
                    <iframe src={`https://www.youtube-nocookie.com/embed/${trailerId}`} title={`${media.title_english || media.title} trailer`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen loading="lazy" className="h-full w-full border-0" />
                  </div>
                </section>
              )}

              {showCharacters && (
                <section aria-labelledby="detail-characters-heading">
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">Cast</p>
                      <h3 id="detail-characters-heading" className="mt-1 text-lg font-bold text-white">Characters</h3>
                    </div>
                    {charactersError && <button type="button" onClick={() => { void refetchCharacters(); }} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-violet-100 transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">Retry characters</button>}
                  </div>
                  {charactersLoading ? (
                    <p className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-5 text-sm text-neutral-400" role="status">Loading character information…</p>
                  ) : charactersError ? (
                    <p className="rounded-xl border border-amber-200/10 bg-amber-200/[0.035] px-4 py-5 text-sm text-neutral-400" role="status">Character information is temporarily unavailable.</p>
                  ) : (
                    <div className="flex gap-3 overflow-x-auto pb-2" aria-label="Character cast">
                      {topChars.map(({ character, role }) => {
                        const characterImage = firstSafeMediaImageUrl(
                          character.images?.jpg?.image_url,
                          character.images?.jpg?.large_image_url,
                          character.images?.webp?.image_url,
                          character.images?.webp?.large_image_url,
                        );
                        return <article key={character.mal_id} className="w-24 shrink-0 text-center">
                          <div className="relative mx-auto h-20 w-16 overflow-hidden rounded-xl border border-white/10 bg-violet-300/[0.08]">
                            <span className="flex h-full items-center justify-center text-lg font-bold text-violet-200" aria-label="Character artwork unavailable">{character.name.slice(0, 1)}</span>
                            {characterImage && <Image src={characterImage} alt={character.name} fill sizes="64px" className="object-cover" unoptimized onError={(event) => { reportMediaImageFailure(characterImage); event.currentTarget.style.opacity = '0'; }} />}
                          </div>
                          <p className="mt-2 line-clamp-2 text-xs font-semibold leading-4 text-white" title={character.name}>{character.name}</p>
                          <p className="mt-1 truncate text-[10px] text-neutral-500">{role}</p>
                        </article>;
                      })}
                    </div>
                  )}
                </section>
              )}
            </aside>}

          </div>
        )}
      </div>
    </Modal>
  );
}
