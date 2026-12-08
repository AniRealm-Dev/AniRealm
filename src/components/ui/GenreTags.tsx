'use client';

import { useAppStore } from '@/store/useAppStore';

const GENRES = [
  { id: null, label: 'All'       },
  { id: 1,    label: 'Action'    },
  { id: 2,    label: 'Adventure' },
  { id: 4,    label: 'Comedy'    },
  { id: 8,    label: 'Drama'     },
  { id: 10,   label: 'Fantasy'   },
  { id: 22,   label: 'Romance'   },
  { id: 24,   label: 'Sci-Fi'    },
];

export function GenreTags() {
  const { genre, setGenre } = useAppStore();

  return (
    <nav
      aria-label="Genre Filters"
      className="flex gap-2 overflow-x-auto pb-4 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2.5"
    >
      {GENRES.map(({ id, label }) => (
        <button
          key={label}
          onClick={() => setGenre(id)}
          aria-pressed={genre === id}
          className={`
            whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 sm:px-5 sm:text-sm motion-reduce:transition-none
            ${genre === id
              ? 'border-violet-300/35 bg-violet-300/15 text-violet-100 shadow-[inset_0_0_0_1px_rgba(196,181,253,0.04)]'
              : 'border-white/[0.09] bg-white/[0.025] text-neutral-400 hover:border-violet-300/25 hover:bg-white/[0.06] hover:text-white'
            }
          `}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
