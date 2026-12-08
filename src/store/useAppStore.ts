import { create } from 'zustand';
import type { MediaKind, SortMode } from '@/types/jikan';

// ─── Toast ───────────────────────────────────────────────────────────────────
export interface ToastMessage {
  id: string;
  message: string;
  kind: 'info' | 'success' | 'undo';
  onUndo?: () => void;
}

// ─── Store Shape ─────────────────────────────────────────────────────────────
interface AppState {
  // Navigation / filter state
  mode:        SortMode;
  genre:       number | null;
  searchQuery: string;

  setMode:        (mode: SortMode)        => void;
  setGenre:       (genre: number | null)  => void;
  setSearchQuery: (q: string)             => void;

  // Toast system
  toasts:     ToastMessage[];
  pushToast:  (msg: Omit<ToastMessage, 'id'>) => void;
  removeToast:(id: string) => void;

  // Auth modal visibility
  authModalOpen: boolean;
  openAuthModal:  () => void;
  closeAuthModal: () => void;

  // Detail modal
  detailItem: number | null;   // mal_id of currently open detail modal
  detailProviderId: string | null;
  detailKind: MediaKind;
  openDetail: (id: number, kind?: MediaKind, providerId?: string) => void;
  closeDetail: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  mode:        'top/anime',
  genre:       null,
  searchQuery: '',

  setMode: (mode) => set({ mode, genre: null, searchQuery: '' }),
  setGenre: (genre) => set({ genre, searchQuery: '' }),
  setSearchQuery: (searchQuery) => set({ searchQuery, genre: null }),

  toasts: [],
  pushToast: (msg) =>
    set((s) => ({
      toasts: [
        ...s.toasts,
        { ...msg, id: `${Date.now()}-${Math.random()}` },
      ],
    })),
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  authModalOpen:  false,
  openAuthModal:  () => set({ authModalOpen: true }),
  closeAuthModal: () => set({ authModalOpen: false }),

  detailItem:  null,
  detailProviderId: null,
  detailKind: 'anime',
  openDetail:  (id, kind = 'anime', providerId = undefined) => set({ detailItem: id, detailKind: kind, detailProviderId: providerId ?? null }),
  closeDetail: () => set({ detailItem: null, detailProviderId: null }),
}));
