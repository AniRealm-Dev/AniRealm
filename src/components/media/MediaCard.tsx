'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useAppStore }   from '@/store/useAppStore';
import { useCollection } from '@/hooks/useCollection';
import { StatusDropdown } from './StatusDropdown';
import { getMediaKind } from '@/types/collection';
import { firstSafeMediaImageUrl, reportMediaImageFailure } from '@/lib/mediaUrls';
import type { JikanMedia } from '@/types/jikan';

interface MediaCardProps {
  item: JikanMedia;
}

export function MediaCard({ item }: MediaCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const { openDetail }               = useAppStore();
  const { getStatus, upsert, remove, isLoading: collectionLoading, loadError: collectionError } = useCollection();

  const id       = item.mal_id;
  const title    = item.title_english || item.title || 'Unknown Title';
  const mediaKind = getMediaKind(item);
  const imgUrl   = firstSafeMediaImageUrl(
    item.images?.jpg?.large_image_url,
    item.images?.jpg?.image_url,
    item.images?.webp?.large_image_url,
    item.images?.webp?.image_url,
  );
  const status   = getStatus(id, mediaKind, item.provider_id, item.type);
  const normalizedType = item.type?.trim().toLowerCase();
  const mediaLabel = normalizedType === 'novel' || normalizedType === 'light novel'
    ? 'Novel'
    : mediaKind === 'anime' ? 'Anime' : mediaKind === 'manga' ? 'Manga' : 'Media';
  const mediaCategory = mediaLabel === 'Novel' ? 'novel' : mediaKind ?? 'anime';

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    event.currentTarget.style.setProperty('--tilt-x', `${((0.5 - y) * 5).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--tilt-y', `${((x - 0.5) * 6).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--shine-x', `${(x * 100).toFixed(1)}%`);
    event.currentTarget.style.setProperty('--shine-y', `${(y * 100).toFixed(1)}%`);
  }

  function resetPointerEffect(event: React.PointerEvent<HTMLElement>) {
    event.currentTarget.style.setProperty('--tilt-x', '0deg');
    event.currentTarget.style.setProperty('--tilt-y', '0deg');
  }

  const posterStyle = { '--poster-image': imgUrl ? `url("${imgUrl}")` : 'none' } as React.CSSProperties;

  return (
    <article
      style={posterStyle}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointerEffect}
      className="media-card-tilt group relative isolate mb-5 rounded-[1.2rem] border border-white/[0.1] bg-[#131316] shadow-[0_7px_22px_rgba(0,0,0,0.2)] motion-reduce:transform-none"
    >
      <div className="media-card-reflection" aria-hidden="true" />
      <div className="media-card-face relative z-10 overflow-hidden rounded-[inherit]">
        <button
          type="button"
          disabled={!mediaKind}
          onClick={() => { if (mediaKind) openDetail(id, mediaKind, item.provider_id); }}
          className="absolute inset-0 z-10 rounded-[inherit] bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-200 disabled:cursor-default"
          aria-label={`View details for ${title}`}
        />
        {/* Poster */}
        <div className="group/poster relative aspect-[2/3] overflow-hidden bg-[linear-gradient(145deg,#27272b,#0d0d0f)]">
          {imgUrl && !imageFailed ? (
            <Image
              src={imgUrl}
              alt={title}
              fill
              sizes="(max-width: 768px) 50vw, (max-width: 1280px) 22vw, 235px"
              className="object-cover transition-transform duration-300 motion-reduce:transition-none md:group-hover:scale-[1.035]"
              loading="lazy"
              unoptimized
              onError={() => { reportMediaImageFailure(imgUrl); setImageFailed(true); }}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_50%_35%,rgba(148,138,170,0.16),transparent_65%),linear-gradient(145deg,#27272b,#0d0d0f)] text-neutral-200/70" role="img" aria-label={`Poster unavailable for ${title}`}>
              <i className="fas fa-image text-3xl" aria-hidden />
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em]">Poster unavailable</span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/20" aria-hidden />
          <div className="media-card-shine" aria-hidden="true" />

          <div className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-md">
            <span className="mr-1 text-amber-200" aria-hidden>★</span>
            <span title={item.score_source ? `${item.score_source} community average on a 10-point scale` : 'Stored rating on a 10-point scale; original source was not recorded'}>
              {item.score == null ? 'N/A' : `${item.score.toFixed(1)}/10`}
            </span>
          </div>

          {/* Status dropdown — top right corner */}
          <div className="absolute right-3 top-3 z-20 opacity-100" onClick={(e) => e.stopPropagation()}>
            <StatusDropdown
              current={status}
              onChange={(s) => upsert(item, s)}
              onRemove={() => remove(id, mediaKind, item.provider_id, item.type)}
              disabled={collectionLoading || collectionError || !mediaKind}
              mediaLabel={title}
              mediaCategory={mediaCategory}
              addLabel={`Add to ${mediaCategory === 'anime' ? 'Plan to Watch' : 'Plan to Read'}`}
              compact
            />
          </div>
        </div>

        <div className="pointer-events-none min-h-[112px] border-t border-white/[0.08] bg-[linear-gradient(155deg,rgba(255,255,255,0.045),transparent_58%),#141417] px-3.5 py-3.5 sm:px-4">
          <span className="mb-2 inline-flex rounded-full border border-white/15 bg-white/[0.055] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-neutral-200/85">{mediaLabel}</span>
          <h4 className="line-clamp-2 min-h-[2.65rem] text-sm font-bold leading-snug text-white sm:text-[15px]">{title}</h4>
          <p className="mt-2 line-clamp-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-neutral-300/75">
            {'chapters' in item
              ? [item.type, item.status, item.chapters != null ? `${item.chapters} ch` : null, item.volumes != null ? `${item.volumes} vol` : null].filter(Boolean).join(' · ')
              : [item.type, item.year].filter(Boolean).join(' · ')}
          </p>
          {item.genres?.length > 0 && <p className="mt-1.5 line-clamp-1 text-[10px] text-neutral-300/65">{item.genres.slice(0, 2).map((genre) => genre.name).join(' · ')}</p>}
        </div>
      </div>
    </article>
  );
}
