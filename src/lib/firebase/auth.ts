import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { auth } from './config';
import type { UserIdentity } from '@/types';

const provider = new GoogleAuthProvider();

const COLORS = [
  '#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6',
  '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#06B6D4',
  '#84CC16', '#E11D48', '#0EA5E9', '#A855F7', '#22C55E',
];

function getRandomColor(): string {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

const USER_COLOR_KEY = 'spreadsheet_user_color';

function getOrAssignColor(): string {
  if (typeof window === 'undefined') return COLORS[0];
  const stored = localStorage.getItem(USER_COLOR_KEY);
  if (stored) return stored;
  const color = getRandomColor();
  localStorage.setItem(USER_COLOR_KEY, color);
  return color;
}

export async function signInWithGoogle(): Promise<UserIdentity | null> {
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    return {
      uid: user.uid,
      displayName: user.displayName || 'Anonymous',
      color: getOrAssignColor(),
    };
  } catch (error) {
    console.error('Sign-in error:', error);
    return null;
  }
}

export async function signOut(): Promise<void> {
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    console.error('Sign-out error:', error);
  }
}

export function subscribeToAuth(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}

export function buildUserIdentity(user: User): UserIdentity {
  return {
    uid: user.uid,
    displayName: user.displayName || 'Anonymous',
    color: getOrAssignColor(),
  };
}
