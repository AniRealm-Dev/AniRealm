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
      className="flex gap-2.5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {GENRES.map(({ id, label }) => (
        <button
          key={label}
          onClick={() => setGenre(id)}
          className={`
            px-5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap border transition-all duration-300
            ${genre === id
              ? 'bg-primary text-white border-primary'
              : 'bg-glass text-neutral-400 border-white/5 hover:bg-primary hover:text-white hover:border-primary'
            }
          `}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
