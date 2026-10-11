// All content pages share the same pattern; only `mode` differs.
// Create manga/page.tsx, novels/page.tsx, trending/page.tsx identically,
// swapping the defaultMode value.

import { MediaPageView } from '@/components/media/MediaPageView';

export const metadata = { title: 'AniRealm — Top Anime' };

export default function AnimePage() {
  return <MediaPageView defaultMode="top/anime" title="Global Top Rated" />;
}
