import React from 'react';
import { Copy, RotateCw, Trash2, X } from 'lucide-react';
import useRoomStore from '../store/useRoomStore';
import { COLOR_SWATCHES } from '../data/fallbackData';

export default function RightInspector() {
  const items = useRoomStore((s) => s.items);
  const selectedItemId = useRoomStore((s) => s.selectedItemId);
  const setSelectedItemId = useRoomStore((s) => s.setSelectedItemId);
  const updateItem = useRoomStore((s) => s.updateItem);
  const duplicateItem = useRoomStore((s) => s.duplicateItem);
  const deleteItem = useRoomStore((s) => s.deleteItem);

  const selectedItem = items.find((i) => i.instanceId === selectedItemId);
  if (!selectedItem) return null;

  const handleQuickRotate = () => {
    const nextRot = (Math.round(selectedItem.rotation / 90) * 90 + 90) % 360;
    updateItem(selectedItem.instanceId, { rotation: nextRot });
  };

  return (
    <aside className="flex h-full w-68 shrink-0 flex-col border-l border-slate-200 bg-white">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Inspector</h2>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{selectedItem.name}</p>
        </div>
        <button
          onClick={() => setSelectedItemId(null)}
          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          title="Deselect"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {/* Dimensions & Price */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-stone-50 p-2.5 text-xs">
          <div>
            <span className="text-slate-400">Size (W×D×H)</span>
            <p className="mt-0.5 font-semibold text-slate-800">
              {selectedItem.dimensions.w}×{selectedItem.dimensions.d}×{selectedItem.dimensions.h}m
            </p>
          </div>
          <div>
            <span className="text-slate-400">Price</span>
            <p className="mt-0.5 font-semibold text-emerald-700">
              ₹{Number(selectedItem.price).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Color Picker */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">Color</label>
            <span className="font-mono text-[11px] uppercase text-slate-400">
              {selectedItem.color}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                onClick={() => updateItem(selectedItem.instanceId, { color: hex })}
                className={`h-6 w-6 rounded-full border transition ${
                  selectedItem.color.toLowerCase() === hex.toLowerCase()
                    ? 'scale-110 border-emerald-600 ring-2 ring-emerald-200'
                    : 'border-slate-300'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <input
              type="color"
              value={selectedItem.color}
              onChange={(e) => updateItem(selectedItem.instanceId, { color: e.target.value })}
              className="h-6 w-7 cursor-pointer rounded border border-slate-300 p-0"
              title="Custom hex color"
            />
          </div>
        </div>

        <div className="h-px bg-slate-200" />

        {/* Rotation */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">Rotation</label>
            <span className="text-xs font-semibold text-slate-900">{selectedItem.rotation}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={359}
            step={1}
            value={selectedItem.rotation}
            onChange={(e) =>
              updateItem(selectedItem.instanceId, { rotation: Number(e.target.value) }, false)
            }
            onMouseUp={() => updateItem(selectedItem.instanceId, {})}
            onTouchEnd={() => updateItem(selectedItem.instanceId, {})}
            className="w-full accent-emerald-600"
          />
          <button
            onClick={handleQuickRotate}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-stone-50 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <RotateCw className="h-3.5 w-3.5" />
            Rotate +90°
          </button>
        </div>

        <div className="h-px bg-slate-200" />

        {/* Position X / Z */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-700">Position (meters)</label>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[11px] text-slate-500">X (Left/Right)</span>
              <input
                type="number"
                step={0.1}
                value={selectedItem.x}
                onChange={(e) =>
                  updateItem(selectedItem.instanceId, { x: Number(e.target.value) || 0 })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <span className="text-[11px] text-slate-500">Z (Back/Front)</span>
              <input
                type="number"
                step={0.1}
                value={selectedItem.z}
                onChange={(e) =>
                  updateItem(selectedItem.instanceId, { z: Number(e.target.value) || 0 })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="grid grid-cols-2 gap-2 border-t border-slate-200 p-3">
        <button
          onClick={() => duplicateItem(selectedItem.instanceId)}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Copy className="h-3.5 w-3.5" />
          Duplicate
        </button>
        <button
          onClick={() => deleteItem(selectedItem.instanceId)}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </button>
      </div>
    </aside>
  );
}
