// All Jikan fetches go through the /api/jikan proxy to:
// 1. Cache at the CDN / Next.js Data Cache layer
// 2. Add rate-limit retry logic server-side
// 3. Keep the raw Jikan base URL off the client bundle
import type { JikanListResponse, JikanSingleResponse, JikanAnime, JikanMedia, MediaQueryParams } from '@/types/jikan';

const PROXY = '/api/jikan';

export async function fetchMediaList(
  params: MediaQueryParams,
): Promise<JikanListResponse<JikanMedia>> {
  const qs = new URLSearchParams({
    mode:  params.mode,
    page:  String(params.page),
    ...(params.genre  ? { genre:  String(params.genre)  } : {}),
    ...(params.search ? { search: params.search          } : {}),
  });
  const res = await fetch(`${PROXY}?${qs}`);
  if (!res.ok) throw new Error(`Jikan proxy error: ${res.status}`);
  return res.json();
}

export async function fetchAnimeDetail(id: number): Promise<JikanAnime> {
  const res = await fetch(`${PROXY}?detail=anime&id=${id}`);
  if (!res.ok) throw new Error(`Jikan detail error: ${res.status}`);
  const json: JikanSingleResponse<JikanAnime> = await res.json();
  return json.data;
}

export async function fetchAnimeCharacters(id: number) {
  const res = await fetch(`${PROXY}?detail=anime-characters&id=${id}`);
  if (!res.ok) throw new Error(`Jikan characters error: ${res.status}`);
  return res.json();
}

export async function fetchRandom(kind: 'anime' | 'manga'): Promise<JikanMedia> {
  const res = await fetch(`${PROXY}?random=${kind}`);
  if (!res.ok) throw new Error(`Jikan random error: ${res.status}`);
  const json: JikanSingleResponse<JikanMedia> = await res.json();
  return json.data;
}
