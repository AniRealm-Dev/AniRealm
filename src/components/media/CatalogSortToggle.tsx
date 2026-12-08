'use client';

import type { SortMode } from '@/types/jikan';

interface CatalogSortToggleProps {
  value: SortMode;
  topMode: SortMode;
  popularMode: SortMode;
  onChange: (mode: SortMode) => void;
}

export function CatalogSortToggle({ value, topMode, popularMode, onChange }: CatalogSortToggleProps) {
  return (
    <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.025] p-1" role="group" aria-label="Sort catalog">
      {[
        { mode: topMode, label: 'Top rated' },
        { mode: popularMode, label: 'Popular' },
      ].map(({ mode, label }) => (
        <button
          key={mode}
          type="button"
          aria-pressed={value === mode}
          onClick={() => onChange(mode)}
          className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 motion-reduce:transition-none ${value === mode ? 'bg-violet-300/15 text-violet-100' : 'text-neutral-400 hover:text-white'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
