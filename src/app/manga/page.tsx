import { MediaPageView } from '@/components/media/MediaPageView';

export const metadata = { title: 'AniRealm — Top Manga' };

export default function MangaPage() {
  return <MediaPageView defaultMode="top/manga" title="Top Manga" />;
}
