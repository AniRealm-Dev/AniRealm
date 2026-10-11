'use client';

import { useRef }      from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useCollection } from '@/hooks/useCollection';
import { useRouter, usePathname } from 'next/navigation';

export function TopNav() {
  const { searchQuery, setSearchQuery } = useAppStore();
  const { clearAll }  = useCollection();
  const pathname      = usePathname();
  const isCollection  = pathname === '/collection';
  const timerRef      = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleSearch(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setSearchQuery(q), 500);
  }

  return (
    <header className="flex items-center gap-4 mb-8">
      <form
        onSubmit={(e) => e.preventDefault()}
        className="flex items-center gap-3 bg-glass border border-white/8 rounded-2xl px-6 py-3.5 w-full max-w-md
                   focus-within:border-primary focus-within:shadow-[0_0_30px_rgba(108,92,231,0.4)] focus-within:bg-primary/5 transition-all"
      >
        <i className="fas fa-search text-neutral-500" aria-hidden />
        <input
          type="search"
          defaultValue={searchQuery}
          onChange={handleSearch}
          placeholder="Search across titles…"
          autoComplete="off"
          aria-label="Search titles"
          className="bg-transparent border-none text-white w-full text-base outline-none placeholder:text-neutral-500"
        />
      </form>

      {isCollection && (
        <button
          onClick={() => { if (confirm('Wipe entire collection?')) clearAll(); }}
          className="flex items-center gap-2 bg-danger text-white px-5 py-3 rounded-2xl font-bold text-sm
                     shadow-[0_5px_15px_rgba(255,71,87,0.4)] hover:opacity-90 transition shrink-0"
        >
          <i className="fas fa-trash-alt" aria-hidden />
          Clear
        </button>
      )}
    </header>
  );
}
