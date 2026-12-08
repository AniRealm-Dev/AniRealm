import { NextRequest, NextResponse } from 'next/server';
import {
  CatalogProviderError,
  fetchAnimeCharacters,
  fetchCatalog,
  fetchMediaDetail,
  fetchRandomMedia,
} from '@/lib/catalogProvider';
import { AniListProviderError, fetchNovelCatalog, fetchNovelDetail, fetchRandomNovel } from '@/lib/anilistProvider';
import type { MediaKind, SortMode } from '@/types/jikan';

const PUBLIC_CACHE = 'public, s-maxage=300, stale-while-revalidate=600';
const NO_CACHE = 'private, no-store';
const MODES = new Set<SortMode>([
  'top/anime', 'popular/anime', 'top/manga', 'popular/manga',
  'top/lightnovel', 'popular/lightnovel', 'seasons/now',
]);

function errorResponse(message: string, status: number, retryAfter?: string) {
  return NextResponse.json({ error: message }, {
    status,
    headers: {
      'Cache-Control': NO_CACHE,
      ...(status === 429 && retryAfter ? { 'Retry-After': retryAfter } : {}),
    },
  });
}

function positiveInteger(value: string | null, maximum: number): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= maximum ? parsed : null;
}

function mediaId(value: string | null): number | null {
  if (!value || !/^-?\d{1,15}$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed !== 0 ? parsed : null;
}

function onlyUniqueAllowed(params: URLSearchParams, allowed: string[]): boolean {
  const seen = new Set<string>();
  for (const key of params.keys()) {
    if (!allowed.includes(key) || seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

function safeStatus(error: unknown): { message: string; status: number; retryAfter?: string } {
  if (error instanceof CatalogProviderError || error instanceof AniListProviderError) {
    return { message: error.message, status: error.status, retryAfter: error.retryAfter };
  }
  console.error('[catalog route] unexpected provider error', {
    name: error instanceof Error ? error.name : 'unknown',
  });
  return { message: 'Catalog service is temporarily unavailable. Please retry shortly.', status: 502 };
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const isDetail = params.has('detail');
  const isRandom = params.has('random');

  try {
    if (isDetail && isRandom) return errorResponse('Invalid catalog query parameters.', 400);

    if (isDetail) {
      if (!onlyUniqueAllowed(params, ['detail', 'id', 'providerId']) || params.size < 2 || params.size > 3) {
        return errorResponse('Invalid catalog query parameters.', 400);
      }
      const detail = params.get('detail');
      if (detail === 'anime-characters') {
        const providerId = params.get('providerId');
        if (params.size !== 2 || !providerId || !positiveInteger(providerId, Number.MAX_SAFE_INTEGER)) {
          return errorResponse('Invalid catalog query parameters.', 400);
        }
        const data = await fetchAnimeCharacters(providerId);
        return NextResponse.json(data, { headers: { 'Cache-Control': PUBLIC_CACHE } });
      }
      const id = mediaId(params.get('id'));
      const providerId = params.get('providerId');
      if (!id || !detail || (detail !== 'anime' && detail !== 'manga')
        || (providerId !== null
          && !positiveInteger(providerId, Number.MAX_SAFE_INTEGER)
          && !/^anilist:[1-9]\d{0,14}$/.test(providerId))) {
        return errorResponse('Invalid catalog query parameters.', 400);
      }
      const kind: MediaKind = detail;
      if (providerId?.startsWith('anilist:')) {
        if (kind !== 'manga') return errorResponse('Invalid catalog query parameters.', 400);
        const data = await fetchNovelDetail(providerId, id);
        return NextResponse.json({ data }, { headers: { 'Cache-Control': PUBLIC_CACHE } });
      }
      const data = await fetchMediaDetail(kind, id, providerId);
      return NextResponse.json({ data }, { headers: { 'Cache-Control': PUBLIC_CACHE } });
    }

    if (isRandom) {
      const randomKind = params.get('random');
      if (!onlyUniqueAllowed(params, ['random']) || params.size !== 1
        || (randomKind !== 'anime' && randomKind !== 'manga' && randomKind !== 'novel')) {
        return errorResponse('Invalid catalog query parameters.', 400);
      }
      const data = randomKind === 'novel'
        ? await fetchRandomNovel()
        : await fetchRandomMedia(randomKind as MediaKind);
      return NextResponse.json({ data }, { headers: { 'Cache-Control': PUBLIC_CACHE } });
    }

    if (!onlyUniqueAllowed(params, ['mode', 'page', 'genre', 'search'])) {
      return errorResponse('Invalid catalog query parameters.', 400);
    }
    const modeValue = params.get('mode') ?? 'top/anime';
    if (!MODES.has(modeValue as SortMode)) return errorResponse('Invalid catalog query parameters.', 400);
    const page = positiveInteger(params.get('page') ?? '1', 1000);
    if (!page) return errorResponse('Invalid catalog query parameters.', 400);
    const genreValue = params.get('genre');
    const genre = genreValue === null ? null : positiveInteger(genreValue, 1000);
    if (genreValue !== null && (!genre || ![1, 2, 4, 8, 10, 22, 24].includes(genre))) {
      return errorResponse('Invalid catalog query parameters.', 400);
    }
    const searchValue = params.get('search') ?? '';
    const search = searchValue.trim();
    if (search.length > 100 || /[\u0000-\u001f\u007f]/.test(search)) {
      return errorResponse('Invalid catalog query parameters.', 400);
    }

    const mode = modeValue as SortMode;
    const data = mode.includes('lightnovel')
      ? await fetchNovelCatalog({ mode: mode as 'top/lightnovel' | 'popular/lightnovel', page, genre, search })
      : await fetchCatalog({ mode, page, genre, search });
    return NextResponse.json(data, { headers: { 'Cache-Control': PUBLIC_CACHE } });
  } catch (error) {
    const failure = safeStatus(error);
    return errorResponse(failure.message, failure.status, failure.retryAfter);
  }
}
