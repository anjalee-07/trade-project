'use client';

import { useState, useEffect, useCallback } from 'react';
import { User } from 'firebase/auth';
import { subscribeToAuth, signInWithGoogle, signOut, buildUserIdentity } from '@/lib/firebase/auth';
import type { UserIdentity } from '@/types';

interface UseAuthReturn {
  user: UserIdentity | null;
  firebaseUser: User | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [user, setUser] = useState<UserIdentity | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        setUser(buildUserIdentity(fbUser));
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signIn = useCallback(async () => {
    const identity = await signInWithGoogle();
    if (identity) {
      setUser(identity);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut();
    setUser(null);
  }, []);

  return { user, firebaseUser, loading, signIn, signOutUser };
}
