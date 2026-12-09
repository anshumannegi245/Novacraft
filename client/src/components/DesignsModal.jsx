import React, { useEffect, useState } from 'react';
import { ExternalLink, Globe, Lock, Trash2, X } from 'lucide-react';
import { designsApi } from '../api/client';
import useRoomStore from '../store/useRoomStore';

export default function DesignsModal({ isOpen, onClose }) {
  const [loading, setLoading] = useState(false);
  const savedDesigns = useRoomStore((s) => s.savedDesigns);
  const setSavedDesigns = useRoomStore((s) => s.setSavedDesigns);
  const loadDesign = useRoomStore((s) => s.loadDesign);
  const showToast = useRoomStore((s) => s.showToast);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    designsApi
      .getAll()
      .then((res) => setSavedDesigns(res.data))
      .catch(() => showToast('Failed to load saved designs', 'error'))
      .finally(() => setLoading(false));
  }, [isOpen, setSavedDesigns, showToast]);

  if (!isOpen) return null;

  const handleCopyShareLink = async (design) => {
    try {
      if (!design.isPublic) {
        const updated = await designsApi.update(design._id, { isPublic: true });
        setSavedDesigns(savedDesigns.map((d) => (d._id === design._id ? updated.data : d)));
      }
      const url = `${window.location.origin}/share/${design._id}`;
      await navigator.clipboard.writeText(url);
      showToast('Shareable link copied to clipboard!');
    } catch {
      showToast('Could not generate share link', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await designsApi.remove(id);
      setSavedDesigns(savedDesigns.filter((d) => d._id !== id));
      showToast('Design deleted');
    } catch {
      showToast('Failed to delete design', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">My Saved Designs</h2>
            <p className="text-xs text-slate-500">Load, share, or manage your cloud rooms.</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-6">
          {loading ? (
            <p className="py-10 text-center text-xs text-slate-400">Loading your designs...</p>
          ) : savedDesigns.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              No saved designs yet. Click Save in the top bar to store your current room!
            </p>
          ) : (
            savedDesigns.map((design) => (
              <div
                key={design._id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-stone-50/60 p-3.5 transition hover:border-emerald-300"
              >
                <div className="min-w-0 pr-3">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-slate-900">
                      {design.title}
                    </h3>
                    {design.isPublic ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                        <Globe className="h-2.5 w-2.5" /> Public
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        <Lock className="h-2.5 w-2.5" /> Private
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {design.room?.width}m × {design.room?.length}m · {design.items?.length || 0}{' '}
                    items · ₹{(design.totalCost || 0).toLocaleString('en-IN')}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    onClick={() => {
                      loadDesign(design, false);
                      showToast(`Loaded "${design.title}"`);
                      onClose();
                    }}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    Open
                  </button>
                  <button
                    onClick={() => handleCopyShareLink(design)}
                    title="Copy public share link"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(design._id)}
                    title="Delete design"
                    className="rounded-lg border border-red-200 bg-white p-1.5 text-red-500 transition hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
