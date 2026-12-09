import React, { useMemo, useState } from 'react';
import { Building2, LayoutTemplate, Plus, Search, Sliders, Sofa, Trash2 } from 'lucide-react';
import useRoomStore from '../store/useRoomStore';
import { COLOR_SWATCHES, FLOOR_MATERIAL_DEFAULTS, HOUSE_PRESETS } from '../data/fallbackData';

const CATEGORIES = ['All', 'Living', 'Bedroom', 'Workspace', 'Decor', 'Lighting'];

export default function LeftSidebar() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const activeLeftTab = useRoomStore((s) => s.activeLeftTab);
  const setActiveLeftTab = useRoomStore((s) => s.setActiveLeftTab);
  const catalog = useRoomStore((s) => s.catalog);
  const templates = useRoomStore((s) => s.templates);
  const rooms = useRoomStore((s) => s.rooms);
  const activeRoomId = useRoomStore((s) => s.activeRoomId);
  const room = useRoomStore((s) => s.room);
  const addItem = useRoomStore((s) => s.addItem);
  const loadDesign = useRoomStore((s) => s.loadDesign);
  const selectRoom = useRoomStore((s) => s.selectRoom);
  const addConnectedRoom = useRoomStore((s) => s.addConnectedRoom);
  const removeRoom = useRoomStore((s) => s.removeRoom);
  const updateRoom = useRoomStore((s) => s.updateRoom);
  const resetRoom = useRoomStore((s) => s.resetRoom);
  const showToast = useRoomStore((s) => s.showToast);

  const filteredCatalog = useMemo(() => {
    return catalog.filter((item) => {
      const matchesCat = category === 'All' || item.category === category;
      const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [catalog, category, search]);

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-slate-200 bg-white">
      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-stone-50/70 p-1">
        <button
          onClick={() => setActiveLeftTab('catalog')}
          className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition ${
            activeLeftTab === 'catalog'
              ? 'bg-white text-emerald-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sofa className="h-3.5 w-3.5" />
          Catalog
        </button>
        <button
          onClick={() => setActiveLeftTab('templates')}
          className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition ${
            activeLeftTab === 'templates'
              ? 'bg-white text-emerald-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <LayoutTemplate className="h-3.5 w-3.5" />
          Templates
        </button>
        <button
          onClick={() => setActiveLeftTab('room')}
          className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition ${
            activeLeftTab === 'room'
              ? 'bg-white text-emerald-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          Room
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {activeLeftTab === 'catalog' && (
          <div className="space-y-3">
            {/* Search */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search furniture..."
                className="w-full rounded-lg border border-slate-200 bg-stone-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>

            {/* Categories */}
            <div className="flex flex-wrap gap-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    category === cat
                      ? 'bg-emerald-600 text-white'
                      : 'bg-stone-100 text-slate-600 hover:bg-stone-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Catalog List */}
            <div className="space-y-2 pt-1">
              {filteredCatalog.map((item) => (
                <div
                  key={item._id || item.name}
                  className="group flex items-center justify-between rounded-xl border border-slate-200/90 bg-white p-2.5 transition hover:border-emerald-400 hover:shadow-sm"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-300"
                        style={{ backgroundColor: item.defaultColor }}
                      />
                      <p className="truncate text-xs font-semibold text-slate-800">{item.name}</p>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {item.dimensions.w}m × {item.dimensions.d}m ·{' '}
                      <span className="font-medium text-emerald-700">
                        ₹{Number(item.price).toLocaleString('en-IN')}
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={() => addItem(item)}
                    className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                  >
                    <Plus className="h-3 w-3" />
                    Add
                  </button>
                </div>
              ))}
              {filteredCatalog.length === 0 && (
                <p className="py-8 text-center text-xs text-slate-400">
                  No furniture matches "{search}".
                </p>
              )}
            </div>
          </div>
        )}

        {activeLeftTab === 'templates' && (
          <div className="space-y-4">
            {/* Connected House Layouts (2BHK / 3BHK) */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                <Building2 className="h-3.5 w-3.5" />
                House Layouts (2BHK / 3BHK)
              </div>
              {HOUSE_PRESETS.map((house) => {
                const cost = house.items.reduce((sum, i) => sum + (Number(i.price) || 0), 0);
                return (
                  <div
                    key={house._id}
                    className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3 transition hover:border-emerald-400 hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-slate-900">{house.title}</h3>
                      <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {house.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {house.rooms.length} connected rooms · {house.items.length} items · Est. ₹
                      {cost.toLocaleString('en-IN')}
                    </p>
                    <button
                      onClick={() => {
                        loadDesign(house, true);
                        showToast(`Loaded "${house.title}"`);
                      }}
                      className="mt-2.5 w-full rounded-lg bg-emerald-600 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      Load House View
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="h-px bg-slate-200" />

            {/* Single Room Templates */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Single Room Starters
              </p>
              {templates.map((tpl) => {
                const cost =
                  tpl.totalCost ||
                  (tpl.items || []).reduce((sum, i) => sum + (Number(i.price) || 0), 0);
                return (
                  <div
                    key={tpl._id || tpl.title}
                    className="rounded-xl border border-slate-200 bg-white p-3 transition hover:border-emerald-400 hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold text-slate-900">{tpl.title}</h3>
                        <p className="mt-1 text-[11px] text-slate-500">
                          {tpl.room.width}m × {tpl.room.length}m · {tpl.items?.length || 0} items
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-emerald-700">
                          Est. ₹{cost.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        loadDesign(tpl, true);
                        showToast(`Loaded "${tpl.title}"`);
                      }}
                      className="mt-2.5 w-full rounded-lg border border-emerald-200 bg-emerald-50 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                    >
                      Load Template
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeLeftTab === 'room' && (
          <div className="space-y-4">
            {/* Connected Rooms Manager */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Connected Rooms ({rooms.length})
                </h3>
              </div>

              <div className="space-y-1.5">
                {rooms.map((r) => {
                  const isActive = r.id === activeRoomId;
                  return (
                    <div
                      key={r.id}
                      onClick={() => selectRoom(r.id)}
                      className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-xs transition ${
                        isActive
                          ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-stone-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{r.name}</p>
                        <p className="text-[10px] text-slate-500">
                          {r.width}m × {r.length}m · ({r.x}, {r.z})
                        </p>
                      </div>
                      {rooms.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeRoom(r.id);
                          }}
                          title="Remove room"
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Attach new room to active room */}
              <div className="rounded-xl border border-slate-200 bg-stone-50 p-2.5">
                <p className="mb-1.5 text-[11px] font-medium text-slate-600">
                  Connect a room to <span className="font-semibold">{room.name}</span>:
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { dir: 'north', label: '+ Top (North)' },
                    { dir: 'south', label: '+ Bottom (South)' },
                    { dir: 'west', label: '+ Left (West)' },
                    { dir: 'east', label: '+ Right (East)' },
                  ].map((btn) => (
                    <button
                      key={btn.dir}
                      onClick={() => {
                        addConnectedRoom(btn.dir);
                        showToast(`Connected new room (${btn.dir})`);
                      }}
                      className="rounded-lg border border-emerald-200 bg-white py-1.5 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="h-px bg-slate-200" />

            {/* Active Room Name & Position */}
            <div className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Active Room Settings
              </label>
              <input
                type="text"
                value={room.name || ''}
                onChange={(e) => updateRoom({ name: e.target.value }, false)}
                onBlur={() => updateRoom({})}
                placeholder="Room Name"
                className="w-full rounded-lg border border-slate-200 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              {rooms.length > 1 && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-500">Offset X (m)</span>
                    <input
                      type="number"
                      step={0.5}
                      value={room.x || 0}
                      onChange={(e) => updateRoom({ x: Number(e.target.value) || 0 })}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-stone-50 px-2 py-1 text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">Offset Z (m)</span>
                    <input
                      type="number"
                      step={0.5}
                      value={room.z || 0}
                      onChange={(e) => updateRoom({ z: Number(e.target.value) || 0 })}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-stone-50 px-2 py-1 text-xs text-slate-800"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Dimensions */}
            <div className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Dimensions (meters)
              </h3>
              <div>
                <div className="flex justify-between text-xs">
                  <label className="font-medium text-slate-700">Width</label>
                  <span className="font-semibold text-slate-900">{room.width.toFixed(1)} m</span>
                </div>
                <input
                  type="range"
                  min={2.5}
                  max={12}
                  step={0.5}
                  value={room.width}
                  onChange={(e) => updateRoom({ width: Number(e.target.value) }, false)}
                  onMouseUp={() => updateRoom({})}
                  onTouchEnd={() => updateRoom({})}
                  className="mt-1 w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label className="font-medium text-slate-700">Length</label>
                  <span className="font-semibold text-slate-900">{room.length.toFixed(1)} m</span>
                </div>
                <input
                  type="range"
                  min={2.5}
                  max={12}
                  step={0.5}
                  value={room.length}
                  onChange={(e) => updateRoom({ length: Number(e.target.value) }, false)}
                  onMouseUp={() => updateRoom({})}
                  onTouchEnd={() => updateRoom({})}
                  className="mt-1 w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label className="font-medium text-slate-700">Wall Height</label>
                  <span className="font-semibold text-slate-900">{room.wallHeight.toFixed(1)} m</span>
                </div>
                <input
                  type="range"
                  min={2.2}
                  max={4.5}
                  step={0.1}
                  value={room.wallHeight}
                  onChange={(e) => updateRoom({ wallHeight: Number(e.target.value) }, false)}
                  onMouseUp={() => updateRoom({})}
                  onTouchEnd={() => updateRoom({})}
                  className="mt-1 w-full accent-emerald-600"
                />
              </div>
            </div>

            <div className="h-px bg-slate-200" />

            {/* Wall Color */}
            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Wall Color
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {['#f5f5f4', '#ffffff', '#e2e8f0', '#fef3c7', '#d1fae5', '#cbd5e1', '#334155'].map(
                  (hex) => (
                    <button
                      key={hex}
                      onClick={() => updateRoom({ wallColor: hex })}
                      className={`h-6 w-6 rounded-full border transition ${
                        room.wallColor.toLowerCase() === hex.toLowerCase()
                          ? 'scale-110 border-emerald-600 ring-2 ring-emerald-200'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  )
                )}
                <input
                  type="color"
                  value={room.wallColor}
                  onChange={(e) => updateRoom({ wallColor: e.target.value })}
                  className="h-6 w-6 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                  title="Custom wall color"
                />
              </div>
            </div>

            <div className="h-px bg-slate-200" />

            {/* Floor Material */}
            <div className="space-y-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Floor Material
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(FLOOR_MATERIAL_DEFAULTS).map(([key, info]) => (
                  <button
                    key={key}
                    onClick={() =>
                      updateRoom({ floorType: key, floorColor: info.defaultColor })
                    }
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                      room.floorType === key
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-stone-50'
                    }`}
                  >
                    {info.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-slate-600">Floor Tint</span>
                <div className="flex items-center gap-1.5">
                  {COLOR_SWATCHES.slice(5, 9).map((hex) => (
                    <button
                      key={hex}
                      onClick={() => updateRoom({ floorColor: hex })}
                      className="h-5 w-5 rounded-full border border-slate-300"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={room.floorColor}
                    onChange={(e) => updateRoom({ floorColor: e.target.value })}
                    className="h-5 w-6 cursor-pointer rounded border border-slate-300 p-0"
                  />
                </div>
              </div>
            </div>

            <div className="h-px bg-slate-200" />

            <button
              onClick={() => {
                resetRoom();
                showToast('Room cleared');
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Room
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
