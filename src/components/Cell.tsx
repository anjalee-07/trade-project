'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { CellData, CellLock } from '@/types';

interface CellProps {
  cellId: string;
  cellData: CellData | null;
  isSelected: boolean;
  lock: CellLock | null;
  onSelect: (cellId: string) => void;
  onValueChange: (cellId: string, value: string) => void;
  onNavigate: (direction: 'up' | 'down' | 'left' | 'right') => void;
}

export function Cell({
  cellId,
  cellData,
  isSelected,
  lock,
  onSelect,
  onValueChange,
  onNavigate,
}: CellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const isLocked = lock !== null;
  const displayValue = cellData?.value ?? '';
  const rawValue = cellData?.raw ?? '';

  useEffect(() => {
    if (isSelected && isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isSelected, isEditing]);

  const handleClick = useCallback(() => {
    if (!isLocked) onSelect(cellId);
  }, [cellId, isLocked, onSelect]);

  const handleDoubleClick = useCallback(() => {
    if (isLocked) return;
    setIsEditing(true);
    setEditValue(rawValue);
  }, [isLocked, rawValue]);

  const handleBlur = useCallback(() => {
    if (isEditing) {
      onValueChange(cellId, editValue);
      setIsEditing(false);
    }
  }, [cellId, editValue, isEditing, onValueChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        onValueChange(cellId, editValue);
        setIsEditing(false);
        onNavigate('down');
      } else if (e.key === 'Escape') {
        setIsEditing(false);
        setEditValue(rawValue);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        onValueChange(cellId, editValue);
        setIsEditing(false);
        onNavigate('right');
      }
    },
    [cellId, editValue, rawValue, onValueChange, onNavigate]
  );

  const handleCellKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (isEditing || isLocked) return;

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        onNavigate('up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onNavigate('down');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onNavigate('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNavigate('right');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        setIsEditing(true);
        setEditValue(rawValue);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        onValueChange(cellId, '');
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        setIsEditing(true);
        setEditValue(e.key);
      }
    },
    [isEditing, isLocked, rawValue, cellId, onNavigate, onValueChange]
  );

  const isBold = cellData?.format?.bold ?? false;
  const isItalic = cellData?.format?.italic ?? false;
  const textColor = cellData?.format?.color;

  return (
    <div
      className={`relative group border-r border-b border-zinc-800 h-7 min-w-[96px] outline-none bg-[#09090b]
        ${isSelected ? 'z-10' : ''}
        ${isLocked ? 'cursor-not-allowed bg-zinc-900/40' : 'cursor-cell'}
      `}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleCellKeyDown}
      tabIndex={isSelected ? 0 : -1}
      role="gridcell"
      aria-label={`Cell ${cellId}`}
      style={{
        boxShadow: isSelected
          ? 'inset 0 0 0 1.5px #fff'
          : isLocked
          ? `inset 0 0 0 1.5px ${lock.color}`
          : 'none',
      }}
    >
      {isEditing && !isLocked ? (
        <input
          ref={inputRef}
          type="text"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="w-full h-full px-1.5 bg-white text-black text-[13px] outline-none border-none font-mono"
          style={{
            fontWeight: isBold ? 600 : 400,
            fontStyle: isItalic ? 'italic' : 'normal',
          }}
        />
      ) : (
        <div
          className="w-full h-full px-1.5 flex items-center text-[13px] text-zinc-300 truncate select-none"
          style={{
            fontWeight: isBold ? 600 : 400,
            fontStyle: isItalic ? 'italic' : 'normal',
            color: textColor || undefined,
          }}
        >
          {displayValue}
        </div>
      )}

      {/* Sharp minimal lock tooltip */}
      {isLocked && (
        <div
          className="absolute -top-6 left-0 px-1.5 py-0.5 text-[10px] text-zinc-900 font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-50 shadow-sm"
          style={{ backgroundColor: lock.color }}
        >
          {lock.displayName}
          <div
            className="absolute -bottom-1 left-2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent"
            style={{ borderTopColor: lock.color }}
          />
        </div>
      )}
    </div>
  );
}
