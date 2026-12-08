'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAppStore } from '@/store/useAppStore';
import { useAuth } from '@/hooks/useAuth';

const MAIN_ITEMS = [
  { icon: 'fa-house', path: '/', label: 'Home' },
  { icon: 'fa-tv', path: '/anime', label: 'Anime' },
  { icon: 'fa-book-open', path: '/manga', label: 'Manga' },
  { icon: 'fa-scroll', path: '/novels', label: 'Light Novels' },
] as const;

const DISCOVERY_ITEMS = [
  { icon: 'fa-fire', path: '/trending', label: 'Popular Anime' },
  { icon: 'fa-bookmark', path: '/collection', label: 'My Library' },
] as const;

export function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { openAuthModal } = useAppStore();
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    let compactViewport = window.innerWidth < 1024;
    const applyViewportMode = (force = false) => {
      const nextCompact = window.innerWidth < 1024;
      if (!force && nextCompact === compactViewport) return;
      compactViewport = nextCompact;
      setCollapsed(nextCompact);
      document.documentElement.style.setProperty('--sidebar-width', nextCompact ? '5.5rem' : '15.75rem');
    };
    const onResize = () => applyViewportMode();
    applyViewportMode(true);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    document.documentElement.style.setProperty('--sidebar-width', next ? '5.5rem' : '15.75rem');
  }

  return (
    <nav aria-label="Main navigation" className="sidebar-shell fixed bottom-0 left-0 z-50 flex h-16 w-full flex-row items-center rounded-t-2xl border-t border-white/[0.09] px-2 sm:px-3 md:top-3 md:bottom-3 md:h-auto md:flex-col md:rounded-2xl md:border md:p-3">
      <div className="hidden w-full shrink-0 items-center gap-3 px-2 pb-5 pt-2 md:flex">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200"
          aria-label="AniRealm home"
        >
          <span className="sidebar-brand-mark shrink-0" aria-hidden="true">AR</span>
          {!collapsed && <span className="sidebar-brand-name truncate text-xl font-extrabold tracking-tight text-white">AniRealm</span>}
        </button>
      </div>

      <div className="flex w-full flex-row items-center justify-around gap-1 overflow-x-auto md:min-h-0 md:flex-1 md:flex-col md:items-stretch md:justify-start md:gap-1.5 md:overflow-y-auto md:overflow-x-hidden md:pr-0.5">
        <SidebarGroup label="Discover" collapsed={collapsed} />
        {MAIN_ITEMS.map((item) => (
          <NavItem key={item.path} icon={item.icon} label={item.label} active={pathname === item.path} collapsed={collapsed} onNavigate={() => router.push(item.path)} />
        ))}
        <SidebarGroup label="Your space" collapsed={collapsed} />
        {DISCOVERY_ITEMS.map((item) => (
          <NavItem key={item.path} icon={item.icon} label={item.label} active={pathname === item.path} collapsed={collapsed} onNavigate={() => router.push(item.path)} />
        ))}
        <RandomButton collapsed={collapsed} />
      </div>

      <div className="hidden w-full shrink-0 border-t border-white/[0.09] pt-2 md:block">
        <AuthButton user={user} onOpen={openAuthModal} collapsed={collapsed} />
        <button
          type="button"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          onClick={toggleCollapsed}
          className={`mt-1 flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-neutral-400 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200 ${collapsed ? 'justify-center' : ''}`}
        >
          <i className={`fas ${collapsed ? 'fa-angles-right' : 'fa-angles-left'} w-5 text-center text-sm`} aria-hidden />
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>

      <div className="md:hidden">
        <AuthButton user={user} onOpen={openAuthModal} collapsed />
      </div>
    </nav>
  );
}

function SidebarGroup({ label, collapsed }: { label: string; collapsed: boolean }) {
  return <p className={`hidden px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500 md:block ${collapsed ? 'sr-only' : ''}`}>{label}</p>;
}

function NavItem({
  icon, label, active, collapsed, onNavigate,
}: { icon: string; label: string; active: boolean; collapsed: boolean; onNavigate: () => void }) {
  return (
    <button
      type="button"
      title={collapsed ? label : undefined}
      aria-label={`View ${label}`}
      aria-current={active ? 'page' : undefined}
      onClick={onNavigate}
      className={`relative flex h-10 min-w-10 shrink-0 items-center justify-center gap-3 rounded-xl px-2.5 text-sm transition-[background-color,color,box-shadow,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200 md:h-11 md:w-full md:justify-start md:px-3 ${collapsed ? 'md:justify-center md:px-0' : ''} ${active
        ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_5px_18px_rgba(0,0,0,0.14)]'
        : 'bg-transparent text-neutral-300/75 hover:bg-white/[0.07] hover:text-white'
      }`}
    >
      <i className={`fas ${icon} w-5 shrink-0 text-center text-[15px] ${active ? 'text-violet-100' : ''}`} aria-hidden />
      <span className={`hidden truncate md:block ${collapsed ? 'md:hidden' : ''}`}>{label}</span>
      {active && <span className="absolute left-0 hidden h-5 w-0.5 rounded-r-full bg-violet-200 md:block" aria-hidden />}
    </button>
  );
}

function RandomButton({ collapsed }: { collapsed: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { mode } = useAppStore();

  function handleRandom() {
    const kind = pathname === '/novels'
      ? 'novel'
      : pathname === '/manga' || (pathname !== '/' && mode.includes('manga'))
        ? 'manga'
        : 'anime';
    const target = kind === 'novel' ? '/novels' : kind === 'manga' ? '/manga' : '/anime';
    router.push(`${target}?random=${kind}`);
  }

  return (
    <button
      type="button"
      title="Surprise Me"
      aria-label="Get a random recommendation"
      onClick={handleRandom}
      className={`hidden h-11 min-h-10 w-full shrink-0 items-center gap-3 rounded-xl px-3 text-sm text-neutral-300/75 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200 md:flex ${collapsed ? 'justify-center px-0' : ''}`}
    >
      <i className="fas fa-dice w-5 text-center text-[15px]" aria-hidden />
      {!collapsed && <span>Surprise Me</span>}
    </button>
  );
}

function AuthButton({ user, onOpen, collapsed }: { user: unknown; onOpen: () => void; collapsed: boolean }) {
  return (
    <button
      type="button"
      title={user ? 'Account' : 'Sign in'}
      aria-label={user ? 'Open account and sign out' : 'Open sign in and registration'}
      onClick={onOpen}
      className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-neutral-300/80 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200 ${collapsed ? 'justify-center px-0' : ''}`}
    >
      <i className="fas fa-user-circle w-5 text-center text-base text-violet-200" aria-hidden />
      {!collapsed && <span className="truncate">{user ? 'Account' : 'Sign in'}</span>}
    </button>
  );
}
