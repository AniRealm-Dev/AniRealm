import type { JikanMedia } from './jikan';

// Standard watch/read tracking statuses
export type CollectionStatus = 'watching' | 'plan_to_watch' | 'completed' | 'dropped';

export interface CollectionEntry {
  mal_id: number;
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

// Firestore secondary lookup: usernames/{username} → { uid, email }
export interface UsernameDoc {
  uid: string;
  email: string;
}

// Helper: convert a raw Jikan media item into a slim CollectionEntry
export function toCollectionEntry(
  media: JikanMedia,
  status: CollectionStatus = 'plan_to_watch',
): CollectionEntry {
  return {
    mal_id: media.mal_id,
    title: media.title,
    title_english: media.title_english ?? null,
    img: media.images?.jpg?.large_image_url ?? '',
    type: media.type ?? null,
    score: media.score ?? null,
    status,
    addedAt: Date.now(),
  };
}
