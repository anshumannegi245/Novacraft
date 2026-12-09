import React, { useState } from 'react';
import { ImagePlus, Layers, Sparkles, Upload, X } from 'lucide-react';
import { designsApi } from '../api/client';
import useRoomStore from '../store/useRoomStore';

export default function ImportBlueprintModal({ isOpen, onClose }) {
  const [mode, setMode] = useState('trace'); // 'trace' | 'ai'
  const [previewUrl, setPreviewUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [mimeType, setMimeType] = useState('image/png');
  const [aspectRatio, setAspectRatio] = useState(1.25);
  const [opacity, setOpacity] = useState(0.45);
  const [scale, setScale] = useState(1.0);
  const [hint, setHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const viewMode = useRoomStore((s) => s.viewMode);
  const setViewMode = useRoomStore((s) => s.setViewMode);
  const setBlueprintOverlay = useRoomStore((s) => s.setBlueprintOverlay);
  const loadDesign = useRoomStore((s) => s.loadDesign);
  const showToast = useRoomStore((s) => s.showToast);

  if (!isOpen) return null;

  const handleFile = (file) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      setError('Please upload a JPG or PNG image.');
      return;
    }
    setError('');
    setFileName(file.name);
    setMimeType(file.type);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setPreviewUrl(dataUrl);
      const img = new window.Image();
      img.onload = () => {
        if (img.naturalWidth && img.naturalHeight) {
          setAspectRatio(Number((img.naturalWidth / img.naturalHeight).toFixed(2)));
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleApplyTrace = () => {
    if (!previewUrl) {
      setError('Please select a floor plan or room image first.');
      return;
    }
    setBlueprintOverlay({
      dataUrl: previewUrl,
      opacity,
      scale,
      x: 0,
      z: 0,
      locked: false,
    });
    if (viewMode === '3d') {
      setViewMode('split');
    }
    showToast('Blueprint overlay placed on 2D grid!');
    onClose();
  };

  const handleAiGenerate = async () => {
    if (!previewUrl) {
      setError('Please select a room photo or floor plan image first.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await designsApi.generateFromImage({
        imageBase64: previewUrl,
        mimeType,
        fileName,
        hint,
        aspectRatio,
      });
      loadDesign(res.data.design, true);
      showToast(
        res.data.source === 'gemini'
          ? 'AI generated 3D/2D room from your image!'
          : 'Generated room layout from image!'
      );
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Could not reach server to analyze image. Try Blueprint Trace mode instead.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Import Room / Blueprint</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload a JPG or PNG floor plan or room photo to trace or auto-generate in 3D.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Upload Dropzone */}
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-stone-50/70 p-4 text-center transition hover:border-emerald-400 hover:bg-emerald-50/20"
        >
          <input
            type="file"
            accept="image/png,image/jpeg,image/jpg"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          {previewUrl ? (
            <div className="w-full space-y-2">
              <img
                src={previewUrl}
                alt="Uploaded blueprint preview"
                className="mx-auto max-h-40 rounded-lg border border-slate-200 object-contain"
              />
              <p className="text-[11px] font-medium text-slate-600">
                {fileName} · Click or drop to replace
              </p>
            </div>
          ) : (
            <div className="py-4">
              <Upload className="mx-auto h-7 w-7 text-emerald-600" />
              <p className="mt-2 text-xs font-semibold text-slate-700">
                Click to upload or drag &amp; drop JPG / PNG
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Floor plan sketches, architectural blueprints, or room photos
              </p>
            </div>
          )}
        </label>

        {/* Mode Selector */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode('trace')}
            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
              mode === 'trace'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-stone-50'
            }`}
          >
            <Layers className="h-4 w-4" />
            Mode 1: Blueprint Trace
          </button>
          <button
            type="button"
            onClick={() => setMode('ai')}
            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
              mode === 'ai'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-stone-50'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Mode 2: AI Auto-Generate
          </button>
        </div>

        {/* Mode Options */}
        {mode === 'trace' ? (
          <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-stone-50/70 p-3.5 text-xs">
            <div>
              <div className="flex justify-between">
                <span className="font-medium text-slate-700">Overlay Opacity</span>
                <span className="font-semibold text-slate-900">{Math.round(opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.05}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="mt-1 w-full accent-emerald-600"
              />
            </div>
            <div>
              <div className="flex justify-between">
                <span className="font-medium text-slate-700">Initial Scale</span>
                <span className="font-semibold text-slate-900">{scale.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.5}
                step={0.05}
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="mt-1 w-full accent-emerald-600"
              />
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-stone-50/70 p-3.5 text-xs">
            <label className="font-semibold text-slate-700">
              Room Hint (optional, improves accuracy)
            </label>
            <input
              type="text"
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              placeholder="e.g. Modern Living Room, Master Bedroom, Home Office"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          {mode === 'trace' ? (
            <button
              type="button"
              onClick={handleApplyTrace}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              Place on 2D Grid
            </button>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={handleAiGenerate}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {loading ? 'Analyzing Image...' : 'Auto-Generate Room'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
