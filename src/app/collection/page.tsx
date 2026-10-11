'use client';

import { useCollection } from '@/hooks/useCollection';
import { useAppStore } from '@/store/useAppStore';
import { MediaCard }     from '@/components/media/MediaCard';
import { DetailModal }   from '@/components/media/DetailModal';
import { AuthModal }     from '@/components/auth/AuthModal';
import { TopNav }        from '@/components/layout/TopNav';
import type { JikanMedia } from '@/types/jikan';

export default function CollectionPage() {
  const { collection } = useCollection();
  const { searchQuery } = useAppStore();

  // Convert slim CollectionEntry → minimal JikanMedia shape for MediaCard
  const items = collection
    .filter((e) => {
      const q = searchQuery.toLowerCase();
      if (!q) return true;
      return (e.title_english ?? e.title ?? '').toLowerCase().includes(q);
    })
    .map((e): JikanMedia => ({
      mal_id:         e.mal_id,
      title:          e.title,
      title_english:  e.title_english,
      images:         { jpg: { image_url: e.img, small_image_url: e.img, large_image_url: e.img } },
      type:           e.type as never,
      score:          e.score,
      url: '', synopsis: null, genres: [], themes: [],
    } as unknown as JikanMedia));

  return (
    <>
      <TopNav />
      <section>
        <h1 className="text-5xl font-extrabold tracking-tighter">My Collection</h1>
        <div className="w-16 h-1.5 bg-primary rounded-full mt-4 mb-7" />
      </section>

      {items.length === 0 ? (
        <div className="text-center py-16 text-neutral-500 max-w-sm mx-auto leading-relaxed border border-dashed border-white/8 rounded-2xl bg-white/[0.02]">
          Your collection is empty! Click the <strong className="text-primary">+</strong> on any title to build your list.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6 md:gap-8 mt-2">
          {items.map((item, i) => (
            <MediaCard key={item.mal_id} item={item} index={i} />
          ))}
        </div>
      )}

      <DetailModal />
      <AuthModal />
    </>
  );
}
