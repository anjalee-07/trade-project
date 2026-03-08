import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  onSnapshot,
  updateDoc,
  serverTimestamp,
  query,
  orderBy,
  Unsubscribe,
  Timestamp,
} from 'firebase/firestore';
import { db } from './config';
import type { DocumentState, CellData } from '@/types';

const DOCUMENTS_COLLECTION = 'documents';

export interface FirestoreDocument {
  id: string;
  title: string;
  cells: Record<string, CellData>;
  createdAt: Timestamp | null;
  ownerId: string;
}

export async function createDocument(
  title: string,
  ownerId: string
): Promise<string> {
  const docRef = doc(collection(db, DOCUMENTS_COLLECTION));
  const newDoc: Omit<FirestoreDocument, 'id'> = {
    title,
    cells: {},
    createdAt: Timestamp.now(),
    ownerId,
  };
  await setDoc(docRef, newDoc);
  return docRef.id;
}

export async function getDocument(
  docId: string
): Promise<DocumentState | null> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) return null;
  const data = snapshot.data() as Omit<FirestoreDocument, 'id'>;
  return {
    id: snapshot.id,
    title: data.title,
    cells: data.cells || {},
    createdAt: data.createdAt?.toMillis() ?? Date.now(),
    ownerId: data.ownerId,
  };
}

export async function getDocuments(): Promise<DocumentState[]> {
  const q = query(
    collection(db, DOCUMENTS_COLLECTION),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => {
    const data = d.data() as Omit<FirestoreDocument, 'id'>;
    return {
      id: d.id,
      title: data.title,
      cells: data.cells || {},
      createdAt: data.createdAt?.toMillis() ?? Date.now(),
      ownerId: data.ownerId,
    };
  });
}

export function subscribeToDocument(
  docId: string,
  callback: (doc: DocumentState | null) => void
): Unsubscribe {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId);
  return onSnapshot(docRef, (snapshot) => {
    if (!snapshot.exists()) {
      callback(null);
      return;
    }
    const data = snapshot.data() as Omit<FirestoreDocument, 'id'>;
    callback({
      id: snapshot.id,
      title: data.title,
      cells: data.cells || {},
      createdAt: data.createdAt?.toMillis() ?? Date.now(),
      ownerId: data.ownerId,
    });
  });
}

export async function updateCells(
  docId: string,
  cellUpdates: Record<string, CellData>
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId);
  const flatUpdates: Record<string, CellData> = {};
  for (const [key, value] of Object.entries(cellUpdates)) {
    flatUpdates[`cells.${key}`] = value;
  }
  await updateDoc(docRef, flatUpdates);
}

export async function updateTitle(
  docId: string,
  title: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId);
  await updateDoc(docRef, { title, updatedAt: serverTimestamp() });
}
