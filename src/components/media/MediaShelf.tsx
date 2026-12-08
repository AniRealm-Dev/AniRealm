'use client';

import Link from 'next/link';
import { MediaCard } from './MediaCard';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { mediaIdentity } from '@/types/collection';
import type { JikanMedia } from '@/types/jikan';

interface MediaShelfProps {
  title: string;
  items: JikanMedia[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  seeAllHref?: string;
  /** Provider results are already ordered by popularity; numbers show this shelf's visible order. */
  ranked?: boolean;
}

export function MediaShelf({ title, items, isLoading, isError, onRetry, seeAllHref, ranked = false }: MediaShelfProps) {
  if (!isLoading && !isError && items.length === 0) return null;

  return (
    <section className="mb-10" aria-label={title}>
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{title}</h2>
        <div className="flex items-center gap-4">
          {seeAllHref && <Link href={seeAllHref} className="rounded px-1 py-1 text-xs font-semibold text-violet-200 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 motion-reduce:transition-none">See all <span aria-hidden>→</span></Link>}
        </div>
      </div>
      {isLoading ? (
        <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-9 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="status" aria-label={`Loading ${title}`}>
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className={`shrink-0 snap-start ${ranked ? 'w-[min(58vw,295px)] min-w-[210px] sm:w-[270px] xl:w-[295px]' : 'w-[min(46vw,235px)] min-w-[160px] sm:w-[220px] xl:w-[235px]'}`}>
              <div className={ranked ? 'ml-10 sm:ml-12' : ''}><SkeletonCard /></div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/15 bg-amber-200/[0.04] px-5 py-4 text-sm text-neutral-300" role="alert">
          <span>{title} could not be loaded.</span>
          <button type="button" onClick={onRetry} className="rounded-lg border border-white/15 px-3 py-2 font-semibold text-violet-200 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">Retry</button>
        </div>
      ) : (
        <div
          className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-9 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          tabIndex={0}
          aria-label={`${title} titles. Scroll horizontally to browse.`}
        >
          {items.slice(0, 10).map((item, index) => (
            <div key={mediaIdentity(item)} className={`relative shrink-0 snap-start ${ranked ? 'w-[min(58vw,295px)] min-w-[210px] sm:w-[270px] xl:w-[295px]' : 'w-[min(46vw,235px)] min-w-[160px] sm:w-[220px] xl:w-[235px]'}`}>
              {ranked && <span className="pointer-events-none absolute bottom-10 left-0 z-0 select-none text-[clamp(7rem,11vw,9rem)] font-black leading-[0.78] text-transparent" style={{ WebkitTextStroke: '1.5px rgba(235,232,242,0.58)' }} aria-hidden="true">{index + 1}</span>}
              <div className={`relative z-10 ${ranked ? 'ml-10 w-[calc(100%-2.5rem)] sm:ml-12 sm:w-[calc(100%-3rem)]' : ''}`}>
                <MediaCard item={item} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
