'use client';

import Image from 'next/image';
import { useAppStore }   from '@/store/useAppStore';
import { useCollection } from '@/hooks/useCollection';
import { StatusDropdown } from './StatusDropdown';
import type { JikanMedia } from '@/types/jikan';

interface MediaCardProps {
  item:  JikanMedia;
  index: number;
}

export function MediaCard({ item, index }: MediaCardProps) {
  const { openDetail }               = useAppStore();
  const { isInCollection, getStatus, upsert, remove } = useCollection();

  const id       = item.mal_id;
  const title    = item.title_english || item.title || 'Unknown Title';
  const imgUrl   = item.images?.jpg?.large_image_url ?? '';
  const inList   = isInCollection(id);
  const status   = getStatus(id);

  return (
    <article
      onClick={() => openDetail(id)}
      className="relative bg-card-bg rounded-3xl overflow-hidden border border-white/[0.03] cursor-pointer
                 opacity-0 animate-slide-up group
                 md:hover:-translate-y-2.5 md:hover:border-primary transition-all duration-300"
      style={{ animationDelay: `${index * 0.05}s`, animationFillMode: 'forwards' }}
      aria-label={`View details for ${title}`}
    >
      {/* Poster */}
      <div className="relative aspect-[2/3] overflow-hidden">
        <Image
          src={imgUrl || 'https://placehold.co/220x320/121212/ffffff?text=No+Image'}
          alt={title}
          fill
          sizes="(max-width: 768px) 50vw, 220px"
          className="object-cover transition-all duration-500 md:group-hover:brightness-40 md:group-hover:scale-105"
          loading="lazy"
          unoptimized={!imgUrl} // skip Next optimizer for external CDN images
        />

        {/* Status dropdown — top right corner */}
        <div
          className="absolute top-3 right-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity z-10"
          onClick={(e) => e.stopPropagation()}
        >
          <StatusDropdown
            current={status}
            onChange={(s) => upsert(item, s)}
            onRemove={() => remove(id)}
          />
        </div>

        {/* Saved indicator — small dot */}
        {inList && (
          <div className="absolute top-3 left-3 w-2.5 h-2.5 rounded-full bg-primary shadow-[0_0_8px_rgba(108,92,231,0.8)]" />
        )}
      </div>

      {/* Card overlay */}
      <div className="
        absolute bottom-0 w-full px-4 py-5
        bg-gradient-to-t from-black/95 to-transparent
        opacity-100 md:opacity-0 md:translate-y-2.5
        md:group-hover:opacity-100 md:group-hover:translate-y-0
        transition-all duration-300
      ">
        <h4 className="text-sm font-bold leading-snug line-clamp-2">{title}</h4>
        <p className="text-xs text-primary font-extrabold mt-1">★ {item.score ?? 'N/A'}</p>
      </div>
    </article>
  );
}
