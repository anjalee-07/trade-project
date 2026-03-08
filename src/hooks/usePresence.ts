'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  setPresence,
  setFocusedCell,
  removePresence,
  subscribeToPresence,
  getCellLocks,
} from '@/lib/firebase/rtdb';
import type { UserIdentity, PresenceState, CellLock } from '@/types';

interface UsePresenceReturn {
  presenceMap: Record<string, PresenceState>;
  cellLocks: Record<string, CellLock>;
  activeUsers: UserIdentity[];
  focusCell: (cellId: string | null) => void;
}

export function usePresence(
  docId: string,
  user: UserIdentity | null
): UsePresenceReturn {
  const [presenceMap, setPresenceMap] = useState<Record<string, PresenceState>>({});

  // Set initial presence and subscribe
  useEffect(() => {
    if (!user) return;

    setPresence(docId, user, null);

    const unsubscribe = subscribeToPresence(docId, (map) => {
      setPresenceMap(map);
    });

    return () => {
      removePresence(docId, user.uid);
      unsubscribe();
    };
  }, [docId, user]);

  const focusCell = useCallback(
    (cellId: string | null) => {
      if (!user) return;
      setFocusedCell(docId, user.uid, cellId);
    },
    [docId, user]
  );

  const cellLocks = user ? getCellLocks(presenceMap, user.uid) : {};

  const activeUsers: UserIdentity[] = Object.values(presenceMap)
    .filter((p) => p.status === 'online')
    .map((p) => p.user);

  return { presenceMap, cellLocks, activeUsers, focusCell };
}
