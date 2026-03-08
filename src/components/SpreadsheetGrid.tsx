'use client';

import React, { useCallback, useRef, useEffect } from 'react';
import { Cell } from './Cell';
import type { CellData, CellLock } from '@/types';

const COLUMNS = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
const ROWS = Array.from({ length: 100 }, (_, i) => i + 1);

interface SpreadsheetGridProps {
  cells: Record<string, CellData>;
  selectedCell: string | null;
  cellLocks: Record<string, CellLock>;
  onSelectCell: (cellId: string) => void;
  onCellValueChange: (cellId: string, value: string) => void;
}

function parseCellId(cellId: string): { col: string; row: number } {
  const col = cellId.replace(/[0-9]/g, '');
  const row = parseInt(cellId.replace(/[A-Z]/gi, ''), 10);
  return { col, row };
}

function getCellId(col: string, row: number): string {
  return `${col}${row}`;
}

export function SpreadsheetGrid({
  cells,
  selectedCell,
  cellLocks,
  onSelectCell,
  onCellValueChange,
}: SpreadsheetGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const selectedCellRef = useRef<string | null>(null);

  useEffect(() => {
    selectedCellRef.current = selectedCell;
  }, [selectedCell]);

  const handleNavigate = useCallback(
    (direction: 'up' | 'down' | 'left' | 'right') => {
      const current = selectedCellRef.current;
      if (!current) return;

      const { col, row } = parseCellId(current);
      const colIndex = col.charCodeAt(0) - 65;

      let newCol = colIndex;
      let newRow = row;

      switch (direction) {
        case 'up':
          newRow = Math.max(1, row - 1);
          break;
        case 'down':
          newRow = Math.min(100, row + 1);
          break;
        case 'left':
          newCol = Math.max(0, colIndex - 1);
          break;
        case 'right':
          newCol = Math.min(25, colIndex + 1);
          break;
      }

      const newCellId = getCellId(String.fromCharCode(65 + newCol), newRow);
      onSelectCell(newCellId);
    },
    [onSelectCell]
  );

  return (
    <div
      ref={gridRef}
      className="flex-1 overflow-auto relative bg-[#09090b]"
      style={{ contain: 'strict' }}
    >
      <div
        className="grid"
        style={{
          gridTemplateColumns: `40px repeat(26, minmax(96px, 1fr))`,
          width: 'fit-content',
          minWidth: '100%',
        }}
        role="grid"
      >
        {/* Corner header cell */}
        <div className="sticky top-0 left-0 z-30 h-7 bg-zinc-900 border-r border-b border-zinc-800" />

        {/* Column headers */}
        {COLUMNS.map((col) => (
          <div
            key={col}
            className="sticky top-0 z-20 h-7 flex items-center justify-center text-[11px] font-medium text-zinc-400 bg-zinc-900 border-r border-b border-zinc-800 select-none uppercase tracking-wider"
          >
            {col}
          </div>
        ))}

        {/* Data rows */}
        {ROWS.map((row) => (
          <React.Fragment key={row}>
            {/* Row header */}
            <div className="sticky left-0 z-10 h-7 flex items-center justify-center text-[11px] font-medium text-zinc-400 bg-zinc-900 border-r border-b border-zinc-800 select-none min-w-[40px]">
              {row}
            </div>

            {/* Cell columns */}
            {COLUMNS.map((col) => {
              const cellId = getCellId(col, row);
              const cellData = cells[cellId] ?? null;
              const lock = cellLocks[cellId] ?? null;
              const isSelected = selectedCell === cellId;

              return (
                <Cell
                  key={cellId}
                  cellId={cellId}
                  cellData={cellData}
                  isSelected={isSelected}
                  lock={lock}
                  onSelect={onSelectCell}
                  onValueChange={onCellValueChange}
                  onNavigate={handleNavigate}
                />
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
