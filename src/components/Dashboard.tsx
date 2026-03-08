'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Loader2 } from 'lucide-react';
import { useAuthContext } from './AuthProvider';
import { createDocument, getDocuments } from '@/lib/firebase/firestore';
import type { DocumentState } from '@/types';

export function Dashboard() {
  const { user } = useAuthContext();
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentState[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    async function loadDocuments() {
      try {
        const docs = await getDocuments();
        setDocuments(docs);
      } finally {
        setLoading(false);
      }
    }
    loadDocuments();
  }, []);

  const handleCreateDocument = async () => {
    if (!user || creating) return;
    setCreating(true);
    try {
      const docId = await createDocument('Untitled Spreadsheet', user.uid);
      router.push(`/${docId}`);
    } catch {
      setCreating(false);
    }
  };

  const formatDate = (timestamp: number): string => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans">
      <header className="border-b border-zinc-800/80 bg-[#09090b]">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-zinc-100" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="square" strokeLinejoin="miter" d="M3 3h18v18H3zM3 9h18M9 3v18" />
            </svg>
            <span className="text-sm font-medium tracking-tight">TrackSheet</span>
          </div>
          <div className="flex items-center gap-3">
            {user && (
              <div
                className="w-6 h-6 rounded-sm flex items-center justify-center text-[10px] font-medium text-white shadow-sm"
                style={{ backgroundColor: user.color }}
              >
                {user.displayName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-medium tracking-tight">Recent</h2>
          <button
            onClick={handleCreateDocument}
            disabled={creating}
            className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 hover:bg-white text-zinc-900 rounded-md text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer active:scale-[0.98]"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            New
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-5 h-5 text-zinc-600 animate-spin" />
          </div>
        ) : documents.length === 0 ? (
          <div className="pt-24 pb-8 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-zinc-900 border border-zinc-800 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-5 h-5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="square" strokeLinejoin="miter" d="M3 3h18v18H3zM3 9h18M9 3v18" />
              </svg>
            </div>
            <p className="text-zinc-500 text-sm mb-4">No spreadsheets yet.</p>
            <button
              onClick={handleCreateDocument}
              className="text-sm font-medium text-zinc-100 hover:text-white border border-zinc-800 hover:border-zinc-700 bg-zinc-900 px-4 py-1.5 rounded-md transition-colors"
            >
              Create one
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {documents.map((doc) => (
              <button
                key={doc.id}
                onClick={() => router.push(`/${doc.id}`)}
                className="group flex flex-col text-left bg-zinc-900/50 border border-zinc-800/60 hover:border-zinc-700/80 hover:bg-zinc-900 rounded-lg transition-colors cursor-pointer overflow-hidden p-4"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-md bg-zinc-800 flex items-center justify-center border border-zinc-700/50 group-hover:border-zinc-600 transition-colors">
                    <svg className="w-4 h-4 text-zinc-400 group-hover:text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="square" strokeLinejoin="miter" d="M3 3h18v18H3zM3 9h18M9 3v18" />
                    </svg>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-zinc-200 mb-1 truncate">{doc.title}</h3>
                  <p className="text-xs text-zinc-500">
                    {formatDate(doc.createdAt)} &middot; {Object.keys(doc.cells).length} cells
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
