export type MediaDestinationCategory = 'anime' | 'manga' | 'novel';

interface MediaDestination {
  href: string;
  actionLabel: string;
  categoryLabel: string;
}

/** Fixed category destinations; no title, account data, or provider URL is forwarded. */
const MEDIA_DESTINATIONS: Record<MediaDestinationCategory, MediaDestination> = {
  anime: {
    href: 'https://anikototv.to/home',
    actionLabel: 'Watch Now',
    categoryLabel: 'anime',
  },
  manga: {
    href: 'https://mangafire.to/',
    actionLabel: 'Read Manga',
    categoryLabel: 'manga',
  },
  novel: {
    href: 'https://ranobes.top/',
    actionLabel: 'Read Novel',
    categoryLabel: 'novel',
  },
};

export function getMediaDestination(category: MediaDestinationCategory): MediaDestination {
  return MEDIA_DESTINATIONS[category];
}
