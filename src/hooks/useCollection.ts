'use client';

import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  doc, runTransaction, setDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from './useAuth';
import { useAppStore } from '@/store/useAppStore';
import type { CollectionEntry, CollectionStatus } from '@/types/collection';
import { collectionEntryIdentity, collectionEntryMatches, collectionIdentity, deduplicateCollectionEntries, findMatchingCollectionEntry, removeCollectionEntry, toCollectionEntry, upsertCollectionEntry } from '@/types/collection';
import type { JikanMedia, MediaKind } from '@/types/jikan';

const LS_KEY = 'aniRealmList_v2';

function getLocalList(): CollectionEntry[] {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function setLocalList(list: CollectionEntry[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(list));
}

interface CollectionContextValue {
  collection: CollectionEntry[];
  profileUsername: string | null;
  isLoading: boolean;
  loadError: boolean;
  retryLoad: () => void;
  upsert: (media: JikanMedia, status?: CollectionStatus) => Promise<void>;
  remove: (malId: number, kind: MediaKind | null, providerId?: string, type?: string | null) => Promise<void>;
  getStatus: (malId: number, kind: MediaKind | null, providerId?: string, type?: string | null) => CollectionStatus | null;
  isInCollection: (malId: number, kind: MediaKind | null, providerId?: string, type?: string | null) => boolean;
  clearAll: () => Promise<void>;
}

const CollectionContext = createContext<CollectionContextValue | null>(null);

/**
 * Keep one collection state and persistence queue for the app. Media cards used
 * to create their own auth listener and Firestore transaction, which multiplied
 * reads by the number of rendered cards and let cards show stale save state.
 */
export function CollectionProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const pushToast = useAppStore((s) => s.pushToast);
  const [collection, setCollection] = useState<CollectionEntry[]>([]);
  const [profileUsername, setProfileUsername] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const collectionRef = useRef<CollectionEntry[]>([]);
  const committedCollectionRef = useRef<CollectionEntry[]>([]);
  const persistQueueRef = useRef<Promise<void>>(Promise.resolve());
  const persistRevisionRef = useRef(0);
  const undoTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const pendingRemovalsRef = useRef(new Map<string, CollectionEntry>());

  const setVisibleCollection = useCallback((next: CollectionEntry[]) => {
    collectionRef.current = next;
    setCollection(next);
  }, []);

  useEffect(() => {
    if (authLoading) return;

    let active = true;
    setIsLoading(true);
    setLoadError(false);
    setVisibleCollection([]);
    setProfileUsername(null);
    committedCollectionRef.current = [];

    async function loadCollection() {
      try {
        let loadedCollection: CollectionEntry[];
        let loadedProfileUsername: string | null = null;
        if (!user) {
          loadedCollection = deduplicateCollectionEntries(getLocalList());
        } else {
          const userRef = doc(db, 'users', user.uid);
          const profile = await runTransaction<{ collection: CollectionEntry[]; username: string | null }>(db, async (transaction) => {
            const snap = await transaction.get(userRef);
            if (snap.exists()) {
              const profileData = snap.data();
              const username = typeof profileData.username === 'string' && profileData.username.trim()
                ? profileData.username.trim()
                : null;
              const existingCollection = profileData.collection;
              if (Array.isArray(existingCollection)) {
                const existing = existingCollection as CollectionEntry[];
                const guestEntries = deduplicateCollectionEntries(getLocalList())
                  .filter((entry) => !existing.some((saved) => collectionEntryMatches(
                    saved,
                    entry.mal_id,
                    entry.media_kind ?? null,
                    entry.provider_id,
                    entry.type,
                  )));
                if (guestEntries.length > 0) {
                  const merged = [...existing, ...guestEntries];
                  transaction.update(userRef, { collection: merged });
                  return { collection: merged, username };
                }
                return { collection: existing, username };
              }

              // Registration may have created the profile before guest data migrated.
              const local = deduplicateCollectionEntries(getLocalList());
              transaction.update(userRef, { collection: local });
              return { collection: local, username };
            }

            // First login: create the profile and migrate any guest list atomically.
            const local = deduplicateCollectionEntries(getLocalList());
            const username = user.displayName?.trim() || user.email?.split('@')[0] || 'anon';
            transaction.set(userRef, {
              username,
              email: user.email ?? '',
              collection: local,
              createdAt: Date.now(),
            });
            return { collection: local, username };
          });
          loadedCollection = profile.collection;
          loadedProfileUsername = profile.username;
        }

        if (active) {
          if (user) {
            try { localStorage.removeItem(LS_KEY); } catch { /* Storage may be disabled. */ }
          }
          committedCollectionRef.current = loadedCollection;
          setProfileUsername(loadedProfileUsername);
          setVisibleCollection(loadedCollection);
        }
      } catch {
        if (active) {
          setLoadError(true);
          pushToast({ message: 'Could not load your collection. Please try again.', kind: 'info' });
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadCollection();
    return () => { active = false; };
  }, [user, authLoading, loadAttempt, pushToast, setVisibleCollection]);

  useEffect(() => () => {
    for (const timer of undoTimersRef.current.values()) clearTimeout(timer);
  }, []);

  const retryLoad = useCallback(() => setLoadAttempt((attempt) => attempt + 1), []);

  const persist = useCallback(async (next: CollectionEntry[]): Promise<boolean> => {
    const revision = ++persistRevisionRef.current;
    setVisibleCollection(next);
    const save = persistQueueRef.current.then(async () => {
      if (user) {
        await setDoc(doc(db, 'users', user.uid), { collection: next }, { merge: true });
      } else {
        setLocalList(next);
      }
    });
    persistQueueRef.current = save.then(() => undefined, () => undefined);

    try {
      await save;
      committedCollectionRef.current = next;
      return true;
    } catch {
      if (revision === persistRevisionRef.current) {
        setVisibleCollection(committedCollectionRef.current);
      }
      pushToast({ message: 'Could not save your collection. Please try again.', kind: 'info' });
      return false;
    }
  }, [user, pushToast, setVisibleCollection]);

  const upsert = useCallback(async (
    media: JikanMedia,
    status: CollectionStatus = 'plan_to_watch',
  ) => {
    if (isLoading || loadError) throw new Error('Collection is not ready to save.');
    const entry = toCollectionEntry(media, status);
    const current = collectionRef.current;
    const existing = findMatchingCollectionEntry(current, media.mal_id, entry.media_kind ?? null, media.provider_id, media.type);
    for (const identity of new Set([collectionEntryIdentity(entry), ...(existing ? [collectionEntryIdentity(existing)] : [])])) {
      const pendingTimer = undoTimersRef.current.get(identity);
      if (pendingTimer) clearTimeout(pendingTimer);
      undoTimersRef.current.delete(identity);
      pendingRemovalsRef.current.delete(identity);
    }
    const next = upsertCollectionEntry(current, entry);
    if (!await persist(next)) throw new Error('Could not save collection update.');
    const labels: Record<CollectionStatus, string> = {
      plan_to_watch: 'Plan to Watch',
      watching: 'Watching',
      completed: 'Completed',
      on_hold: 'On Hold',
      dropped: 'Dropped',
    };
    pushToast({ message: existing ? `Moved to "${labels[status]}".` : `Added to "${labels[status]}".`, kind: 'success' });
  }, [collectionRef, isLoading, loadError, persist, pushToast]);

  const remove = useCallback(async (malId: number, kind: MediaKind | null, providerId?: string, type?: string | null) => {
    if (isLoading || loadError) return;
    const current = collectionRef.current;
    const { entries: next, removed: target } = removeCollectionEntry(current, malId, kind, providerId, type);
    if (!target) return;

    // Use the saved row's identity after a legacy MAL-only fallback.
    const identity = collectionEntryIdentity(target);
    pendingRemovalsRef.current.set(identity, target);
    setVisibleCollection(next);
    const existingTimer = undoTimersRef.current.get(identity);
    if (existingTimer) clearTimeout(existingTimer);

    pushToast({
      message: 'Removing from your collection',
      kind: 'undo',
      onUndo: () => {
        const pending = pendingRemovalsRef.current.get(identity);
        if (!pending) return;
        pendingRemovalsRef.current.delete(identity);
        const timer = undoTimersRef.current.get(identity);
        if (timer) clearTimeout(timer);
        undoTimersRef.current.delete(identity);
        const currentItems = collectionRef.current;
        if (!currentItems.some((entry) => collectionEntryIdentity(entry) === identity)) {
          void persist([...currentItems, pending]).then((saved) => {
            if (saved) pushToast({ message: 'Restored!', kind: 'success' });
          });
        }
      },
    });

    undoTimersRef.current.set(identity, setTimeout(() => {
      if (!pendingRemovalsRef.current.has(identity)) return;
      pendingRemovalsRef.current.delete(identity);
      undoTimersRef.current.delete(identity);
      void persist(collectionRef.current).then((saved) => {
        if (saved) pushToast({ message: 'Removed from your collection.', kind: 'success' });
      });
    }, 4000));
  }, [isLoading, loadError, persist, pushToast, setVisibleCollection]);

  const getStatus = useCallback(
    (malId: number, kind: MediaKind | null, providerId?: string, type?: string | null): CollectionStatus | null => {
      const exact = providerId
        ? collection.find((entry) => entry.provider_id === providerId && collectionEntryIdentity(entry) === collectionIdentity(malId, kind, providerId, type))
        : undefined;
      return (exact ?? collection.find((entry) => collectionEntryMatches(entry, malId, kind, providerId, type)))?.status ?? null;
    },
    [collection],
  );

  const isInCollection = useCallback(
    (malId: number, kind: MediaKind | null, providerId?: string, type?: string | null) => collection.some((entry) => collectionEntryMatches(entry, malId, kind, providerId, type)),
    [collection],
  );

  const clearAll = useCallback(async () => {
    if (isLoading || loadError) return;
    for (const timer of undoTimersRef.current.values()) clearTimeout(timer);
    undoTimersRef.current.clear();
    pendingRemovalsRef.current.clear();
    if (!await persist([])) return;
    pushToast({ message: 'Collection cleared', kind: 'info' });
  }, [isLoading, loadError, persist, pushToast]);

  const value = useMemo<CollectionContextValue>(() => ({
    collection,
    profileUsername,
    isLoading,
    loadError,
    retryLoad,
    upsert,
    remove,
    getStatus,
    isInCollection,
    clearAll,
  }), [collection, profileUsername, isLoading, loadError, retryLoad, upsert, remove, getStatus, isInCollection, clearAll]);

  return createElement(CollectionContext.Provider, { value }, children);
}

export function useCollection() {
  const value = useContext(CollectionContext);
  if (!value) throw new Error('useCollection must be used within CollectionProvider.');
  return value;
}
