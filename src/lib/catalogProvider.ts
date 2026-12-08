import 'server-only';

import { randomInt } from 'node:crypto';
import type {
  JikanAnime,
  JikanCharacterEntry,
  JikanGenre,
  JikanImages,
  JikanListResponse,
  JikanMedia,
  JikanManga,
  JikanPagination,
  MediaKind,
  SortMode,
} from '@/types/jikan';
import { firstSafeMediaImageUrl } from '@/lib/mediaUrls';

const KITSU_API = 'https://kitsu.io/api/edge/';
const PAGE_SIZE = 20;
const MAX_PAGE = 1000;
const TIMEOUT_MS = 8_000;

export class CatalogProviderError extends Error {
  constructor(message: string, public readonly status: number, public readonly retryAfter?: string) {
    super(message);
    this.name = 'CatalogProviderError';
  }
}

interface KitsuMediaResource {
  id: string;
  type: string;
  attributes?: Record<string, unknown>;
  relationships?: Record<string, { data?: unknown }>;
}

interface KitsuPayload {
  data?: unknown;
  included?: unknown;
  links?: { next?: unknown };
  meta?: { count?: unknown };
}

const GENRE_SLUGS: Record<number, string> = {
  1: 'action',
  2: 'adventure',
  4: 'comedy',
  8: 'drama',
  10: 'fantasy',
  22: 'romance',
  24: 'sci-fi',
};

const GENRE_LABELS: Record<string, string> = {
  action: 'Action',
  adventure: 'Adventure',
  comedy: 'Comedy',
  drama: 'Drama',
  fantasy: 'Fantasy',
  romance: 'Romance',
  'sci-fi': 'Sci-Fi',
  'science-fiction': 'Sci-Fi',
};

function stringValue(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function numberValue(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function parsePositiveId(value: string): number | null {
  if (!/^\d{1,15}$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function resource(value: unknown): KitsuMediaResource | null {
  const item = record(value);
  if (!item || typeof item.id !== 'string' || !item.id || typeof item.type !== 'string') return null;
  return item as unknown as KitsuMediaResource;
}

function getStringMap(value: unknown): Record<string, unknown> {
  return record(value) ?? {};
}

function getGenres(item: KitsuMediaResource, included: unknown): JikanGenre[] {
  const relationships = item.relationships ?? {};
  const relationData = record(relationships.categories)?.data;
  if (!Array.isArray(relationData) || !Array.isArray(included)) return [];

  const includedById = new Map<string, Record<string, unknown>>();
  for (const candidate of included) {
    const candidateRecord = record(candidate);
    if (candidateRecord?.type === 'categories' && typeof candidateRecord.id === 'string') {
      includedById.set(candidateRecord.id, candidateRecord);
    }
  }

  const genres: JikanGenre[] = [];
  for (const relation of relationData) {
    const relationRecord = record(relation);
    const id = relationRecord?.id;
    if (typeof id !== 'string') continue;
    const category = includedById.get(id);
    const attributes = record(category?.attributes);
    const slug = stringValue(attributes?.slug)?.toLowerCase();
    const label = (slug && GENRE_LABELS[slug])
      || stringValue(attributes?.title)
      || stringValue(attributes?.name);
    if (!label || !GENRE_LABELS[label.toLowerCase()]) continue;
    genres.push({ mal_id: genres.length + 1, type: 'genre', name: label, url: '' });
  }
  return genres;
}

function images(attributes: Record<string, unknown>): JikanImages {
  const poster = getStringMap(attributes.posterImage);
  const small = firstSafeMediaImageUrl(poster.small, poster.medium, poster.large, poster.original);
  const large = firstSafeMediaImageUrl(poster.large, poster.original, poster.medium, poster.small);
  const original = firstSafeMediaImageUrl(poster.original, poster.large, poster.medium, poster.small);
  return {
    jpg: { image_url: original, small_image_url: small, large_image_url: large },
    webp: { image_url: original, small_image_url: small, large_image_url: large },
  };
}

function backdropImage(attributes: Record<string, unknown>): string | null {
  const cover = getStringMap(attributes.coverImage);
  return firstSafeMediaImageUrl(cover.original, cover.large, cover.small) || null;
}

function parseScore(value: unknown): number | null {
  const rating = numberValue(value);
  if (rating === null || rating < 0 || rating > 100) return null;
  return Math.round((rating > 10 ? rating / 10 : rating) * 10) / 10;
}

function normalizedId(item: KitsuMediaResource, attributes: Record<string, unknown>): number {
  const malId = numberValue(attributes.malId);
  if (malId !== null && Number.isSafeInteger(malId) && malId > 0) return malId;
  const kitsuId = parsePositiveId(item.id);
  if (!kitsuId) throw new CatalogProviderError('Catalog record has an invalid identifier.', 502);
  // Negative IDs preserve saved MAL IDs while keeping Kitsu-only records unique in the app.
  return -kitsuId;
}

function mediaTitles(attributes: Record<string, unknown>): { title: string; english: string | null } {
  const titles = getStringMap(attributes.titles);
  const title = stringValue(attributes.canonicalTitle)
    ?? stringValue(titles.en_jp)
    ?? stringValue(titles.en)
    ?? stringValue(titles.ja_jp);
  if (!title) throw new CatalogProviderError('Catalog returned a record without a title.', 502);
  const english = stringValue(titles.en);
  return { title, english: english && english !== title ? english : null };
}

function mediaUrl(kind: MediaKind, item: KitsuMediaResource, attributes: Record<string, unknown>): string {
  const slug = stringValue(attributes.slug);
  return `https://kitsu.io/${kind}/${slug ?? item.id}`;
}

export function mapMedia(value: unknown, kind: MediaKind, included: unknown = []): JikanMedia {
  const item = resource(value);
  const attributes = record(item?.attributes);
  if (!item || !attributes) throw new CatalogProviderError('Catalog returned an invalid media record.', 502);
  if (!parsePositiveId(item.id)) throw new CatalogProviderError('Catalog returned an invalid media identifier.', 502);

  const { title, english } = mediaTitles(attributes);
  const genres = getGenres(item, included);
  const id = normalizedId(item, attributes);
  const poster = images(attributes);
  const rating = stringValue(attributes.ageRating);
  const trailerId = stringValue(attributes.youtubeVideoId);
  const synopsis = stringValue(attributes.synopsis);
  const status = stringValue(attributes.status);
  const startDate = stringValue(attributes.startDate);
  const endDate = stringValue(attributes.endDate);
  const yearValue = startDate ? Number(startDate.slice(0, 4)) : NaN;
  const year = Number.isInteger(yearValue) ? yearValue : null;
  const score = parseScore(attributes.averageRating);
  const providerId = item.id;

  if (kind === 'anime') {
    const subtype = stringValue(attributes.subtype);
    const animeType = subtype ? subtype.toLowerCase() : '';
    const type = animeType === 'tv' ? 'TV'
      : animeType === 'movie' ? 'Movie'
        : animeType === 'ova' ? 'OVA'
          : animeType === 'ona' ? 'ONA'
            : animeType === 'special' ? 'Special'
              : animeType === 'music' ? 'Music' : null;
    const anime: JikanAnime = {
      mal_id: id,
      provider_id: providerId,
      media_kind: 'anime',
      score_source: 'Kitsu',
      url: mediaUrl(kind, item, attributes),
      images: poster,
      backdrop_url: backdropImage(attributes),
      trailer: { youtube_id: trailerId, url: trailerId ? `https://www.youtube.com/watch?v=${trailerId}` : null, embed_url: null },
      title,
      title_english: english,
      title_japanese: stringValue(getStringMap(attributes.titles).ja_jp),
      type,
      source: null,
      episodes: numberValue(attributes.episodeCount),
      status,
      airing: status === 'current',
      score,
      scored_by: null,
      rank: null,
      popularity: null,
      synopsis,
      season: null,
      year,
      studios: [],
      genres,
      themes: [],
      duration: null,
      rating,
    };
    return anime;
  }

  const mangaType = stringValue(attributes.mangaType)?.toLowerCase();
  const type = mangaType === 'novel' ? 'Novel'
    : mangaType === 'manhwa' ? 'Manhwa'
      : mangaType === 'manhua' ? 'Manhua'
        : mangaType === 'oneshot' ? 'One-shot'
          : mangaType === 'doujin' ? 'Doujinshi'
            : mangaType ? 'Manga' : null;
  const manga: JikanManga = {
    mal_id: id,
    provider_id: providerId,
    media_kind: 'manga',
    score_source: 'Kitsu',
    url: mediaUrl(kind, item, attributes),
    images: poster,
    backdrop_url: backdropImage(attributes),
    title,
    title_english: english,
    type,
    chapters: numberValue(attributes.chapterCount),
    volumes: numberValue(attributes.volumeCount),
    status,
    score,
    synopsis,
    genres,
    themes: [],
    authors: [],
    publishing: status === 'current',
    published: { from: startDate, to: endDate },
  };
  return manga;
}

function pagination(page: number, count: number | null, itemCount: number, nextPage: number | null): JikanPagination {
  return {
    current_page: page,
    has_next_page: nextPage !== null,
    next_page: nextPage,
    last_visible_page: count === null ? null : Math.ceil(count / PAGE_SIZE),
    items: { count: itemCount, total: count, per_page: PAGE_SIZE },
  };
}

function buildListUrl(options: {
  mode: SortMode;
  page: number;
  genre?: number | null;
  search?: string;
}): URL {
  if (options.mode.includes('lightnovel')) {
    throw new CatalogProviderError('Novel listings require a supported novel catalog.', 400);
  }
  const isManga = options.mode.includes('manga') || options.mode.includes('lightnovel');
  const kind: MediaKind = isManga ? 'manga' : 'anime';
  const url = new URL(kind, KITSU_API);
  url.searchParams.set('page[limit]', String(PAGE_SIZE));
  url.searchParams.set('page[offset]', String((options.page - 1) * PAGE_SIZE));
  url.searchParams.set('include', 'categories');

  const sort = options.mode.startsWith('popular/') ? '-userCount' : '-averageRating';
  url.searchParams.set('sort', sort);
  if (options.mode === 'seasons/now') url.searchParams.set('filter[status]', 'current');
  if (options.search?.trim()) url.searchParams.set('filter[text]', options.search.trim());
  if (options.genre) {
    const category = GENRE_SLUGS[options.genre];
    if (!category) throw new CatalogProviderError('Unsupported genre filter.', 400);
    url.searchParams.set('filter[categories]', category);
  }
  return url;
}

async function requestJson(url: URL): Promise<KitsuPayload> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.api+json',
        'Content-Type': 'application/vnd.api+json',
      },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error('[catalog provider] upstream request failed', {
      endpoint: url.pathname,
      reason: error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError') ? 'timeout' : 'network_error',
    });
    throw new CatalogProviderError('Catalog service timed out or could not be reached.', 502);
  }

  if (!response.ok) {
    const retryAfterValue = response.headers.get('retry-after');
    const retryAfterSeconds = retryAfterValue ? Number(retryAfterValue) : NaN;
    const retryAfterDate = retryAfterValue ? Date.parse(retryAfterValue) : NaN;
    const retryAfter = Number.isInteger(retryAfterSeconds) && retryAfterSeconds >= 0 && retryAfterSeconds <= 3600
      ? String(retryAfterSeconds)
      : Number.isFinite(retryAfterDate) && retryAfterDate > Date.now() && retryAfterDate < Date.now() + 3_600_000
        ? new Date(retryAfterDate).toUTCString()
        : undefined;
    let providerError: Record<string, unknown> | null = null;
    try {
      const body = record(await response.clone().json());
      const errors = body?.errors;
      providerError = record(Array.isArray(errors) ? errors[0] : errors);
    } catch {
      // The status remains sufficient when an upstream error body is not JSON.
    }
    console.warn('[catalog provider] upstream returned an error', {
      endpoint: url.pathname,
      status: response.status,
      providerCode: stringValue(providerError?.code)?.slice(0, 40) ?? null,
      providerTitle: stringValue(providerError?.title)?.slice(0, 120) ?? null,
      retryAfter: response.headers.get('retry-after') ? 'present' : 'absent',
    });
    const status = response.status === 429 ? 429 : response.status >= 500 ? 502 : response.status;
    throw new CatalogProviderError(
      response.status === 429 ? 'Catalog service is rate limiting requests. Please retry shortly.' : 'Catalog service returned an error.',
      status,
      retryAfter,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    console.error('[catalog provider] upstream returned invalid JSON', { endpoint: url.pathname });
    throw new CatalogProviderError('Catalog service returned an invalid response.', 502);
  }
  const parsed = record(payload);
  if (!parsed || !('data' in parsed)) throw new CatalogProviderError('Catalog service returned an invalid response.', 502);
  return parsed as KitsuPayload;
}

async function requestWithRetry(url: URL): Promise<KitsuPayload> {
  try {
    return await requestJson(url);
  } catch (error) {
    if (!(error instanceof CatalogProviderError) || error.status < 500) throw error;
    // One short, bounded retry for transient server failures. A 429 is returned
    // immediately so callers and shared caches respect the provider's throttle.
    await new Promise((resolve) => setTimeout(resolve, 500));
    return requestJson(url);
  }
}

export async function fetchCatalog(options: {
  mode: SortMode;
  page: number;
  genre?: number | null;
  search?: string;
}): Promise<JikanListResponse<JikanMedia>> {
  const kind: MediaKind = options.mode.includes('manga') || options.mode.includes('lightnovel') ? 'manga' : 'anime';
  const payload = await requestWithRetry(buildListUrl(options));
  const links = record(payload.links);
  if (!Array.isArray(payload.data) || (!links && payload.data.length > 0)) {
    throw new CatalogProviderError('Catalog service returned an invalid list.', 502);
  }
  const included = payload.included ?? [];
  const data = payload.data.map((item) => mapMedia(item, kind, included));
  const rawCount = numberValue(record(payload.meta)?.count);
  const count = rawCount !== null && Number.isSafeInteger(rawCount) && rawCount >= 0 ? rawCount : null;
  const next = links?.next;
  if (next !== undefined && next !== null && typeof next !== 'string') {
    throw new CatalogProviderError('Catalog service returned invalid pagination links.', 502);
  }
  let nextPage: number | null = null;
  if (typeof next === 'string' && next) {
    let nextUrl: URL;
    try {
      nextUrl = new URL(next, KITSU_API);
    } catch {
      throw new CatalogProviderError('Catalog service returned invalid pagination links.', 502);
    }
    const expectedKind = kind;
    const offsetValue = nextUrl.searchParams.get('page[offset]');
    const offset = offsetValue && /^\d+$/.test(offsetValue) ? Number(offsetValue) : NaN;
    const currentOffset = (options.page - 1) * PAGE_SIZE;
    if (nextUrl.origin !== new URL(KITSU_API).origin
      || nextUrl.pathname !== new URL(expectedKind, KITSU_API).pathname
      || !Number.isSafeInteger(offset)
      || offset < 0
      || offset <= currentOffset
      || offset % PAGE_SIZE !== 0) {
      throw new CatalogProviderError('Catalog service returned invalid pagination links.', 502);
    }
    const linkedPage = offset / PAGE_SIZE + 1;
    nextPage = linkedPage <= MAX_PAGE ? linkedPage : null;
  }
  return { data, pagination: pagination(options.page, count, data.length, nextPage) };
}

export async function fetchMediaDetail(kind: MediaKind, id: number, providerId?: string | null): Promise<JikanMedia> {
  const url = new URL(kind, KITSU_API);
  url.searchParams.set('include', 'categories');
  if (providerId) {
    const parsedProviderId = parsePositiveId(providerId);
    if (!parsedProviderId) throw new CatalogProviderError('Invalid catalog record identifier.', 400);
    url.pathname += `/${parsedProviderId}`;
  } else if (id < 0) {
    const kitsuId = parsePositiveId(String(Math.abs(id)));
    if (!kitsuId) throw new CatalogProviderError('Invalid catalog record identifier.', 400);
    url.pathname += `/${kitsuId}`;
  } else {
    url.searchParams.set('filter[malId]', String(id));
    url.searchParams.set('page[limit]', '2');
  }
  const payload = await requestWithRetry(url);
  const items = Array.isArray(payload.data) ? payload.data : [payload.data];
  const match = items.find((item) => {
    const candidate = resource(item);
    if (!candidate || candidate.type !== kind) return false;
    if (providerId || id < 0) return candidate.id === (providerId ?? String(Math.abs(id)));
    return numberValue(record(candidate.attributes)?.malId) === id;
  });
  if (!match) throw new CatalogProviderError('Catalog record was not found.', 404);
  return mapMedia(match, kind, payload.included);
}

export async function fetchRandomMedia(kind: MediaKind): Promise<JikanMedia> {
  const mode: SortMode = kind === 'anime' ? 'popular/anime' : 'popular/manga';
  const firstPage = await fetchCatalog({ mode, page: 1 });
  const total = firstPage.pagination.items.total;
  if (total === 0 && firstPage.data.length > 0) {
    throw new CatalogProviderError('The catalog returned inconsistent result counts.', 502);
  }
  if (!firstPage.data.length && total !== null && total > 0) {
    throw new CatalogProviderError('The catalog returned incomplete pagination data.', 502);
  }
  if (!firstPage.data.length) {
    throw new CatalogProviderError('No catalog titles are currently available.', 404);
  }
  if (total === null) {
    throw new CatalogProviderError('Random discovery is unavailable because the catalog did not provide a total count.', 503);
  }
  if (total < firstPage.data.length) {
    throw new CatalogProviderError('The catalog returned inconsistent result counts.', 502);
  }

  // The route caps page input to keep provider requests bounded.
  const searchableCount = Math.min(total, PAGE_SIZE * MAX_PAGE);
  const selectedIndex = randomInt(searchableCount);
  const selectedPageNumber = Math.floor(selectedIndex / PAGE_SIZE) + 1;
  const selectedPage = selectedPageNumber === 1
    ? firstPage
    : await fetchCatalog({ mode, page: selectedPageNumber });
  const item = selectedPage.data[selectedIndex % PAGE_SIZE];
  if (!item) throw new CatalogProviderError('The catalog returned incomplete pagination data.', 502);
  return item;
}

export async function fetchAnimeCharacters(providerId: string): Promise<{ data: JikanCharacterEntry[] }> {
  const id = parsePositiveId(providerId);
  if (!id) throw new CatalogProviderError('Invalid catalog record identifier.', 400);
  const url = new URL('anime-characters', KITSU_API);
  url.searchParams.set('filter[animeId]', String(id));
  url.searchParams.set('include', 'character');
  url.searchParams.set('page[limit]', '20');
  const payload = await requestWithRetry(url);
  if (!Array.isArray(payload.data)) throw new CatalogProviderError('Catalog service returned invalid character data.', 502);
  const included = Array.isArray(payload.included) ? payload.included : [];
  const characters = new Map<string, Record<string, unknown>>();
  for (const candidate of included) {
    const item = record(candidate);
    if (item?.type === 'characters' && typeof item.id === 'string') characters.set(item.id, item);
  }
  const data: JikanCharacterEntry[] = [];
  for (const candidate of payload.data) {
    const item = record(candidate);
    const relation = record(item?.relationships)?.character;
    const relationData = record(relation)?.data;
    const characterRef = record(relationData);
    const character = typeof characterRef?.id === 'string' ? characters.get(characterRef.id) : undefined;
    const attributes = record(character?.attributes);
    const name = stringValue(attributes?.name);
    if (!name || !character) continue;
    const characterId = numberValue(attributes?.malId) ?? parsePositiveId(String(character.id)) ?? data.length + 1;
    const image = getStringMap(attributes?.image);
    const imageUrl = stringValue(image.original) ?? stringValue(image.large) ?? '';
    const entry: JikanCharacterEntry = {
      character: {
        mal_id: characterId,
        name,
        url: `https://kitsu.io/characters/${stringValue(attributes?.slug) ?? character.id}`,
        images: {
          jpg: { image_url: imageUrl, small_image_url: stringValue(image.small) ?? imageUrl, large_image_url: imageUrl },
        },
      },
      role: stringValue(record(item?.attributes)?.role) ?? 'Character',
    };
    data.push(entry);
  }
  return { data };
}
