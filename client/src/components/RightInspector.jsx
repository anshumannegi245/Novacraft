import React from 'react';
import { AlertTriangle, Copy, RotateCw, Trash2, X } from 'lucide-react';
import useRoomStore, { getCollidingItemIds } from '../store/useRoomStore';
import { COLOR_SWATCHES, FLOOR_MATERIAL_DEFAULTS } from '../data/fallbackData';

const MATERIAL_FINISHES = [
  { id: 'wood', label: 'Wood' },
  { id: 'fabric', label: 'Fabric' },
  { id: 'marble', label: 'Marble' },
  { id: 'matte', label: 'Matte' },
];

const FLOOR_MATERIALS = [
  ...Object.entries(FLOOR_MATERIAL_DEFAULTS).map(([id, info]) => ({
    id,
    label: info.label,
    defaultColor: info.defaultColor,
  })),
  { id: 'marble', label: 'Marble', defaultColor: '#f1f5f9' },
  { id: 'matte', label: 'Matte', defaultColor: '#cbd5e1' },
];

export default function RightInspector() {
  const items = useRoomStore((s) => s.items);
  const rooms = useRoomStore((s) => s.rooms);
  const selectedTarget = useRoomStore((s) => s.selectedTarget);
  const setSelectedTarget = useRoomStore((s) => s.setSelectedTarget);
  const updateItem = useRoomStore((s) => s.updateItem);
  const updateRoomById = useRoomStore((s) => s.updateRoomById);
  const duplicateItem = useRoomStore((s) => s.duplicateItem);
  const deleteItem = useRoomStore((s) => s.deleteItem);

  if (!selectedTarget) return null;

  const collidingIds = getCollidingItemIds(items);

  // 1. Furniture Item Inspector
  if (selectedTarget.kind === 'item') {
    const selectedItem = items.find((i) => i.instanceId === selectedTarget.id);
    if (!selectedItem) return null;
    const isColliding = collidingIds.has(selectedItem.instanceId);

    const handleQuickRotate = () => {
      const nextRot = (Math.round(selectedItem.rotation / 90) * 90 + 90) % 360;
      updateItem(selectedItem.instanceId, { rotation: nextRot });
    };

    return (
      <aside className="absolute right-4 top-4 z-20 flex max-h-[calc(100%-2rem)] w-72 flex-col rounded-2xl border border-slate-200 bg-white/95 shadow-xl backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
              Object Inspector
            </h2>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">{selectedItem.name}</p>
          </div>
          <button
            onClick={() => setSelectedTarget(null)}
            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            title="Close inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {isColliding && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
              <span>Overlapping another item!</span>
            </div>
          )}

          {/* Price & Current Size */}
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-stone-50 p-2.5 text-xs">
            <div>
              <span className="text-slate-400">Size (W×D×H)</span>
              <p className="mt-0.5 font-semibold text-slate-800">
                {selectedItem.dimensions.w.toFixed(2)}×{selectedItem.dimensions.d.toFixed(2)}×
                {selectedItem.dimensions.h.toFixed(2)}m
              </p>
            </div>
            <div>
              <span className="text-slate-400">Price</span>
              <p className="mt-0.5 font-semibold text-emerald-700">
                ₹{Number(selectedItem.price).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {/* Color Swatches */}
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

          {/* Material Finish */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Material Finish</label>
            <div className="grid grid-cols-4 gap-1">
              {MATERIAL_FINISHES.map((fin) => (
                <button
                  key={fin.id}
                  onClick={() => updateItem(selectedItem.instanceId, { finish: fin.id })}
                  className={`rounded-lg border py-1.5 text-[11px] font-medium transition ${
                    (selectedItem.finish || 'matte') === fin.id
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-stone-50'
                  }`}
                >
                  {fin.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-slate-200" />

          {/* Custom Width / Depth Scaling */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-slate-700">Custom Scaling (meters)</label>
            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">Width (W)</span>
                <span className="font-semibold text-slate-800">
                  {selectedItem.dimensions.w.toFixed(2)} m
                </span>
              </div>
              <input
                type="range"
                min={0.25}
                max={4.5}
                step={0.05}
                value={selectedItem.dimensions.w}
                onChange={(e) =>
                  updateItem(
                    selectedItem.instanceId,
                    { dimensions: { w: Number(e.target.value) } },
                    false
                  )
                }
                onMouseUp={() => updateItem(selectedItem.instanceId, {})}
                onTouchEnd={() => updateItem(selectedItem.instanceId, {})}
                className="mt-1 w-full accent-emerald-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">Depth (D)</span>
                <span className="font-semibold text-slate-800">
                  {selectedItem.dimensions.d.toFixed(2)} m
                </span>
              </div>
              <input
                type="range"
                min={0.25}
                max={4.5}
                step={0.05}
                value={selectedItem.dimensions.d}
                onChange={(e) =>
                  updateItem(
                    selectedItem.instanceId,
                    { dimensions: { d: Number(e.target.value) } },
                    false
                  )
                }
                onMouseUp={() => updateItem(selectedItem.instanceId, {})}
                onTouchEnd={() => updateItem(selectedItem.instanceId, {})}
                className="mt-1 w-full accent-emerald-600"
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

          {/* Position X / Z */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[11px] text-slate-500">X (m)</span>
              <input
                type="number"
                step={0.1}
                value={selectedItem.x}
                onChange={(e) =>
                  updateItem(selectedItem.instanceId, { x: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded-lg border border-slate-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <span className="text-[11px] text-slate-500">Z (m)</span>
              <input
                type="number"
                step={0.1}
                value={selectedItem.z}
                onChange={(e) =>
                  updateItem(selectedItem.instanceId, { z: Number(e.target.value) || 0 })
                }
                className="mt-0.5 w-full rounded-lg border border-slate-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-slate-200 p-3">
          <button
            onClick={() => duplicateItem(selectedItem.instanceId)}
            title="Duplicate (Ctrl+D)"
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

  // 2. Wall or Floor Inspector
  const targetRoom = rooms.find((r) => r.id === selectedTarget.roomId) || rooms[0];
  const isWall = selectedTarget.kind === 'wall';

  return (
    <aside className="absolute right-4 top-4 z-20 flex max-h-[calc(100%-2rem)] w-72 flex-col rounded-2xl border border-slate-200 bg-white/95 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div>
          <h2 className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
            {isWall ? 'Wall Inspector' : 'Floor Inspector'}
          </h2>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{targetRoom.name}</p>
        </div>
        <button
          onClick={() => setSelectedTarget(null)}
          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 overflow-y-auto p-4">
        {isWall ? (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Wall Color</label>
                <span className="font-mono text-[11px] uppercase text-slate-400">
                  {targetRoom.wallColor}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['#f5f5f4', '#ffffff', '#e2e8f0', '#fef3c7', '#d1fae5', '#cbd5e1', '#334155'].map(
                  (hex) => (
                    <button
                      key={hex}
                      onClick={() => updateRoomById(targetRoom.id, { wallColor: hex })}
                      className={`h-6 w-6 rounded-full border transition ${
                        targetRoom.wallColor?.toLowerCase() === hex.toLowerCase()
                          ? 'scale-110 border-emerald-600 ring-2 ring-emerald-200'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  )
                )}
                <input
                  type="color"
                  value={targetRoom.wallColor || '#f5f5f4'}
                  onChange={(e) => updateRoomById(targetRoom.id, { wallColor: e.target.value })}
                  className="h-6 w-7 cursor-pointer rounded border border-slate-300 p-0"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Wall Material Finish</label>
              <div className="grid grid-cols-4 gap-1">
                {MATERIAL_FINISHES.map((fin) => (
                  <button
                    key={fin.id}
                    onClick={() => updateRoomById(targetRoom.id, { wallFinish: fin.id })}
                    className={`rounded-lg border py-1.5 text-[11px] font-medium transition ${
                      (targetRoom.wallFinish || 'matte') === fin.id
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-stone-50'
                    }`}
                  >
                    {fin.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label className="font-semibold text-slate-700">Wall Height</label>
                <span className="font-semibold text-slate-900">
                  {targetRoom.wallHeight.toFixed(1)} m
                </span>
              </div>
              <input
                type="range"
                min={2.2}
                max={4.5}
                step={0.1}
                value={targetRoom.wallHeight}
                onChange={(e) =>
                  updateRoomById(targetRoom.id, { wallHeight: Number(e.target.value) }, false)
                }
                onMouseUp={() => updateRoomById(targetRoom.id, {})}
                onTouchEnd={() => updateRoomById(targetRoom.id, {})}
                className="mt-1 w-full accent-emerald-600"
              />
            </div>
          </>
        ) : (
          <>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Floor Material Finish</label>
              <div className="grid grid-cols-3 gap-1.5">
                {FLOOR_MATERIALS.map((mat) => (
                  <button
                    key={mat.id}
                    onClick={() =>
                      updateRoomById(targetRoom.id, {
                        floorType: mat.id,
                        floorColor: mat.defaultColor,
                      })
                    }
                    className={`rounded-lg border py-1.5 text-[11px] font-medium transition ${
                      targetRoom.floorType === mat.id
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-stone-50'
                    }`}
                  >
                    {mat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Floor Color</label>
                <span className="font-mono text-[11px] uppercase text-slate-400">
                  {targetRoom.floorColor}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['#d6b892', '#cfa97e', '#e2e8f0', '#cbd5e1', '#94a3b8', '#f1f5f9', '#475569'].map(
                  (hex) => (
                    <button
                      key={hex}
                      onClick={() => updateRoomById(targetRoom.id, { floorColor: hex })}
                      className={`h-6 w-6 rounded-full border transition ${
                        targetRoom.floorColor?.toLowerCase() === hex.toLowerCase()
                          ? 'scale-110 border-emerald-600 ring-2 ring-emerald-200'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  )
                )}
                <input
                  type="color"
                  value={targetRoom.floorColor || '#d6b892'}
                  onChange={(e) => updateRoomById(targetRoom.id, { floorColor: e.target.value })}
                  className="h-6 w-7 cursor-pointer rounded border border-slate-300 p-0"
                />
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
