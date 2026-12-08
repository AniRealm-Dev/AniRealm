import type { JikanListResponse, JikanMedia, MediaKind } from './jikan';

// Standard watch/read tracking statuses
export type CollectionStatus = 'plan_to_watch' | 'watching' | 'completed' | 'on_hold' | 'dropped';
export type CollectionMediaType = 'all' | 'anime' | 'manga' | 'novel';

export interface CollectionEntry {
  mal_id: number;
  /** Provider-qualified ID used for new records; absent on legacy entries. */
  provider_id?: string;
  /** Absent only on legacy records where the saved type does not identify media kind. */
  media_kind?: MediaKind;
  score_source?: 'Kitsu' | 'AniList';
  title: string;
  title_english: string | null;
  img: string;                    // Stored so offline list renders without re-fetching
  type: string | null;
  score: number | null;
  status: CollectionStatus;
  addedAt: number;                // Unix ms timestamp
}

// Firestore top-level document shape: users/{uid}
export interface UserDocument {
  username: string;
  email: string;
  collection: CollectionEntry[];
  createdAt: number;
}

// Private Firestore lookup: usernames/{username} → { uid }
export interface UsernameDoc {
  uid: string;
}

const MANGA_TYPES = new Set(['manga', 'novel', 'light novel', 'manhwa', 'manhua', 'one-shot', 'oneshot', 'doujinshi', 'doujin']);
const ANIME_TYPES = new Set(['tv', 'movie', 'ova', 'ona', 'special', 'music']);

export function inferMediaKind(type: string | null | undefined): MediaKind | null {
  const normalized = type?.trim().toLowerCase();
  if (!normalized) return null;
  if (MANGA_TYPES.has(normalized)) return 'manga';
  if (ANIME_TYPES.has(normalized)) return 'anime';
  return null;
}

export function getMediaKind(media: JikanMedia): MediaKind | null {
  if (media.media_kind === 'anime' || media.media_kind === 'manga') return media.media_kind;
  if ('chapters' in media) return 'manga';
  return inferMediaKind(media.type);
}

export function getCollectionEntryKind(entry: CollectionEntry): MediaKind | null {
  if (entry.media_kind === 'anime' || entry.media_kind === 'manga') return entry.media_kind;
  return inferMediaKind(entry.type);
}

export function getCollectionMediaType(entry: CollectionEntry): Exclude<CollectionMediaType, 'all'> | 'unknown' {
  const normalizedType = entry.type?.trim().toLowerCase();
  if (normalizedType === 'novel' || normalizedType === 'light novel') return 'novel';
  return getCollectionEntryKind(entry) ?? 'unknown';
}

export function collectionEntryIdentity(entry: CollectionEntry): string {
  return collectionIdentity(entry.mal_id, getCollectionEntryKind(entry), entry.provider_id, entry.type);
}

export function deduplicateCollectionEntries(entries: CollectionEntry[]): CollectionEntry[] {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    const identity = collectionEntryIdentity(entry);
    if (seen.has(identity)) return false;
    seen.add(identity);
    return true;
  });
}

export function filterCollectionEntries(
  entries: CollectionEntry[],
  options: { mediaType?: CollectionMediaType; status?: CollectionStatus | 'all'; query?: string } = {},
): CollectionEntry[] {
  const mediaType = options.mediaType ?? 'all';
  const status = options.status ?? 'all';
  const query = options.query?.trim().toLocaleLowerCase() ?? '';
  return deduplicateCollectionEntries(entries).filter((entry) => {
    if (mediaType !== 'all' && getCollectionMediaType(entry) !== mediaType) return false;
    if (status !== 'all' && entry.status !== status) return false;
    if (query && !`${entry.title_english ?? ''} ${entry.title}`.toLocaleLowerCase().includes(query)) return false;
    return true;
  });
}

export function mediaIdentity(media: JikanMedia): string {
  return collectionIdentity(media.mal_id, getMediaKind(media), media.provider_id, media.type);
}

function identityKind(kind: MediaKind | null, type?: string | null): MediaKind | 'novel' | null {
  const normalizedType = type?.trim().toLowerCase();
  if (kind === 'manga' && (normalizedType === 'novel' || normalizedType === 'light novel')) return 'novel';
  return kind;
}

export function collectionIdentity(malId: number, kind: MediaKind | null, providerId?: string, type?: string | null): string {
  // Prefer the source ID whenever it exists. MAL IDs can be shared by distinct
  // provider records, while Kitsu-only records have negative local IDs.
  const identity = providerId ? `provider:${providerId}` : `legacy:${malId}`;
  return `${identityKind(kind, type) ?? 'legacy'}:${identity}`;
}

/** Match a legacy MAL-only save to the current provider-backed record. */
export function collectionEntryMatches(
  entry: CollectionEntry,
  malId: number,
  kind: MediaKind | null,
  providerId?: string,
  type?: string | null,
): boolean {
  if (identityKind(getCollectionEntryKind(entry), entry.type) !== identityKind(kind, type)) return false;
  if (providerId && entry.provider_id) return entry.provider_id === providerId;
  return entry.mal_id === malId;
}

export function findMatchingCollectionEntry(
  entries: CollectionEntry[],
  malId: number,
  kind: MediaKind | null,
  providerId?: string,
  type?: string | null,
): CollectionEntry | undefined {
  return entries.find((entry) => collectionEntryMatches(entry, malId, kind, providerId, type));
}

/** Update a title in place by its stable media identity, preserving its saved date. */
export function upsertCollectionEntry(entries: CollectionEntry[], candidate: CollectionEntry): CollectionEntry[] {
  const kind = getCollectionEntryKind(candidate);
  const existing = findMatchingCollectionEntry(entries, candidate.mal_id, kind, candidate.provider_id, candidate.type);
  const nextEntry = existing ? { ...candidate, addedAt: existing.addedAt } : candidate;
  return [
    ...entries.filter((entry) => !collectionEntryMatches(entry, candidate.mal_id, kind, candidate.provider_id, candidate.type)),
    nextEntry,
  ];
}

export function removeCollectionEntry(
  entries: CollectionEntry[],
  malId: number,
  kind: MediaKind | null,
  providerId?: string,
  type?: string | null,
): { entries: CollectionEntry[]; removed: CollectionEntry | null } {
  const requestedIdentity = collectionIdentity(malId, kind, providerId, type);
  const target = (providerId
    ? entries.find((entry) => entry.provider_id === providerId && collectionEntryIdentity(entry) === requestedIdentity)
    : undefined)
    ?? findMatchingCollectionEntry(entries, malId, kind, providerId, type);
  if (!target) return { entries, removed: null };

  const targetIdentity = collectionEntryIdentity(target);
  return {
    entries: entries.filter((entry) => collectionEntryIdentity(entry) !== targetIdentity),
    removed: target,
  };
}

/**
 * Collapse repeated provider resources across a paginated result set without
 * conflating IDs from another provider or media kind. Pagination metadata stays
 * untouched because it describes the upstream pages, not the visible rows.
 */
export function deduplicateMediaPages<T extends JikanMedia>(pages: JikanListResponse<T>[]): JikanListResponse<T>[] {
  const seen = new Set<string>();
  return pages.map((page) => ({
    ...page,
    data: page.data.filter((media) => {
      const identity = mediaIdentity(media);
      if (seen.has(identity)) return false;
      seen.add(identity);
      return true;
    }),
  }));
}

// Helper: convert a catalog media item into the persisted collection shape.
export function toCollectionEntry(
  media: JikanMedia,
  status: CollectionStatus = 'plan_to_watch',
): CollectionEntry {
  return {
    mal_id: media.mal_id,
    ...(media.provider_id ? { provider_id: media.provider_id } : {}),
    ...(getMediaKind(media) ? { media_kind: getMediaKind(media)! } : {}),
    ...(media.score_source ? { score_source: media.score_source } : {}),
    title: media.title,
    title_english: media.title_english ?? null,
    img: media.images?.jpg?.large_image_url ?? '',
    type: media.type ?? null,
    score: media.score ?? null,
    status,
    addedAt: Date.now(),
  };
}
