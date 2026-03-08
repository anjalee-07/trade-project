import {
  ref,
  set,
  remove,
  onValue,
  onDisconnect,
  off,
  DataSnapshot,
} from 'firebase/database';
import { rtdb } from './config';
import type { UserIdentity, PresenceState, CellLock } from '@/types';

export function setPresence(
  docId: string,
  user: UserIdentity,
  focusedCell: string | null
): void {
  const presenceRef = ref(rtdb, `presence/${docId}/${user.uid}`);
  const presenceData: PresenceState = {
    user,
    focusedCell,
    status: 'online',
  };
  set(presenceRef, presenceData);

  // Set up onDisconnect to clean up
  onDisconnect(presenceRef).remove();
}

export function setFocusedCell(
  docId: string,
  uid: string,
  focusedCell: string | null
): void {
  const focusRef = ref(rtdb, `presence/${docId}/${uid}/focusedCell`);
  set(focusRef, focusedCell);
}

export function removePresence(docId: string, uid: string): void {
  const presenceRef = ref(rtdb, `presence/${docId}/${uid}`);
  remove(presenceRef);
}

export function subscribeToPresence(
  docId: string,
  callback: (presenceMap: Record<string, PresenceState>) => void
): () => void {
  const presenceRef = ref(rtdb, `presence/${docId}`);
  const handler = (snapshot: DataSnapshot) => {
    const data = snapshot.val() as Record<string, PresenceState> | null;
    callback(data || {});
  };
  onValue(presenceRef, handler);
  return () => off(presenceRef, 'value', handler);
}

export function getCellLocks(
  presenceMap: Record<string, PresenceState>,
  currentUid: string
): Record<string, CellLock> {
  const locks: Record<string, CellLock> = {};
  for (const [uid, presence] of Object.entries(presenceMap)) {
    if (uid === currentUid) continue;
    if (presence.focusedCell && presence.status === 'online') {
      locks[presence.focusedCell] = {
        uid: presence.user.uid,
        displayName: presence.user.displayName,
        color: presence.user.color,
      };
    }
  }
  return locks;
}
