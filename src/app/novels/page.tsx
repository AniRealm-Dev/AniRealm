import { MediaCatalogPage } from '@/components/media/MediaCatalogPage';

export const metadata = { title: 'AniRealm — Discover Novels' };

export default function NovelsPage() {
  return <MediaCatalogPage kind="lightnovel" title="Discover Novels" primaryMode="top/lightnovel" popularMode="popular/lightnovel" />;
}
