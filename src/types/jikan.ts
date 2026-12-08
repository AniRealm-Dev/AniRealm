// ─── Images ──────────────────────────────────────────────────────────────────
export interface JikanImage {
  image_url: string;
  small_image_url: string;
  large_image_url: string;
}

export interface JikanImages {
  jpg: JikanImage;
  webp?: JikanImage;
}

// ─── Trailer ─────────────────────────────────────────────────────────────────
export interface JikanTrailer {
  youtube_id: string | null;
  url: string | null;
  embed_url: string | null;
}

// ─── Studio / Producer / Author ──────────────────────────────────────────────
export interface JikanStudio {
  mal_id: number;
  type: string;
  name: string;
  url: string;
}

// ─── Genre ───────────────────────────────────────────────────────────────────
export interface JikanGenre {
  mal_id: number;
  type: string;
  name: string;
  url: string;
}

// ─── Character ───────────────────────────────────────────────────────────────
export interface JikanCharacterEntry {
  character: {
    mal_id: number;
    images: JikanImages;
    name: string;
    url: string;
  };
  role: string;
}

// ─── Core Anime / Manga Entity ────────────────────────────────────────────────
export type MediaType =
  | 'TV' | 'Movie' | 'OVA' | 'ONA' | 'Special' | 'Music'
  | 'Manga' | 'Novel' | 'Light Novel' | 'One-shot' | 'Doujinshi' | 'Manhwa' | 'Manhua';

export type MediaKind = 'anime' | 'manga';

export interface JikanAnime {
  mal_id: number;
  /** Provider-qualified stable ID; optional for legacy saved entries. */
  provider_id?: string;
  /** Explicit media kind; absent only on legacy locally saved records. */
  media_kind?: MediaKind;
  score_source?: 'Kitsu' | 'AniList';
  url: string;
  images: JikanImages;
  /** Optional wide artwork from the catalog provider, used for featured banners. */
  backdrop_url?: string | null;
  trailer: JikanTrailer;
  title: string;
  title_english: string | null;
  title_japanese: string | null;
  type: MediaType | null;
  source: string | null;
  episodes: number | null;
  status: string | null;
  airing: boolean;
  score: number | null;
  scored_by: number | null;
  rank: number | null;
  popularity: number | null;
  synopsis: string | null;
  season: string | null;
  year: number | null;
  studios: JikanStudio[];
  genres: JikanGenre[];
  themes: JikanGenre[];
  duration: string | null;
  rating: string | null;
}

export interface JikanManga {
  mal_id: number;
  /** Provider-qualified stable ID; optional for legacy saved entries. */
  provider_id?: string;
  /** Explicit media kind; absent only on legacy locally saved records. */
  media_kind?: MediaKind;
  score_source?: 'Kitsu' | 'AniList';
  url: string;
  images: JikanImages;
  /** Optional wide artwork from the catalog provider, used for featured banners. */
  backdrop_url?: string | null;
  title: string;
  title_english: string | null;
  type: MediaType | null;
  chapters: number | null;
  volumes: number | null;
  status: string | null;
  score: number | null;
  synopsis: string | null;
  genres: JikanGenre[];
  themes: JikanGenre[];
  authors: JikanStudio[];
  publishing: boolean;
  published: { from: string | null; to: string | null };
}

export type JikanMedia = JikanAnime | JikanManga;

// ─── API Response Wrappers ────────────────────────────────────────────────────
export interface JikanPagination {
  last_visible_page: number | null;
  has_next_page: boolean;
  current_page: number;
  next_page: number | null;
  items: { count: number; total: number | null; per_page: number };
}

export interface JikanListResponse<T> {
  data: T[];
  pagination: JikanPagination;
}

export interface JikanSingleResponse<T> {
  data: T;
}

// ─── Query Params ─────────────────────────────────────────────────────────────
export type SortMode =
  | 'top/anime'
  | 'popular/anime'
  | 'top/manga'
  | 'popular/manga'
  | 'top/lightnovel'
  | 'popular/lightnovel'
  | 'seasons/now';

export interface MediaQueryParams {
  mode: SortMode;
  page: number;
  genre?: number | null;
  search?: string;
}
