'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

interface SaveIndicatorProps {
  status: 'saved' | 'saving' | 'error';
}

export function SaveIndicator({ status }: SaveIndicatorProps) {
  return (
    <div className="flex items-center gap-1.5 text-xs font-medium">
      {status === 'saving' && (
        <>
          <Loader2 className="w-3.5 h-3.5 text-zinc-500 animate-spin" />
          <span className="text-zinc-500">Saving</span>
        </>
      )}
      {status === 'saved' && (
        <div className="flex items-center gap-1.5 text-zinc-500">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span>Saved</span>
        </div>
      )}
      {status === 'error' && (
        <span className="text-red-500">Error saving</span>
      )}
    </div>
  );
}
