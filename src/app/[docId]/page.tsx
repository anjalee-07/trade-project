'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuthContext } from '@/components/AuthProvider';
import { LoginScreen } from '@/components/LoginScreen';
import { SpreadsheetGrid } from '@/components/SpreadsheetGrid';
import { Toolbar } from '@/components/Toolbar';
import { SaveIndicator } from '@/components/SaveIndicator';
import { useDocument } from '@/hooks/useDocument';
import { usePresence } from '@/hooks/usePresence';
import { exportToCsv } from '@/lib/exportCsv';
import type { CellData } from '@/types';

export default function EditorPage() {
  const params = useParams();
  const router = useRouter();
  const docId = params.docId as string;

  const { user, loading: authLoading } = useAuthContext();
  const { document: doc, loading: docLoading, saveStatus, setCellValue, setDocTitle } = useDocument(docId);
  const { cellLocks, activeUsers, focusCell } = usePresence(docId, user);

  const [selectedCell, setSelectedCell] = useState<string | null>(null);
  const [formulaBarValue, setFormulaBarValue] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState('');

  useEffect(() => {
    if (selectedCell && doc?.cells[selectedCell]) {
      setFormulaBarValue(doc.cells[selectedCell].raw);
    } else {
      setFormulaBarValue('');
    }
  }, [selectedCell, doc?.cells]);

  useEffect(() => {
    if (doc) {
      setTitleValue(doc.title);
    }
  }, [doc?.title]);

  const handleSelectCell = useCallback(
    (cellId: string) => {
      setSelectedCell(cellId);
      focusCell(cellId);
    },
    [focusCell]
  );

  useEffect(() => {
    return () => focusCell(null);
  }, [focusCell]);

  const handleCellValueChange = useCallback(
    (cellId: string, value: string) => {
      if (!user) return;
      const existingCell = doc?.cells[cellId];
      setCellValue(cellId, value, user.uid, existingCell?.format);
    },
    [user, doc?.cells, setCellValue]
  );

  const handleFormulaBarSubmit = useCallback(() => {
    if (!selectedCell || !user) return;
    const existingCell = doc?.cells[selectedCell];
    setCellValue(selectedCell, formulaBarValue, user.uid, existingCell?.format);
  }, [selectedCell, formulaBarValue, user, doc?.cells, setCellValue]);

  const handleToggleBold = useCallback(() => {
    if (!selectedCell || !user || !doc) return;
    const cell = doc.cells[selectedCell];
    const currentFormat = cell?.format ?? {};
    const newFormat = { ...currentFormat, bold: !currentFormat.bold };
    setCellValue(selectedCell, cell?.raw ?? '', user.uid, newFormat);
  }, [selectedCell, user, doc, setCellValue]);

  const handleToggleItalic = useCallback(() => {
    if (!selectedCell || !user || !doc) return;
    const cell = doc.cells[selectedCell];
    const currentFormat = cell?.format ?? {};
    const newFormat = { ...currentFormat, italic: !currentFormat.italic };
    setCellValue(selectedCell, cell?.raw ?? '', user.uid, newFormat);
  }, [selectedCell, user, doc, setCellValue]);

  const handleTitleSubmit = useCallback(() => {
    setIsEditingTitle(false);
    if (titleValue.trim() && titleValue !== doc?.title) {
      setDocTitle(titleValue.trim());
    }
  }, [titleValue, doc?.title, setDocTitle]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-zinc-500 animate-spin" />
      </div>
    );
  }

  if (!user) return <LoginScreen />;

  if (docLoading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-5 h-5 text-zinc-500 animate-spin" />
        </div>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center">
        <h2 className="text-sm font-medium text-zinc-200 mb-1">Document not found</h2>
        <button
          onClick={() => router.push('/')}
          className="mt-4 px-3 py-1.5 bg-zinc-100 hover:bg-white text-zinc-900 rounded-md text-sm font-medium transition-colors"
        >
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[#09090b] overflow-hidden text-zinc-100 select-none">
      <header className="flex items-center justify-between px-4 h-11 bg-[#09090b] border-b border-zinc-800 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              focusCell(null);
              router.push('/');
            }}
            className="w-7 h-7 flex items-center justify-center rounded-sm hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
            title="Back to dashboard"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>

          {isEditingTitle ? (
            <input
              type="text"
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleTitleSubmit();
                if (e.key === 'Escape') {
                  setIsEditingTitle(false);
                  setTitleValue(doc.title);
                }
              }}
              className="bg-zinc-900 border border-zinc-700 rounded-sm text-sm font-medium text-white px-2 py-0.5 outline-none w-48"
              autoFocus
            />
          ) : (
            <button
              onClick={() => {
                setIsEditingTitle(true);
                setTitleValue(doc.title);
              }}
              className="text-sm font-medium text-zinc-100 hover:bg-zinc-800 px-2 py-0.5 rounded-sm transition-colors cursor-pointer"
            >
              {doc.title}
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          <SaveIndicator status={saveStatus} />

          {activeUsers.length > 0 && (
            <div className="flex items-center gap-2 pl-4 border-l border-zinc-800">
              <div className="flex -space-x-1.5">
                {activeUsers.slice(0, 5).map((u) => (
                  <div
                    key={u.uid}
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-medium text-white border-2 border-[#09090b] z-10"
                    style={{ backgroundColor: u.color }}
                    title={u.displayName}
                  >
                    {u.displayName.charAt(0).toUpperCase()}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>

      <Toolbar
        selectedCell={selectedCell}
        cellData={selectedCell ? doc.cells[selectedCell] ?? null : null}
        onToggleBold={handleToggleBold}
        onToggleItalic={handleToggleItalic}
        onExport={() => exportToCsv(doc.cells, doc.title)}
        formulaBarValue={formulaBarValue}
        onFormulaBarChange={setFormulaBarValue}
        onFormulaBarSubmit={handleFormulaBarSubmit}
      />

      <SpreadsheetGrid
        cells={doc.cells}
        selectedCell={selectedCell}
        cellLocks={cellLocks}
        onSelectCell={handleSelectCell}
        onCellValueChange={handleCellValueChange}
      />
    </div>
  );
}
