'use client';

import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useCollection } from '@/hooks/useCollection';
import { usePathname } from 'next/navigation';

export function TopNav({ overlay = false }: { overlay?: boolean }) {
  const { searchQuery, setSearchQuery } = useAppStore();
  const { collection, clearAll, isLoading: collectionLoading, loadError: collectionError }  = useCollection();
  const pathname      = usePathname();
  const isCollection  = pathname === '/collection';
  const timerRef      = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [inputValue, setInputValue] = useState(searchQuery);

  useEffect(() => setInputValue(searchQuery), [searchQuery]);
  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  function handleSearch(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setInputValue(q);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setSearchQuery(q), 500);
  }

  function submitSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (timerRef.current) clearTimeout(timerRef.current);
    setSearchQuery(inputValue.trim());
  }

  return (
    <header className={`${overlay ? 'relative z-20 -mb-14 pt-1' : 'mb-7 sm:mb-9'} flex items-center justify-center gap-3 sm:gap-4`}>
      <form
        onSubmit={submitSearch}
        role="search"
        className="group flex min-h-12 min-w-0 w-full max-w-[36rem] items-center gap-3 rounded-2xl border border-white/[0.13] bg-[#19191d]/65 px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_12px_32px_rgba(0,0,0,0.16)] backdrop-blur-xl transition-[border-color,background-color,box-shadow] duration-200 hover:border-white/25 hover:bg-[#232327]/75 focus-within:border-violet-200/55 focus-within:bg-[#24232a]/80 focus-within:shadow-[0_0_0_1px_rgba(196,181,253,0.19),0_0_20px_rgba(124,92,231,0.16),0_12px_32px_rgba(0,0,0,0.18)] sm:px-5 sm:py-3 motion-reduce:transition-none"
      >
        <i className="fas fa-search text-sm text-neutral-500 transition-colors group-focus-within:text-violet-200" aria-hidden />
        <input
          type="search"
          value={inputValue}
          maxLength={100}
          onChange={handleSearch}
          placeholder={isCollection ? 'Search your collection…' : 'Search anime, manga, and novels…'}
          autoComplete="off"
          aria-label={isCollection ? 'Search your collection' : 'Search titles'}
          className="catalog-search-input w-full rounded-lg border-none bg-transparent text-sm text-white outline-none focus:outline-none focus-visible:outline-none placeholder:text-neutral-400 sm:text-base"
        />
        {inputValue && <button type="button" onClick={() => { if (timerRef.current) clearTimeout(timerRef.current); setInputValue(''); setSearchQuery(''); }} aria-label="Clear search" className="rounded-md px-2 py-1 text-xs font-semibold text-neutral-400 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">Clear</button>}
        <button type="submit" aria-label="Search titles" className="min-h-10 rounded-lg border border-violet-200/20 bg-violet-400/[0.07] px-3 py-2 text-xs font-bold text-violet-100 transition-[border-color,background-color,box-shadow] duration-150 hover:border-violet-300/45 hover:bg-violet-300/[0.12] hover:shadow-[0_0_16px_rgba(124,92,231,0.12)] active:bg-violet-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 motion-reduce:transition-none">Search</button>
      </form>

      {isCollection && (
        <button
          type="button"
          disabled={collectionLoading || collectionError || collection.length === 0}
          onClick={() => { if (confirm('Wipe entire collection?')) void clearAll(); }}
          className="flex shrink-0 items-center gap-2 rounded-xl border border-rose-300/20 bg-rose-500/10 px-3 py-3 text-sm font-bold text-rose-200 transition-colors hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 sm:px-5"
        >
          <i className="fas fa-trash-alt" aria-hidden />
          Clear
        </button>
      )}
    </header>
  );
}
