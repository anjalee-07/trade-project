'use client';

import React from 'react';
import { Bold, Italic, Download } from 'lucide-react';
import type { CellData } from '@/types';

interface ToolbarProps {
  selectedCell: string | null;
  cellData: CellData | null;
  onToggleBold: () => void;
  onToggleItalic: () => void;
  onExport: () => void;
  formulaBarValue: string;
  onFormulaBarChange: (value: string) => void;
  onFormulaBarSubmit: () => void;
}

export function Toolbar({
  selectedCell,
  cellData,
  onToggleBold,
  onToggleItalic,
  onExport,
  formulaBarValue,
  onFormulaBarChange,
  onFormulaBarSubmit,
}: ToolbarProps) {
  const isBold = cellData?.format?.bold ?? false;
  const isItalic = cellData?.format?.italic ?? false;

  return (
    <div className="flex items-center gap-2 px-4 py-1.5 bg-[#09090b] border-b border-zinc-800">
      <div className="flex items-center gap-1 bg-zinc-900/50 p-0.5 rounded border border-zinc-800/80">
        <button
          onClick={onToggleBold}
          disabled={!selectedCell}
          className={`p-1.5 rounded-sm transition-colors duration-100 ${
            isBold
              ? 'bg-zinc-200 text-zinc-900'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
          } disabled:opacity-30 disabled:cursor-not-allowed`}
          title="Bold"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onToggleItalic}
          disabled={!selectedCell}
          className={`p-1.5 rounded-sm transition-colors duration-100 ${
            isItalic
              ? 'bg-zinc-200 text-zinc-900'
              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
          } disabled:opacity-30 disabled:cursor-not-allowed`}
          title="Italic"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="w-px h-5 bg-zinc-800 mx-2" />

      {/* Cell reference box */}
      <div className="px-2 py-1 bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 font-mono w-14 text-center select-none shadow-inner rounded-sm">
        {selectedCell || ''}
      </div>

      {/* Formula bar */}
      <div className="flex-1 relative flex items-center">
        <div className="absolute left-3 flex items-center h-full pointer-events-none text-zinc-500 font-mono text-xs italic">
          fx
        </div>
        <input
          type="text"
          value={formulaBarValue}
          onChange={(e) => onFormulaBarChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onFormulaBarSubmit();
          }}
          disabled={!selectedCell}
          className="w-full pl-9 pr-3 py-1 bg-[#09090b] border-y border-transparent focus:border-y hover:bg-zinc-900 focus:bg-zinc-900 focus:border-zinc-700 outline-none text-sm text-zinc-100 placeholder-zinc-700 font-mono transition-colors disabled:opacity-50"
          placeholder="=SUM(A1:A5)"
        />
      </div>

      <div className="w-px h-5 bg-zinc-800 mx-2" />

      <button
        onClick={onExport}
        className="flex items-center gap-1.5 px-2.5 py-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-sm transition-colors text-xs font-medium cursor-pointer"
        title="Export CSV"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">CSV</span>
      </button>
    </div>
  );
}
