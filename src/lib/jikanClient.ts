// Compatibility module for existing imports. Catalog requests use the
// provider-neutral same-origin route; provider credentials are never needed.
import type { JikanListResponse, JikanSingleResponse, JikanAnime, JikanManga, JikanMedia, MediaKind, MediaQueryParams } from '@/types/jikan';

const PROXY = '/api/catalog';

async function request<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    let message = '';
    try {
      const body: unknown = await response.json();
      if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
        message = body.error;
      }
    } catch {
      // Keep the HTTP status useful when the response body is not JSON.
    }
    throw new Error(`Catalog API error: ${response.status}${message ? `: ${message}` : ''}`);
  }
  return response.json() as Promise<T>;
}

export async function fetchMediaList(
  params: MediaQueryParams,
  signal?: AbortSignal,
): Promise<JikanListResponse<JikanMedia>> {
  const qs = new URLSearchParams({
    mode: params.mode,
    page: String(params.page),
    ...(params.genre ? { genre: String(params.genre) } : {}),
    ...(params.search?.trim() ? { search: params.search.trim() } : {}),
  });
  const payload: unknown = await request(`${PROXY}?${qs}`, signal);
  if (!payload || typeof payload !== 'object') throw new Error('Catalog returned an invalid list response.');
  const response = payload as Partial<JikanListResponse<JikanMedia>>;
  if (!Array.isArray(response.data)
    || !response.pagination
    || typeof response.pagination.current_page !== 'number'
    || typeof response.pagination.has_next_page !== 'boolean'
    || !response.data.every((item) => item && typeof item.mal_id === 'number' && typeof item.title === 'string')) {
    throw new Error('Catalog returned an invalid list response.');
  }
  return response as JikanListResponse<JikanMedia>;
}

async function fetchDetail<T extends JikanMedia>(id: number, kind: MediaKind, providerId?: string, signal?: AbortSignal): Promise<T> {
  const qs = new URLSearchParams({ detail: kind, id: String(id) });
  if (providerId) qs.set('providerId', providerId);
  const json = await request<JikanSingleResponse<T>>(`${PROXY}?${qs}`, signal);
  if (!json || !json.data || typeof json.data.mal_id !== 'number' || typeof json.data.title !== 'string') {
    throw new Error('Catalog returned an invalid detail response.');
  }
  return json.data;
}

export function fetchAnimeDetail(id: number, providerId?: string, signal?: AbortSignal): Promise<JikanAnime> {
  return fetchDetail<JikanAnime>(id, 'anime', providerId, signal);
}

export function fetchMangaDetail(id: number, providerId?: string, signal?: AbortSignal): Promise<JikanManga> {
  return fetchDetail<JikanManga>(id, 'manga', providerId, signal);
}

export function fetchMediaDetail(id: number, kind: MediaKind, providerId?: string, signal?: AbortSignal): Promise<JikanAnime | JikanManga> {
  return kind === 'manga' ? fetchMangaDetail(id, providerId, signal) : fetchAnimeDetail(id, providerId, signal);
}

export async function fetchAnimeCharacters(providerId: string, signal?: AbortSignal) {
  const qs = new URLSearchParams({ detail: 'anime-characters', providerId });
  return request<{ data: import('@/types/jikan').JikanCharacterEntry[] }>(`${PROXY}?${qs}`, signal);
}

export async function fetchRandom(kind: 'anime' | 'manga' | 'novel', signal?: AbortSignal): Promise<JikanMedia> {
  const json = await request<JikanSingleResponse<JikanMedia>>(`${PROXY}?random=${kind}`, signal);
  if (!json?.data || typeof json.data.mal_id !== 'number' || typeof json.data.title !== 'string') {
    throw new Error('Catalog returned an invalid random record.');
  }
  return json.data;
}
