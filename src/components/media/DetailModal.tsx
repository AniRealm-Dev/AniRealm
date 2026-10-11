'use client';

import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useAppStore }    from '@/store/useAppStore';
import { useCollection }  from '@/hooks/useCollection';
import { StatusDropdown } from './StatusDropdown';
import { Modal }          from '@/components/ui/Modal';
import { fetchAnimeDetail, fetchAnimeCharacters } from '@/lib/jikanClient';
import type { JikanCharacterEntry } from '@/types/jikan';

export function DetailModal() {
  const { detailItem, closeDetail } = useAppStore();
  const { getStatus, upsert, remove } = useCollection();

  // Fetch rich detail data
  const { data: anime, isLoading } = useQuery({
    queryKey: ['anime-detail', detailItem],
    queryFn:  () => fetchAnimeDetail(detailItem!),
    enabled:  detailItem !== null,
    staleTime: 10 * 60 * 1000,
  });

  const { data: characters } = useQuery({
    queryKey: ['anime-characters', detailItem],
    queryFn:  () => fetchAnimeCharacters(detailItem!),
    enabled:  detailItem !== null && !!anime,
    staleTime: 30 * 60 * 1000,
  });

  const status = anime ? getStatus(anime.mal_id) : null;

  // Determine redirect for Watch/Read button
  function getStreamUrl() {
    const t = (anime?.type ?? '').toLowerCase();
    if (t.includes('novel'))             return 'https://ranobes.top/';
    if (t.includes('manga') || t.includes('manhwa')) return 'https://mangafire.to/home';
    return 'https://anikototv.to/home';
  }

  function getBtnText() {
    const t = (anime?.type ?? '').toLowerCase();
    if (t.includes('novel'))  return 'READ NOVEL';
    if (t.includes('manga'))  return 'READ MANGA';
    return 'WATCH NOW';
  }

  const topChars: JikanCharacterEntry[] = (characters?.data ?? []).slice(0, 8);

  return (
    <Modal open={detailItem !== null} onClose={closeDetail} maxWidth="max-w-4xl">
      {isLoading || !anime ? (
        <div className="flex items-center justify-center h-72 text-neutral-500">
          Loading…
        </div>
      ) : (
        <div className="flex flex-col md:flex-row gap-0 overflow-hidden">
          {/* ── Left: poster ───────────────────────────────────────── */}
          <div className="relative md:w-64 shrink-0">
            <Image
              src={anime.images?.jpg?.large_image_url ?? ''}
              alt={anime.title_english || anime.title}
              width={256}
              height={384}
              className="w-full md:h-full object-cover"
              unoptimized
            />
          </div>

          {/* ── Right: info ────────────────────────────────────────── */}
          <div className="p-7 flex flex-col gap-4 overflow-y-auto max-h-[80vh] md:max-h-none flex-1">
            {/* Title & meta */}
            <div>
              <h2 className="text-2xl font-extrabold leading-tight">
                {anime.title_english || anime.title}
              </h2>
              <p className="text-primary font-bold mt-1">
                ★ {anime.score ?? 'N/A'} · {anime.type} · {anime.year ?? '?'}
              </p>
            </div>

            {/* Studios / Authors */}
            {anime.studios?.length > 0 && (
              <p className="text-xs text-neutral-400">
                <span className="text-neutral-500 font-semibold mr-1">Studio:</span>
                {anime.studios.map((s) => s.name).join(', ')}
              </p>
            )}

            {/* Episode / Chapter count */}
            {('episodes' in anime) && (
              <p className="text-xs text-neutral-400">
                <span className="text-neutral-500 font-semibold mr-1">Episodes:</span>
                {anime.episodes ?? '?'}
                {anime.status && ` · ${anime.status}`}
                {anime.duration && ` · ${anime.duration}`}
              </p>
            )}

            {/* Genres */}
            {anime.genres?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {anime.genres.map((g) => (
                  <span key={g.mal_id} className="text-[10px] px-2.5 py-1 bg-primary/10 text-primary rounded-full font-semibold border border-primary/20">
                    {g.name}
                  </span>
                ))}
              </div>
            )}

            {/* Synopsis */}
            <p className="text-sm text-neutral-400 leading-relaxed overflow-y-auto max-h-36 pr-1">
              {anime.synopsis ?? 'No description available.'}
            </p>

            {/* YouTube Trailer */}
            {anime.trailer?.youtube_id && (
              <div className="rounded-xl overflow-hidden aspect-video">
                <iframe
                  src={`https://www.youtube.com/embed/${anime.trailer.youtube_id}`}
                  title="Trailer"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              </div>
            )}

            {/* Top characters */}
            {topChars.length > 0 && (
              <div>
                <p className="text-xs text-neutral-500 font-semibold uppercase tracking-widest mb-2">Characters</p>
                <div className="flex gap-2 flex-wrap">
                  {topChars.map(({ character, role }) => (
                    <div key={character.mal_id} className="flex items-center gap-2 bg-white/[0.03] rounded-lg px-2.5 py-1.5 text-xs">
                      <Image
                        src={character.images?.jpg?.image_url ?? ''}
                        alt={character.name}
                        width={24}
                        height={24}
                        className="w-6 h-6 rounded-full object-cover"
                        unoptimized
                      />
                      <span className="font-semibold text-white">{character.name}</span>
                      <span className="text-neutral-500">{role}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Brave browser notice */}
            <div className="flex items-start gap-3 bg-white/[0.03] border-l-4 border-[#ff4500] rounded-lg px-4 py-3 text-xs text-neutral-400 leading-relaxed">
              <i className="fab fa-brave text-[#ff4500] text-lg mt-0.5" aria-hidden />
              <span>
                Annoyed by pop-ups? Try{' '}
                <a href="https://brave.com" target="_blank" rel="noopener noreferrer" className="text-white underline font-semibold hover:text-primary transition">
                  Brave Browser
                </a>{' '}
                for an ad-free experience.
              </span>
            </div>

            {/* Action row */}
            <div className="flex items-center gap-3 flex-wrap mt-auto pt-2">
              <a
                href={getStreamUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[140px] text-center bg-primary text-white px-6 py-3 rounded-xl font-extrabold text-sm
                           hover:shadow-[0_0_20px_rgba(108,92,231,0.6)] hover:scale-[1.02] transition-all"
              >
                {getBtnText()}
              </a>
              <div onClick={(e) => e.stopPropagation()}>
                <StatusDropdown
                  current={status}
                  onChange={(s) => upsert(anime, s)}
                  onRemove={() => remove(anime.mal_id)}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
