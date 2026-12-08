'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import { useCollection } from '@/hooks/useCollection';
import { getMediaKind, mediaIdentity } from '@/types/collection';
import type { JikanMedia } from '@/types/jikan';
import { firstSafeMediaImageUrl, reportMediaImageFailure } from '@/lib/mediaUrls';
import { StatusDropdown } from './StatusDropdown';

interface FeaturedMediaHeroProps {
  kind: 'anime' | 'manga' | 'novel';
  items: JikanMedia[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  cinematic?: boolean;
}

const CATEGORY_COPY = {
  anime: { empty: 'Featured anime is unavailable right now.' },
  manga: { empty: 'Featured manga is unavailable right now.' },
  novel: { empty: 'Featured novels are unavailable right now.' },
} as const;

function mediaArtwork(item: JikanMedia): { backdrop: string; poster: string } {
  return {
    backdrop: firstSafeMediaImageUrl(item.backdrop_url),
    poster: firstSafeMediaImageUrl(
      item.images?.jpg?.large_image_url,
      item.images?.jpg?.image_url,
      item.images?.webp?.large_image_url,
      item.images?.webp?.image_url,
    ),
  };
}

export function FeaturedMediaHero({ kind, items, isLoading, isError, onRetry, cinematic = false }: FeaturedMediaHeroProps) {
  const reduceMotion = useReducedMotion();
  const openDetail = useAppStore((state) => state.openDetail);
  const { collection, getStatus, upsert, remove, isLoading: collectionLoading, loadError } = useCollection();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());

  const candidates: JikanMedia[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const identity = mediaIdentity(item);
    if (seen.has(identity) || !getMediaKind(item)) continue;
    seen.add(identity);
    candidates.push(item);
    if (candidates.length === 5) break;
  }
  const candidateKey = candidates.map(mediaIdentity).join('|');

  useEffect(() => setActiveIndex(0), [candidateKey]);
  useEffect(() => {
    if (paused || reduceMotion || candidates.length < 2) return;
    const timer = window.setInterval(() => setActiveIndex((index) => (index + 1) % candidates.length), 14000);
    return () => window.clearInterval(timer);
  }, [candidateKey, candidates.length, paused, reduceMotion]);

  const media = candidates.length ? candidates[activeIndex % candidates.length] : undefined;
  const artwork = media ? mediaArtwork(media) : { backdrop: '', poster: '' };
  const identity = media ? mediaIdentity(media) : '';
  const backdropFailed = failedImages.has(`${identity}:backdrop`);
  const posterFailed = failedImages.has(`${identity}:poster`);
  const showBackdrop = Boolean(artwork.backdrop && !backdropFailed);
  const image = showBackdrop ? artwork.backdrop : posterFailed ? '' : artwork.poster;
  const title = media ? media.title_english || media.title : '';
  const mediaKind = media ? getMediaKind(media) : null;
  const status = media ? getStatus(media.mal_id, mediaKind, media.provider_id, media.type) : null;
  const index = candidates.length ? activeIndex % candidates.length : 0;

  if (!media) {
    return (
      <section className={`${cinematic ? 'min-h-[min(63svh,640px)] rounded-[1.5rem] border border-white/[0.09] px-6 py-8 sm:min-h-[min(63svh,660px)] sm:px-10 lg:min-h-[500px]' : 'min-h-[300px] rounded-[1.75rem] border border-white/[0.09] px-6 py-8 sm:min-h-[330px] sm:px-10'} mb-8 flex flex-col justify-center overflow-hidden bg-[radial-gradient(ellipse_at_78%_18%,rgba(139,139,150,0.16),transparent_38%),linear-gradient(120deg,#171719,#0a0a0d)]`} aria-label={`${kind} featured titles`}>
        {isLoading ? (
          <div className="max-w-xl animate-pulse" role="status" aria-label={`Loading featured ${kind}`}>
            <span className="block h-3 w-28 rounded bg-violet-200/20" />
            <span className="mt-5 block h-9 w-3/4 rounded-lg bg-white/10" />
            <span className="mt-4 block h-4 w-full rounded bg-white/[0.07]" />
            <span className="mt-2 block h-4 w-2/3 rounded bg-white/[0.07]" />
            <span className="mt-7 block h-11 w-36 rounded-xl bg-violet-300/15" />
          </div>
        ) : (
          <div className="max-w-lg">
            <h2 className="text-2xl font-bold text-white">{isError ? 'Featured titles could not load' : 'Nothing to feature yet'}</h2>
            <p className="mt-2 text-sm text-neutral-400">{isError ? 'The catalog request failed. Try again when the service is available.' : CATEGORY_COPY[kind].empty}</p>
            {isError && <button type="button" onClick={onRetry} className="mt-5 min-h-11 rounded-xl border border-violet-200/20 bg-violet-300/10 px-4 text-sm font-semibold text-violet-100 transition-colors hover:bg-violet-300/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200">Retry catalog</button>}
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      className={`group/hero relative mb-8 overflow-hidden bg-[radial-gradient(ellipse_at_78%_18%,rgba(139,139,150,0.12),transparent_38%),#111113] ${cinematic
        ? 'min-h-[min(63svh,640px)] rounded-[1.5rem] border border-white/[0.13] shadow-[0_18px_48px_rgba(0,0,0,0.25)] sm:min-h-[min(63svh,660px)] lg:h-[min(63svh,680px)] lg:min-h-[500px]'
        : 'min-h-[460px] rounded-[1.75rem] border border-white/[0.1] shadow-[0_20px_60px_rgba(0,0,0,0.2)] sm:min-h-[500px] lg:h-[min(64svh,680px)] lg:min-h-[540px]'}`}
      aria-label={`${kind} featured title`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false); }}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={identity}
          className="absolute inset-0"
          initial={reduceMotion ? false : { opacity: 0, scale: 1.015 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.72, ease: 'easeInOut' }}
          aria-hidden="true"
        >
          {image && (
            showBackdrop ? (
            <Image
              src={image}
              alt=""
              fill
              priority={index === 0}
              sizes="100vw"
              unoptimized
              onError={() => { reportMediaImageFailure(image); setFailedImages((current) => new Set(current).add(`${identity}:backdrop`)); }}
              className="object-cover object-center"
            />
            ) : (
              <div className="absolute inset-y-0 right-0 w-full sm:w-[58%]">
                <Image
                  src={image}
                  alt=""
                  fill
                  priority={index === 0}
                  sizes="(max-width: 640px) 100vw, 58vw"
                  unoptimized
                  onError={() => { reportMediaImageFailure(image); setFailedImages((current) => new Set(current).add(`${identity}:poster`)); }}
                  className="object-contain object-right sm:object-center"
                />
              </div>
            )
          )}
          {!image && (
            <div className="absolute inset-0 flex items-center justify-end bg-[radial-gradient(ellipse_at_78%_40%,rgba(139,92,246,0.15),transparent_45%)] pr-8 text-violet-100/45 sm:pr-16" role="img" aria-label="Featured artwork unavailable">
              <div className="flex flex-col items-center gap-2">
                <i className="fas fa-image text-3xl" aria-hidden />
                <span className="text-[9px] font-bold uppercase tracking-[0.16em]">Artwork unavailable</span>
              </div>
            </div>
          )}
          <div className={`absolute inset-0 ${cinematic
            ? 'bg-[linear-gradient(90deg,rgba(8,7,13,0.88)_0%,rgba(8,7,13,0.72)_26%,rgba(8,7,13,0.34)_48%,rgba(8,7,13,0.04)_78%)]'
            : 'bg-[linear-gradient(90deg,rgba(8,7,13,0.96)_0%,rgba(8,7,13,0.83)_28%,rgba(8,7,13,0.48)_52%,rgba(8,7,13,0.08)_100%)]'}`} />
          <div className={`absolute inset-0 ${cinematic
            ? 'bg-[linear-gradient(0deg,rgba(8,7,13,0.92)_0%,rgba(8,7,13,0.42)_24%,rgba(8,7,13,0.08)_52%,transparent_75%)]'
            : 'bg-[linear-gradient(0deg,rgba(8,7,13,0.88)_0%,rgba(8,7,13,0.38)_25%,transparent_67%)]'}`} />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_82%_35%,rgba(123,74,202,0.08),transparent_48%)]" />
        </motion.div>
      </AnimatePresence>

      <div className={`relative z-[1] flex flex-col justify-end ${cinematic ? 'min-h-[min(63svh,640px)] px-6 pb-9 pt-20 sm:min-h-[min(63svh,660px)] sm:px-10 sm:pb-11 lg:h-full lg:min-h-[500px] lg:px-[6%] lg:pb-12' : 'min-h-[460px] p-5 sm:min-h-[500px] sm:p-10 lg:h-full lg:min-h-[540px] lg:p-14'}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={identity}
            className={cinematic ? 'max-w-[min(48rem,58vw)] max-lg:max-w-[min(42rem,72vw)] max-sm:max-w-full' : 'max-w-2xl'}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -5 }}
            transition={{ duration: reduceMotion ? 0 : 0.34, ease: 'easeOut' }}
          >
            <h2 className={`line-clamp-2 font-extrabold leading-[1.02] tracking-tight text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.5)] ${cinematic ? 'text-4xl sm:text-5xl lg:text-6xl' : 'text-3xl sm:text-4xl lg:text-5xl'}`}>{title}</h2>
            <p className="mt-4 line-clamp-3 max-w-[38rem] text-sm leading-7 text-neutral-100/95 sm:text-base">{media.synopsis?.trim() || 'Synopsis unavailable.'}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-white/80">
              <span>{media.type ?? (kind === 'anime' ? 'Anime' : kind === 'manga' ? 'Manga' : 'Novel')}</span>
              {media.score != null && <span className="text-amber-200">★ {media.score.toFixed(1)}/10 <span className="text-white/60">· {media.score_source ?? 'Source unavailable'}</span></span>}
              {'year' in media && media.year && <span>{media.year}</span>}
              {'status' in media && media.status && <span>{media.status}</span>}
              {'chapters' in media && media.chapters != null && <span>{media.chapters} chapters</span>}
              {media.genres.slice(0, 3).map((genre) => <span key={`${identity}:${genre.name}`} className="rounded-full border border-white/15 bg-black/20 px-2.5 py-1 text-[10px] text-white/85">{genre.name}</span>)}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => { if (mediaKind) openDetail(media.mal_id, mediaKind, media.provider_id); }} className="min-h-11 rounded-xl bg-violet-500 px-5 text-sm font-bold text-white shadow-lg shadow-violet-950/25 transition-colors hover:bg-violet-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none">View details <span aria-hidden>→</span></button>
              <div className="rounded-xl border border-white/15 bg-black/35 p-1 backdrop-blur-sm">
                <StatusDropdown
                  current={status}
                  onChange={(nextStatus) => upsert(media, nextStatus)}
                  onRemove={() => remove(media.mal_id, mediaKind, media.provider_id, media.type)}
                  disabled={collectionLoading || loadError || !mediaKind}
                  mediaLabel={title}
                  addLabel="Add to Collection"
                  mediaCategory={kind}
                />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <span className="pointer-events-none absolute bottom-0 left-8 h-px w-1/3 bg-gradient-to-r from-transparent via-violet-300/40 to-transparent" aria-hidden="true" />
      {collection.length > 0 && <span className="sr-only">Your library contains {collection.length} saved titles.</span>}
    </section>
  );
}
