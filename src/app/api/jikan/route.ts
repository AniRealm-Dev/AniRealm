import { NextRequest, NextResponse } from 'next/server';

const JIKAN = 'https://api.jikan.moe/v4';
const delay  = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Proxy + rate-limit guard for the Jikan v4 API.
 *
 * Supported query params:
 *   mode, page, genre, search  → list queries
 *   detail=anime|manga, id     → single item detail
 *   detail=anime-characters, id → character list
 *   random=anime|manga         → random item
 */
export async function GET(req: NextRequest) {
  const sp      = req.nextUrl.searchParams;
  const detail  = sp.get('detail');
  const random  = sp.get('random');
  const id      = sp.get('id');

  let upstream: string;

  if (detail === 'anime')            upstream = `${JIKAN}/anime/${id}/full`;
  else if (detail === 'anime-characters') upstream = `${JIKAN}/anime/${id}/characters`;
  else if (detail === 'manga')       upstream = `${JIKAN}/manga/${id}/full`;
  else if (random)                   upstream = `${JIKAN}/random/${random}`;
  else {
    // ── List mode ──────────────────────────────────────────────────────────
    const mode   = sp.get('mode')   ?? 'top/anime';
    const page   = sp.get('page')   ?? '1';
    const genre  = sp.get('genre');
    const search = sp.get('search');

    const isAnime = !mode.includes('manga');
    const base    = isAnime ? 'anime' : 'manga';

    if (search) {
      upstream = `${JIKAN}/${base}?q=${encodeURIComponent(search)}&page=${page}`;
    } else if (genre) {
      upstream = `${JIKAN}/${base}?genres=${genre}&order_by=score&sort=desc&page=${page}`;
    } else {
      const cleanMode = mode.includes('?')
        ? `${mode}&page=${page}`
        : `${mode}?page=${page}`;
      upstream = `${JIKAN}/${cleanMode}`;
    }
  }

  // ── Fetch with retry on 429 ──────────────────────────────────────────────
  let lastError: Response | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await delay(1000 * 2 ** attempt);  // 2s, 4s
    const res = await fetch(upstream, { next: { revalidate: 300 } });
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data, {
        headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
      });
    }
    if (res.status !== 429) {
      return NextResponse.json({ error: 'Upstream error' }, { status: res.status });
    }
    lastError = res;
  }

  return NextResponse.json({ error: 'Rate limited by Jikan API. Try again shortly.' }, { status: 429 });
}
