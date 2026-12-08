import 'server-only';

import { randomInt } from 'node:crypto';
import type { JikanGenre, JikanImages, JikanListResponse, JikanManga, JikanPagination } from '@/types/jikan';
import { CatalogProviderError } from '@/lib/catalogProvider';
import { unstable_cache } from 'next/cache';
import { firstSafeMediaImageUrl, safeMediaImageUrl } from '@/lib/mediaUrls';

const ANILIST_API = 'https://graphql.anilist.co';
const PAGE_SIZE = 20;
const MAX_PAGE = 1000;
const TIMEOUT_MS = 8_000;

const QUERY = `
  query NovelCatalog($page: Int!, $perPage: Int!, $sort: [MediaSort], $search: String, $genre: String) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { total currentPage lastPage hasNextPage perPage }
      media(type: MANGA, format: NOVEL, sort: $sort, search: $search, genre: $genre, isAdult: false) {
        id
        idMal
        type
        format
        title { english romaji native }
        description(asHtml: false)
        coverImage { extraLarge large medium }
        bannerImage
        averageScore
        genres
        status
        chapters
        volumes
        startDate { year month day }
        endDate { year month day }
        siteUrl
      }
    }
  }
`;

const DETAIL_QUERY = `
  query NovelDetail($id: Int!) {
    Media(id: $id, type: MANGA, format: NOVEL, isAdult: false) {
      id
      idMal
      type
      format
      title { english romaji native }
      description(asHtml: false)
      coverImage { extraLarge large medium }
      bannerImage
      averageScore
      genres
      status
      chapters
      volumes
      startDate { year month day }
      endDate { year month day }
      siteUrl
    }
  }
`;

export class AniListProviderError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly retryAfter?: string,
    public readonly retryable = false,
  ) {
    super(message);
    this.name = 'AniListProviderError';
  }
}

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

function positiveInteger(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null;
}

function nullableInteger(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) ? value : null;
}

function stringValue(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function imageUrls(value: unknown): JikanImages {
  const cover = asRecord(value) ?? {};
  const medium = firstSafeMediaImageUrl(cover.medium, cover.large, cover.extraLarge);
  const large = firstSafeMediaImageUrl(cover.extraLarge, cover.large, cover.medium);
  const original = firstSafeMediaImageUrl(cover.extraLarge, cover.large, cover.medium);
  return {
    jpg: { image_url: original, small_image_url: medium, large_image_url: large },
    webp: { image_url: original, small_image_url: medium, large_image_url: large },
  };
}

function fuzzyDate(value: unknown): string | null {
  const date = asRecord(value);
  const year = nullableInteger(date?.year);
  if (year === null || year < 1) return null;
  const month = nullableInteger(date?.month);
  const day = nullableInteger(date?.day);
  const yearText = String(year).padStart(4, '0');
  if (month === null || month < 1 || month > 12) return yearText;
  const monthText = String(month).padStart(2, '0');
  if (day === null || day < 1 || day > 31) return `${yearText}-${monthText}`;
  return `${yearText}-${monthText}-${String(day).padStart(2, '0')}`;
}

function mapStatus(value: unknown): string | null {
  switch (value) {
    case 'FINISHED': return 'Finished';
    case 'RELEASING': return 'Publishing';
    case 'NOT_YET_RELEASED': return 'Not yet released';
    case 'CANCELLED': return 'Cancelled';
    case 'HIATUS': return 'On hiatus';
    default: return null;
  }
}

const ANILIST_GENRE_IDS: Record<number, string> = {
  1: 'Action',
  2: 'Adventure',
  4: 'Comedy',
  8: 'Drama',
  10: 'Fantasy',
  22: 'Romance',
  24: 'Sci-Fi',
};

function mapGenres(value: unknown): JikanGenre[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((genre, index) => typeof genre === 'string' && genre.trim()
    ? [{ mal_id: index + 1, type: 'genre', name: genre.trim(), url: '' }]
    : []);
}

function mapNovel(value: unknown): JikanManga {
  const media = asRecord(value);
  const id = positiveInteger(media?.id);
  if (!media || !id || media.type !== 'MANGA' || media.format !== 'NOVEL') {
    throw new CatalogProviderError('Catalog service returned an invalid novel record.', 502);
  }

  const titleData = asRecord(media.title) ?? {};
  const english = stringValue(titleData.english);
  const title = english ?? stringValue(titleData.romaji) ?? stringValue(titleData.native);
  if (!title) throw new CatalogProviderError('Catalog service returned a novel without a title.', 502);

  const idMal = positiveInteger(media.idMal);
  const scoreValue = nullableInteger(media.averageScore);
  const score = scoreValue !== null && scoreValue >= 1 && scoreValue <= 100
    ? Math.round((scoreValue / 10) * 10) / 10
    : null;
  const status = mapStatus(media.status);
  const startDate = fuzzyDate(media.startDate);
  const endDate = fuzzyDate(media.endDate);
  const siteUrl = stringValue(media.siteUrl);
  const safeId = idMal ?? -id;
  const chapters = nullableInteger(media.chapters);
  const volumes = nullableInteger(media.volumes);

  return {
    mal_id: safeId,
    provider_id: `anilist:${id}`,
    media_kind: 'manga',
    score_source: 'AniList',
    url: siteUrl ?? `https://anilist.co/manga/${id}`,
    images: imageUrls(media.coverImage),
    backdrop_url: safeMediaImageUrl(media.bannerImage) || null,
    title,
    title_english: english && english !== title ? english : null,
    type: 'Novel',
    chapters: chapters !== null && chapters >= 0 ? chapters : null,
    volumes: volumes !== null && volumes >= 0 ? volumes : null,
    status,
    score,
    synopsis: stringValue(media.description),
    genres: mapGenres(media.genres),
    themes: [],
    authors: [],
    publishing: media.status === 'RELEASING',
    published: { from: startDate, to: endDate },
  };
}

function retryAfterHeader(response: Response): string | undefined {
  const value = response.headers.get('retry-after');
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isInteger(seconds) && seconds >= 0 && seconds <= 3600) return String(seconds);
  const date = Date.parse(value);
  return Number.isFinite(date) && date > Date.now() && date < Date.now() + 3_600_000
    ? new Date(date).toUTCString()
    : undefined;
}

async function requestJson(query: string, variables: Record<string, unknown>): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(ANILIST_API, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.warn('[AniList provider] request failed', {
      reason: error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError') ? 'timeout' : 'network_error',
    });
    throw new AniListProviderError('Novel catalog timed out or could not be reached.', 502, undefined, true);
  }

  if (!response.ok) {
    const retryAfter = response.status === 429 ? retryAfterHeader(response) : undefined;
    console.warn('[AniList provider] upstream returned an error', { status: response.status });
    throw new AniListProviderError(
      response.status === 429 ? 'Novel catalog is rate limiting requests. Please retry shortly.' : 'Novel catalog returned an error.',
      response.status === 429 ? 429 : 502,
      retryAfter,
      response.status >= 500,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    console.warn('[AniList provider] upstream returned invalid JSON');
    throw new AniListProviderError('Novel catalog returned an invalid response.', 502);
  }
  const body = asRecord(payload);
  if (!body) throw new AniListProviderError('Novel catalog returned an invalid response.', 502);
  if (Array.isArray(body.errors) && body.errors.length > 0) {
    const firstError = asRecord(body.errors[0]);
    const errorStatus = nullableInteger(firstError?.status)
      ?? nullableInteger(asRecord(firstError?.extensions)?.status);
    if (errorStatus === 429) {
      console.warn('[AniList provider] GraphQL rate limit reached');
      throw new AniListProviderError(
        'Novel catalog is rate limiting requests. Please retry shortly.',
        429,
        retryAfterHeader(response),
      );
    }
    console.warn('[AniList provider] GraphQL returned an error', { errorCount: body.errors.length });
    throw new AniListProviderError('Novel catalog returned an error.', 502);
  }
  return body.data;
}

async function requestWithRetry(query: string, variables: Record<string, unknown>): Promise<unknown> {
  try {
    return await requestJson(query, variables);
  } catch (error) {
    if (!(error instanceof AniListProviderError) || !error.retryable) throw error;
    await new Promise((resolve) => setTimeout(resolve, 350));
    return requestJson(query, variables);
  }
}

const cachedPublicGraphQL = unstable_cache(
  async (query: string, variablesJson: string) => {
    const variables = JSON.parse(variablesJson) as Record<string, unknown>;
    return requestWithRetry(query, variables);
  },
  ['anilist-public-catalog-v1'],
  { revalidate: 300 },
);

async function requestCachedPublicJson(query: string, variables: Record<string, unknown>): Promise<unknown> {
  return cachedPublicGraphQL(query, JSON.stringify(variables));
}

export async function fetchNovelCatalog(options: {
  mode: 'top/lightnovel' | 'popular/lightnovel';
  page: number;
  genre?: number | null;
  search?: string;
}): Promise<JikanListResponse<JikanManga>> {
  const genre = options.genre ? ANILIST_GENRE_IDS[options.genre] : undefined;
  if (options.genre && !genre) throw new CatalogProviderError('Unsupported genre filter.', 400);

  const data = asRecord(await requestCachedPublicJson(QUERY, {
    page: options.page,
    perPage: PAGE_SIZE,
    sort: [options.mode === 'popular/lightnovel' ? 'POPULARITY_DESC' : 'SCORE_DESC'],
    ...(options.search?.trim() ? { search: options.search.trim() } : {}),
    ...(genre ? { genre } : {}),
  }));
  const pageData = asRecord(data?.Page);
  const pageInfo = asRecord(pageData?.pageInfo);
  if (!pageData || !pageInfo || !Array.isArray(pageData.media)) {
    throw new AniListProviderError('Novel catalog returned an invalid list.', 502);
  }

  const currentPage = nullableInteger(pageInfo.currentPage);
  const perPage = nullableInteger(pageInfo.perPage);
  const total = nullableInteger(pageInfo.total);
  const lastPage = nullableInteger(pageInfo.lastPage);
  if (currentPage === null || perPage === null || perPage < 1
    || typeof pageInfo.hasNextPage !== 'boolean'
    || (total !== null && total < 0)
    || (lastPage !== null && lastPage < 0)) {
    throw new AniListProviderError('Novel catalog returned invalid pagination data.', 502);
  }

  const media = pageData.media.map(mapNovel);
  const hasNext = pageInfo.hasNextPage && currentPage < MAX_PAGE;
  const pagination: JikanPagination = {
    current_page: currentPage,
    has_next_page: hasNext,
    next_page: hasNext ? currentPage + 1 : null,
    last_visible_page: lastPage,
    items: { count: media.length, total, per_page: perPage },
  };
  return { data: media, pagination };
}

export async function fetchRandomNovel(): Promise<JikanManga> {
  const firstPage = await fetchNovelCatalog({ mode: 'popular/lightnovel', page: 1 });
  const total = firstPage.pagination.items.total;
  const perPage = firstPage.pagination.items.per_page;
  if (!firstPage.data.length || total === null || perPage < 1) {
    throw new AniListProviderError('Random novel discovery is unavailable because the catalog returned incomplete results.', 503);
  }

  const searchableCount = Math.min(total, perPage * MAX_PAGE);
  if (searchableCount < 1) throw new AniListProviderError('No novels are currently available.', 404);
  const selectedIndex = randomInt(searchableCount);
  const selectedPageNumber = Math.floor(selectedIndex / perPage) + 1;
  const selectedPage = selectedPageNumber === 1
    ? firstPage
    : await fetchNovelCatalog({ mode: 'popular/lightnovel', page: selectedPageNumber });
  const selected = selectedPage.data[selectedIndex % perPage];
  if (!selected) throw new AniListProviderError('The novel catalog returned incomplete pagination data.', 502);
  return selected;
}

export async function fetchNovelDetail(providerId: string, expectedId: number): Promise<JikanManga> {
  const match = /^anilist:([1-9]\d{0,14})$/.exec(providerId);
  const id = match ? Number(match[1]) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AniListProviderError('Invalid catalog record identifier.', 400);
  }

  const data = asRecord(await requestCachedPublicJson(DETAIL_QUERY, { id }));
  if (!data || !data.Media) throw new AniListProviderError('Catalog record was not found.', 404);
  const media = mapNovel(data.Media);
  if (media.mal_id !== expectedId) throw new AniListProviderError('Catalog record was not found.', 404);
  return media;
}
