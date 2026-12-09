import React from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Columns2,
  Download,
  FileText,
  FolderOpen,
  ImagePlus,
  LogOut,
  Moon,
  Redo2,
  Save,
  Share2,
  Square,
  Sun,
  Undo2,
  User,
} from 'lucide-react';
import useRoomStore from '../store/useRoomStore';

export default function TopBar({
  onExportPng,
  onDownloadPdf,
  onOpenImportBlueprint,
  onSaveDesign,
  onShareDesign,
  onOpenAuth,
  onOpenSavedDesigns,
  onLogout,
  isSaving,
}) {
  const projectTitle = useRoomStore((s) => s.projectTitle);
  const setProjectTitle = useRoomStore((s) => s.setProjectTitle);
  const viewMode = useRoomStore((s) => s.viewMode);
  const setViewMode = useRoomStore((s) => s.setViewMode);
  const lightingMode = useRoomStore((s) => s.lightingMode);
  const toggleLightingMode = useRoomStore((s) => s.toggleLightingMode);
  const undo = useRoomStore((s) => s.undo);
  const redo = useRoomStore((s) => s.redo);
  const historyIndex = useRoomStore((s) => s.historyIndex);
  const historyLength = useRoomStore((s) => s.history.length);
  const rooms = useRoomStore((s) => s.rooms);
  const items = useRoomStore((s) => s.items);
  const user = useRoomStore((s) => s.user);

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < historyLength - 1;

  const totalCost = items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  const roomArea = Math.max(
    0.1,
    rooms.reduce((sum, r) => sum + r.width * r.length, 0)
  );
  const usedArea = items
    .filter((i) => i.type !== 'rug')
    .reduce((sum, item) => sum + item.dimensions.w * item.dimensions.d, 0);
  const spaceUsedPct = Math.min(100, Math.round((usedArea / roomArea) * 100));

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3">
      {/* Left: Logo + Editable Title */}
      <div className="flex min-w-0 items-center gap-2">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-1.5 transition hover:opacity-80"
          title="Back to Home"
        >
          <img src="/novacraft-logo.png" alt="NovaCraft" className="h-7 w-7 shrink-0 object-contain" />
          <span className="hidden text-sm font-bold tracking-tight text-slate-900 sm:inline">
            Nova<span className="text-emerald-700">Craft</span>
          </span>
        </Link>

        <div className="h-5 w-px shrink-0 bg-slate-200" />

        <input
          type="text"
          value={projectTitle}
          onChange={(e) => setProjectTitle(e.target.value)}
          aria-label="Project title"
          className="w-28 min-w-0 truncate rounded-md border border-transparent px-1.5 py-1 text-xs font-medium text-slate-800 transition hover:border-slate-200 focus:border-emerald-500 focus:bg-stone-50 focus:outline-none xl:w-40 xl:text-sm"
          placeholder="Untitled Room"
        />
      </div>

      {/* Center: View Toggle, Undo/Redo, Lighting, Live HUD */}
      <div className="flex shrink-0 items-center gap-1.5">
        {/* 2D / Split / 3D Toggle */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-stone-100 p-0.5">
          <button
            onClick={() => setViewMode('2d')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
              viewMode === '2d'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Square className="h-3.5 w-3.5" />
            2D
          </button>
          <button
            onClick={() => setViewMode('split')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
              viewMode === 'split'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Side-by-side 2D & 3D Split View"
          >
            <Columns2 className="h-3.5 w-3.5" />
            Split
          </button>
          <button
            onClick={() => setViewMode('3d')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
              viewMode === '3d'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            3D
          </button>
        </div>

        {/* Undo / Redo */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-white">
          <button
            onClick={undo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="rounded-l-lg p-1.5 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <div className="h-4 w-px bg-slate-200" />
          <button
            onClick={redo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            className="rounded-r-lg p-1.5 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Day / Night 3D Lighting Toggle */}
        <button
          onClick={toggleLightingMode}
          title="Toggle Day / Night 3D lighting"
          className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium whitespace-nowrap transition ${
            lightingMode === 'night'
              ? 'border-slate-700 bg-slate-900 text-amber-300'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {lightingMode === 'night' ? (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Night</span>
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-500" />
              <span className="hidden md:inline">Day</span>
            </>
          )}
        </button>

        {/* Live HUD */}
        <div className="hidden items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-stone-50 px-2.5 py-1 text-xs lg:flex">
          <span className="font-semibold text-emerald-700">
            ₹{totalCost.toLocaleString('en-IN')}
          </span>
          <div className="h-3.5 w-px bg-slate-300" />
          <span
            className={`font-semibold ${
              spaceUsedPct > 80 ? 'text-amber-600' : 'text-slate-700'
            }`}
            title="Floor Space Used"
          >
            {spaceUsedPct}% used
          </span>
        </div>
      </div>

      {/* Right: Import, Export, Save, Share, Auth */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          onClick={onOpenImportBlueprint}
          title="Import Room / Blueprint Image"
          className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <ImagePlus className="h-3.5 w-3.5 text-emerald-600" />
          <span className="hidden xl:inline">Blueprint</span>
        </button>

        <button
          onClick={onDownloadPdf}
          title="Download 3D Snapshot & Budget PDF"
          className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
        >
          <FileText className="h-3.5 w-3.5" />
          <span className="hidden md:inline">PDF</span>
        </button>

        <button
          onClick={onExportPng}
          title="Export current view as PNG"
          className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">PNG</span>
        </button>

        <button
          onClick={onShareDesign}
          title="Share design link"
          className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Share</span>
        </button>

        <button
          onClick={onSaveDesign}
          disabled={isSaving}
          className="flex items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{isSaving ? 'Saving...' : 'Save'}</span>
        </button>

        <div className="h-5 w-px bg-slate-200" />

        {user ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={onOpenSavedDesigns}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-stone-50 px-2 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              title={`Signed in as ${user.name} — Click to view saved designs`}
            >
              <FolderOpen className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span className="max-w-[76px] truncate">{user.name}</span>
            </button>
            <button
              onClick={onLogout}
              title="Sign out"
              className="shrink-0 rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={onOpenAuth}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <User className="h-3.5 w-3.5 text-slate-500" />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
}
