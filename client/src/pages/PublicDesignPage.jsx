import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Box, Copy, Moon, Square, Sun } from 'lucide-react';
import { designsApi } from '../api/client';
import useRoomStore from '../store/useRoomStore';
import Canvas2D from '../components/Canvas2D';
import Canvas3D from '../components/Canvas3D';

export default function PublicDesignPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [designData, setDesignData] = useState(null);

  const viewMode = useRoomStore((s) => s.viewMode);
  const setViewMode = useRoomStore((s) => s.setViewMode);
  const lightingMode = useRoomStore((s) => s.lightingMode);
  const toggleLightingMode = useRoomStore((s) => s.toggleLightingMode);
  const loadDesign = useRoomStore((s) => s.loadDesign);

  useEffect(() => {
    let active = true;
    setLoading(true);
    designsApi
      .getPublic(id)
      .then((res) => {
        if (!active) return;
        setDesignData(res.data);
        loadDesign(res.data, true);
      })
      .catch(() => {
        if (active) setError('This shared design could not be found or is private.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, loadDesign]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-stone-50 text-sm text-slate-500">
        Loading shared RoomCraft design...
      </div>
    );
  }

  if (error || !designData) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-stone-50 p-6 text-center">
        <p className="text-sm font-medium text-slate-700">{error}</p>
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Open RoomCraft Studio
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-stone-50">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Box className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-900">{designData.title}</h1>
            <p className="text-[11px] text-slate-500">
              Read-only shared view · {designData.room?.width}m × {designData.room?.length}m · ₹
              {(designData.totalCost || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center rounded-lg border border-slate-200 bg-stone-100 p-0.5">
            <button
              onClick={() => setViewMode('2d')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
                viewMode === '2d' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Square className="h-3.5 w-3.5" />
              2D Plan
            </button>
            <button
              onClick={() => setViewMode('3d')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
                viewMode === '3d' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D View
            </button>
          </div>

          <button
            onClick={toggleLightingMode}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
              lightingMode === 'night'
                ? 'border-slate-700 bg-slate-900 text-amber-300'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            {lightingMode === 'night' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5 text-amber-500" />}
            {lightingMode === 'night' ? 'Night' : 'Day'}
          </button>

          <button
            onClick={() => {
              loadDesign(designData, true);
              navigate('/studio');
            }}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Copy className="h-3.5 w-3.5" />
            Remix in Studio
          </button>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-hidden">
        {viewMode === '2d' ? <Canvas2D readOnly /> : <Canvas3D readOnly />}
      </main>
    </div>
  );
}
