'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useAppStore } from '@/store/useAppStore';
import { useAuth } from '@/hooks/useAuth';

const NAV_ITEMS = [
  { icon: 'fa-tv',        path: '/anime',      label: 'Anime',      mode: 'top/anime'           },
  { icon: 'fa-book-open', path: '/manga',      label: 'Manga',      mode: 'top/manga'           },
  { icon: 'fa-scroll',    path: '/novels',     label: 'Novels',     mode: 'top/manga?type=novel'},
  { icon: 'fa-fire',      path: '/trending',   label: 'Trending',   mode: 'seasons/now'         },
  { icon: 'fa-bookmark',  path: '/collection', label: 'Collection', mode: 'mylist'              },
] as const;

export function Sidebar() {
  const router   = useRouter();
  const pathname = usePathname();
  const { openAuthModal } = useAppStore();
  const { user } = useAuth();

  return (
    <nav
      aria-label="Main Navigation"
      className="
        fixed z-50 bg-black/85 backdrop-blur-2xl border-r border-white/5
        /* Desktop: left vertical strip */
        hidden md:flex md:flex-col md:items-center md:w-20 md:h-screen md:py-8
        /* Mobile: bottom bar */
        flex w-full h-16 bottom-0 left-0 flex-row justify-between items-center
        px-5 border-t border-white/5 rounded-t-2xl md:rounded-none
        md:border-t-0 md:border-r
      "
    >
      {/* Logo — desktop only */}
      <button
        onClick={() => router.push('/')}
        className="hidden md:block text-3xl font-extrabold mb-10 cursor-pointer drop-shadow-[0_0_15px_rgba(108,92,231,0.6)]"
        aria-label="AniRealm Home"
      >
        A<span className="text-primary">R</span>
      </button>

      <div className="flex md:flex-col flex-row items-center gap-5 md:h-full w-full md:w-auto justify-around md:justify-start">
        {NAV_ITEMS.map(({ icon, path, label }) => {
          const active = pathname === path || (path === '/anime' && pathname === '/');
          return (
            <button
              key={path}
              title={label}
              aria-label={`View ${label}`}
              onClick={() => router.push(path)}
              className={`
                w-12 h-12 md:w-14 md:h-14 rounded-2xl text-xl transition-all duration-300
                ${active
                  ? 'bg-primary text-white shadow-[0_10px_20px_rgba(108,92,231,0.6)] scale-110'
                  : 'bg-transparent text-neutral-500 hover:bg-primary hover:text-white hover:shadow-[0_10px_20px_rgba(108,92,231,0.6)] hover:scale-110'
                }
              `}
            >
              <i className={`fas ${icon}`} aria-hidden />
            </button>
          );
        })}

        <div className="hidden md:block w-8 h-px bg-white/10 my-2" />

        {/* Dice — random pick */}
        <RandomButton />

        {/* Auth */}
        <AuthButton user={user} onOpen={openAuthModal} />
      </div>
    </nav>
  );
}

// These are broken out so the sidebar file stays readable
function RandomButton() {
  const router = useRouter();
  const { mode } = useAppStore();

  async function handleRandom() {
    const kind = mode.includes('manga') ? 'manga' : 'anime';
    router.push(`/anime?random=${kind}`);
  }

  return (
    <button
      title="Surprise Me"
      aria-label="Get Random Recommendation"
      onClick={handleRandom}
      className="w-12 h-12 md:w-14 md:h-14 rounded-2xl text-xl transition-all duration-300 bg-transparent text-neutral-500 hover:bg-primary hover:text-white hover:scale-110"
    >
      <i className="fas fa-dice" aria-hidden />
    </button>
  );
}

function AuthButton({ user, onOpen }: { user: unknown; onOpen: () => void }) {
  return (
    <button
      title={user ? 'View Profile' : 'Login'}
      onClick={onOpen}
      className="w-12 h-12 md:w-14 md:h-14 rounded-2xl text-xl transition-all duration-300 text-primary hover:text-white hover:scale-110 md:mt-auto"
    >
      <i className="fas fa-user-circle" aria-hidden />
    </button>
  );
}
