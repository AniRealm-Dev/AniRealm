import { MediaPageView } from '@/components/media/MediaPageView';

export const metadata = { title: 'AniRealm — Novels' };

export default function NovelsPage() {
  return <MediaPageView defaultMode="top/manga?type=novel" title="Top Novels" />;
}
