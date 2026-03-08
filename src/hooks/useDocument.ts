'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { subscribeToDocument, updateCells, updateTitle } from '@/lib/firebase/firestore';
import { evaluateFormula } from '@/lib/formulaParser';
import type { DocumentState, CellData } from '@/types';

type SaveStatus = 'saved' | 'saving' | 'error';

interface UseDocumentReturn {
  document: DocumentState | null;
  loading: boolean;
  saveStatus: SaveStatus;
  setCellValue: (cellId: string, raw: string, uid: string, format?: CellData['format']) => void;
  setDocTitle: (title: string) => void;
}

export function useDocument(docId: string): UseDocumentReturn {
  const [document, setDocument] = useState<DocumentState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingUpdatesRef = useRef<Record<string, CellData>>({});
  const localCellsRef = useRef<Record<string, CellData>>({});

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToDocument(docId, (doc) => {
      if (doc) {
        // Merge remote cells with local cells, keeping local edits
        const mergedCells = { ...doc.cells };
        // Apply any pending local updates on top
        for (const [key, value] of Object.entries(localCellsRef.current)) {
          mergedCells[key] = value;
        }
        setDocument({ ...doc, cells: mergedCells });
      } else {
        setDocument(null);
      }
      setLoading(false);
    });

    return () => {
      unsubscribe();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [docId]);

  const flushUpdates = useCallback(async () => {
    const updates = { ...pendingUpdatesRef.current };
    if (Object.keys(updates).length === 0) return;

    pendingUpdatesRef.current = {};
    localCellsRef.current = {};
    setSaveStatus('saving');

    try {
      await updateCells(docId, updates);
      setSaveStatus('saved');
    } catch (error) {
      console.error('Failed to save cells:', error);
      setSaveStatus('error');
    }
  }, [docId]);

  const setCellValue = useCallback(
    (cellId: string, raw: string, uid: string, format?: CellData['format']) => {
      setDocument((prev) => {
        if (!prev) return prev;
        const currentCells = { ...prev.cells };

        // Evaluate formula
        const value = evaluateFormula(raw, currentCells, cellId);

        const cellData: CellData = {
          raw,
          value,
          lastModifiedBy: uid,
          ...(format !== undefined ? { format } : {}),
        };

        currentCells[cellId] = cellData;
        pendingUpdatesRef.current[cellId] = cellData;
        localCellsRef.current[cellId] = cellData;

        // Debounce the save
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(() => {
          flushUpdates();
        }, 500);

        return { ...prev, cells: currentCells };
      });
    },
    [flushUpdates]
  );

  const setDocTitle = useCallback(
    async (title: string) => {
      setSaveStatus('saving');
      try {
        await updateTitle(docId, title);
        setSaveStatus('saved');
      } catch (error) {
        console.error('Failed to update title:', error);
        setSaveStatus('error');
      }
    },
    [docId]
  );

  return { document, loading, saveStatus, setCellValue, setDocTitle };
}
