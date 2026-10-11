import { MediaPageView } from '@/components/media/MediaPageView';

export const metadata = { title: 'AniRealm — Trending' };

export default function TrendingPage() {
  return <MediaPageView defaultMode="seasons/now" title="Trending Anime" />;
}
