import { MediaPageView } from '@/components/media/MediaPageView';

export const metadata = { title: 'AniRealm — Popular Anime' };

export default function TrendingPage() {
  return <MediaPageView defaultMode="popular/anime" title="Popular Anime" />;
}
