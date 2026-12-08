import { MediaCatalogPage } from '@/components/media/MediaCatalogPage';

export const metadata = { title: 'AniRealm — Explore Manga' };

export default function MangaPage() {
  return <MediaCatalogPage kind="manga" title="Explore Manga" primaryMode="top/manga" popularMode="popular/manga" />;
}
