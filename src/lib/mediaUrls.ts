const MEDIA_IMAGE_HOSTS = new Set([
  'cdn.myanimelist.net',
  'media.kitsu.io',
  'media.kitsu.app',
  's4.anilist.co',
  'placehold.co',
]);

const CATALOG_DETAIL_HOSTS = new Set([
  'myanimelist.net',
  'www.myanimelist.net',
  'kitsu.io',
  'www.kitsu.io',
  'anilist.co',
  'www.anilist.co',
]);

function parseTrustedHttpsUrl(value: unknown, hosts: Set<string>): string {
  if (typeof value !== 'string' || value.length > 2048) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !hosts.has(url.hostname)) return '';
    return url.toString();
  } catch {
    return '';
  }
}

/** Accept only HTTPS artwork hosts used by the configured catalog providers. */
export function safeMediaImageUrl(value: unknown): string {
  return parseTrustedHttpsUrl(value, MEDIA_IMAGE_HOSTS);
}

/** Pick the first provider URL that passes the artwork host policy. */
export function firstSafeMediaImageUrl(...values: unknown[]): string {
  for (const value of values) {
    const safe = safeMediaImageUrl(value);
    if (safe) return safe;
  }
  return '';
}

const reportedImageHosts = new Set<string>();

/** Keep browser diagnostics useful without logging titles or repeating every image failure. */
export function reportMediaImageFailure(value: string): void {
  try {
    const hostname = new URL(value).hostname;
    if (!MEDIA_IMAGE_HOSTS.has(hostname) || reportedImageHosts.has(hostname)) return;
    reportedImageHosts.add(hostname);
    console.warn('[AniRealm artwork] An approved image host failed to load.', { hostname });
  } catch {
    // Ignore malformed values; unsafe URLs are rejected before reaching image elements.
  }
}

/** Restrict provider detail links to known catalog domains and HTTPS. */
export function safeCatalogDetailUrl(value: unknown): string | null {
  return parseTrustedHttpsUrl(value, CATALOG_DETAIL_HOSTS) || null;
}

/** YouTube video IDs are 11 URL-safe characters; other provider values are ignored. */
export function safeYouTubeVideoId(value: unknown): string | null {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{11}$/.test(value) ? value : null;
}
