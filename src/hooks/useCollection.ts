'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  doc, getDoc, setDoc, updateDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from './useAuth';
import { useAppStore } from '@/store/useAppStore';
import type { CollectionEntry, CollectionStatus } from '@/types/collection';
import { toCollectionEntry } from '@/types/collection';
import type { JikanMedia } from '@/types/jikan';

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

export function useCollection() {
  const { user } = useAuth();
  const pushToast = useAppStore((s) => s.pushToast);
  const [collection, setCollection] = useState<CollectionEntry[]>([]);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRemoveRef = useRef<CollectionEntry | null>(null);

  // ── Load ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) {
      setCollection(getLocalList());
      return;
    }

    (async () => {
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) {
        setCollection(snap.data().collection ?? []);
      } else {
        // First login: migrate any local list to cloud
        const local = getLocalList();
        await setDoc(doc(db, 'users', user.uid), {
          username:  user.email?.split('@')[0] ?? 'anon',
          email:     user.email ?? '',
          collection: local,
          createdAt: Date.now(),
        });
        setCollection(local);
      }
    })();
  }, [user]);

  // ── Persist helper ──────────────────────────────────────────────────────────
  const persist = useCallback(async (next: CollectionEntry[]) => {
    setCollection(next);
    if (user) {
      await updateDoc(doc(db, 'users', user.uid), { collection: next });
    } else {
      setLocalList(next);
    }
  }, [user]);

  // ── Add / update status ─────────────────────────────────────────────────────
  const upsert = useCallback(async (
    media: JikanMedia,
    status: CollectionStatus = 'plan_to_watch',
  ) => {
    const entry = toCollectionEntry(media, status);
    const next = [
      ...collection.filter((e) => e.mal_id !== media.mal_id),
      entry,
    ];
    await persist(next);
    pushToast({ message: `Added to "${status.replace(/_/g, ' ')}"!`, kind: 'success' });
  }, [collection, persist, pushToast]);

  // ── Remove with undo ────────────────────────────────────────────────────────
  const remove = useCallback(async (mal_id: number) => {
    const target = collection.find((e) => e.mal_id === mal_id);
    if (!target) return;

    pendingRemoveRef.current = target;
    const next = collection.filter((e) => e.mal_id !== mal_id);
    setCollection(next);   // Optimistic update (no Firestore write yet)

    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);

    pushToast({
      message: 'Removed from Collection',
      kind:    'undo',
      onUndo: () => {
        if (!pendingRemoveRef.current) return;
        const restored = [...next, pendingRemoveRef.current];
        persist(restored);
        pendingRemoveRef.current = null;
        if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
        pushToast({ message: 'Restored!', kind: 'success' });
      },
    });

    // Commit removal after undo window
    undoTimerRef.current = setTimeout(async () => {
      if (pendingRemoveRef.current) {
        await persist(next);
        pendingRemoveRef.current = null;
      }
    }, 4000);
  }, [collection, persist, pushToast]);

  // ── Status helpers ──────────────────────────────────────────────────────────
  const getStatus = useCallback(
    (mal_id: number): CollectionStatus | null =>
      collection.find((e) => e.mal_id === mal_id)?.status ?? null,
    [collection],
  );

  const isInCollection = useCallback(
    (mal_id: number) => collection.some((e) => e.mal_id === mal_id),
    [collection],
  );

  const clearAll = useCallback(async () => {
    await persist([]);
    pushToast({ message: 'Collection cleared', kind: 'info' });
  }, [persist, pushToast]);

  return { collection, upsert, remove, getStatus, isInCollection, clearAll };
}
