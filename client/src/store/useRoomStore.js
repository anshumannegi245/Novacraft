import { create } from 'zustand';
import { FALLBACK_CATALOG, FALLBACK_TEMPLATES } from '../data/fallbackData';

const MAX_HISTORY = 30;

const DEFAULT_ROOM_PROPS = {
  width: 5,
  length: 4,
  wallHeight: 2.8,
  wallColor: '#f5f5f4',
  floorType: 'wood',
  floorColor: '#d6b892',
};

const makeInitialRooms = () => [
  {
    id: 'room-1',
    name: 'Main Room',
    x: 0,
    z: 0,
    ...DEFAULT_ROOM_PROPS,
  },
];

const cloneSnapshot = (rooms, items) => ({
  rooms: rooms.map((r) => ({ ...r })),
  items: items.map((item) => ({ ...item, dimensions: { ...item.dimensions } })),
});

export const getHouseBounds = (rooms) => {
  if (!rooms || rooms.length === 0) {
    return { minX: -2.5, maxX: 2.5, minZ: -2, maxZ: 2 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const r of rooms) {
    minX = Math.min(minX, r.x - r.width / 2);
    maxX = Math.max(maxX, r.x + r.width / 2);
    minZ = Math.min(minZ, r.z - r.length / 2);
    maxZ = Math.max(maxZ, r.z + r.length / 2);
  }
  return { minX, maxX, minZ, maxZ };
};

export const clampItemToRoom = (item, roomOrRooms) => {
  const rooms = Array.isArray(roomOrRooms)
    ? roomOrRooms
    : [{ x: 0, z: 0, ...roomOrRooms }];
  const bounds = getHouseBounds(rooms);

  const rad = ((item.rotation || 0) * Math.PI) / 180;
  const { w, d } = item.dimensions;
  const halfW = (Math.abs(w * Math.cos(rad)) + Math.abs(d * Math.sin(rad))) / 2;
  const halfD = (Math.abs(w * Math.sin(rad)) + Math.abs(d * Math.cos(rad))) / 2;

  const minX = bounds.minX + halfW;
  const maxX = bounds.maxX - halfW;
  const minZ = bounds.minZ + halfD;
  const maxZ = bounds.maxZ - halfD;

  const clampedX =
    minX > maxX ? (bounds.minX + bounds.maxX) / 2 : Math.max(minX, Math.min(maxX, item.x));
  const clampedZ =
    minZ > maxZ ? (bounds.minZ + bounds.maxZ) / 2 : Math.max(minZ, Math.min(maxZ, item.z));

  return {
    ...item,
    x: Number(clampedX.toFixed(2)),
    z: Number(clampedZ.toFixed(2)),
  };
};

const makeInstanceId = () =>
  `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const makeRoomId = () =>
  `room-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const initialRooms = makeInitialRooms();

const useRoomStore = create((set, get) => ({
  // Project metadata
  projectTitle: 'Modern Studio Room',
  currentDesignId: null,
  isPublic: false,

  // Core synced 2D & 3D state (in meters)
  rooms: initialRooms,
  activeRoomId: initialRooms[0].id,
  room: { ...initialRooms[0] }, // Active room mirror for single-room controls
  items: [],

  // Undo / Redo history
  history: [cloneSnapshot(initialRooms, [])],
  historyIndex: 0,

  // UI & Studio controls
  viewMode: '2d', // '2d' | '3d'
  lightingMode: 'day', // 'day' | 'night'
  showAllWalls: false,
  snapToGrid: true,
  selectedItemId: null,
  activeLeftTab: 'catalog',

  // Catalog & Templates
  catalog: FALLBACK_CATALOG,
  templates: FALLBACK_TEMPLATES,
  backendConnected: false,

  // Auth
  user: null,
  savedDesigns: [],

  // Toast notifications
  toast: null,
  showToast: (message, type = 'success') => {
    set({ toast: { message, type, id: Date.now() } });
    setTimeout(() => {
      set((state) => (state.toast?.message === message ? { toast: null } : {}));
    }, 3200);
  },

  // Commit current rooms + items to history
  _commitHistory: (nextRooms, nextItems) => {
    const { history, historyIndex, activeRoomId } = get();
    const sliced = history.slice(0, historyIndex + 1);
    const updated = [...sliced, cloneSnapshot(nextRooms, nextItems)].slice(-MAX_HISTORY);
    const activeRoom = nextRooms.find((r) => r.id === activeRoomId) || nextRooms[0];
    set({
      rooms: nextRooms,
      room: { ...activeRoom },
      items: nextItems,
      history: updated,
      historyIndex: updated.length - 1,
    });
  },

  undo: () => {
    const { history, historyIndex, activeRoomId } = get();
    if (historyIndex <= 0) return;
    const prevIndex = historyIndex - 1;
    const snap = cloneSnapshot(history[prevIndex].rooms, history[prevIndex].items);
    const activeRoom = snap.rooms.find((r) => r.id === activeRoomId) || snap.rooms[0];
    set({
      rooms: snap.rooms,
      activeRoomId: activeRoom.id,
      room: { ...activeRoom },
      items: snap.items,
      historyIndex: prevIndex,
      selectedItemId: null,
    });
  },

  redo: () => {
    const { history, historyIndex, activeRoomId } = get();
    if (historyIndex >= history.length - 1) return;
    const nextIndex = historyIndex + 1;
    const snap = cloneSnapshot(history[nextIndex].rooms, history[nextIndex].items);
    const activeRoom = snap.rooms.find((r) => r.id === activeRoomId) || snap.rooms[0];
    set({
      rooms: snap.rooms,
      activeRoomId: activeRoom.id,
      room: { ...activeRoom },
      items: snap.items,
      historyIndex: nextIndex,
      selectedItemId: null,
    });
  },

  // UI Setters
  setProjectTitle: (projectTitle) => set({ projectTitle }),
  setViewMode: (viewMode) => set({ viewMode }),
  toggleLightingMode: () =>
    set((s) => ({ lightingMode: s.lightingMode === 'day' ? 'night' : 'day' })),
  toggleShowAllWalls: () => set((s) => ({ showAllWalls: !s.showAllWalls })),
  toggleSnapToGrid: () => set((s) => ({ snapToGrid: !s.snapToGrid })),
  setSelectedItemId: (selectedItemId) => set({ selectedItemId }),
  setActiveLeftTab: (activeLeftTab) => set({ activeLeftTab }),

  // Catalog & Template hydration
  setCatalog: (catalog) => set({ catalog }),
  setTemplates: (templates) => set({ templates }),
  setBackendConnected: (backendConnected) => set({ backendConnected }),
  setUser: (user) => set({ user }),
  setSavedDesigns: (savedDesigns) => set({ savedDesigns }),
  setDesignMeta: ({ currentDesignId, isPublic, projectTitle }) =>
    set((s) => ({
      currentDesignId: currentDesignId !== undefined ? currentDesignId : s.currentDesignId,
      isPublic: isPublic !== undefined ? isPublic : s.isPublic,
      projectTitle: projectTitle !== undefined ? projectTitle : s.projectTitle,
    })),

  // Multi-room management
  selectRoom: (roomId) => {
    const { rooms } = get();
    const target = rooms.find((r) => r.id === roomId);
    if (!target) return;
    set({ activeRoomId: target.id, room: { ...target } });
  },

  addConnectedRoom: (direction = 'east', name = '') => {
    const { rooms, activeRoomId, items, _commitHistory } = get();
    const anchor = rooms.find((r) => r.id === activeRoomId) || rooms[0];
    const newW = 4;
    const newL = 4;
    let nx = anchor.x;
    let nz = anchor.z;

    if (direction === 'east') nx = anchor.x + anchor.width / 2 + newW / 2;
    else if (direction === 'west') nx = anchor.x - anchor.width / 2 - newW / 2;
    else if (direction === 'south') nz = anchor.z + anchor.length / 2 + newL / 2;
    else if (direction === 'north') nz = anchor.z - anchor.length / 2 - newL / 2;

    const newRoom = {
      id: makeRoomId(),
      name: name || `Room ${rooms.length + 1}`,
      x: Number(nx.toFixed(2)),
      z: Number(nz.toFixed(2)),
      width: newW,
      length: newL,
      wallHeight: anchor.wallHeight,
      wallColor: anchor.wallColor,
      floorType: anchor.floorType,
      floorColor: anchor.floorColor,
    };

    const nextRooms = [...rooms, newRoom];
    set({ activeRoomId: newRoom.id });
    _commitHistory(nextRooms, items);
  },

  removeRoom: (roomId) => {
    const { rooms, activeRoomId, items, _commitHistory } = get();
    if (rooms.length <= 1) return;
    const nextRooms = rooms.filter((r) => r.id !== roomId);
    const nextActive =
      activeRoomId === roomId ? nextRooms[0] : nextRooms.find((r) => r.id === activeRoomId) || nextRooms[0];
    const clampedItems = items.map((item) => clampItemToRoom(item, nextRooms));
    set({ activeRoomId: nextActive.id });
    _commitHistory(nextRooms, clampedItems);
  },

  // Active room settings update (with boundary re-clamping)
  updateRoom: (patch, commit = true) => {
    const { rooms, activeRoomId, items, _commitHistory } = get();
    const nextRooms = rooms.map((r) => (r.id === activeRoomId ? { ...r, ...patch } : r));
    const activeRoom = nextRooms.find((r) => r.id === activeRoomId) || nextRooms[0];
    const clampedItems = items.map((item) => clampItemToRoom(item, nextRooms));
    if (commit) {
      _commitHistory(nextRooms, clampedItems);
    } else {
      set({ rooms: nextRooms, room: { ...activeRoom }, items: clampedItems });
    }
  },

  // Add item from catalog (places in center of active room)
  addItem: (catalogItem, position = null) => {
    const { rooms, room, items, _commitHistory } = get();
    const rawItem = {
      instanceId: makeInstanceId(),
      catalogId: catalogItem._id || catalogItem.catalogId,
      name: catalogItem.name,
      type: catalogItem.type,
      price: catalogItem.price,
      x: position ? position.x : room.x || 0,
      z: position ? position.z : room.z || 0,
      rotation: 0,
      color: catalogItem.defaultColor || '#64748b',
      dimensions: { ...catalogItem.dimensions },
    };
    const clamped = clampItemToRoom(rawItem, rooms);
    const nextItems = [...items, clamped];
    _commitHistory(rooms, nextItems);
    set({ selectedItemId: clamped.instanceId });
  },

  // Update item (live or committed)
  updateItem: (instanceId, patch, commit = true) => {
    const { rooms, items, _commitHistory } = get();
    const nextItems = items.map((item) => {
      if (item.instanceId !== instanceId) return item;
      const merged = { ...item, ...patch };
      return clampItemToRoom(merged, rooms);
    });
    if (commit) {
      _commitHistory(rooms, nextItems);
    } else {
      set({ items: nextItems });
    }
  },

  commitItemsSnapshot: () => {
    const { rooms, items, _commitHistory } = get();
    _commitHistory(rooms, items);
  },

  duplicateItem: (instanceId) => {
    const { rooms, items, _commitHistory } = get();
    const target = items.find((i) => i.instanceId === instanceId);
    if (!target) return;
    const copy = clampItemToRoom(
      {
        ...target,
        instanceId: makeInstanceId(),
        x: target.x + 0.35,
        z: target.z + 0.35,
        dimensions: { ...target.dimensions },
      },
      rooms
    );
    const nextItems = [...items, copy];
    _commitHistory(rooms, nextItems);
    set({ selectedItemId: copy.instanceId });
  },

  deleteItem: (instanceId) => {
    const { rooms, items, selectedItemId, _commitHistory } = get();
    const nextItems = items.filter((i) => i.instanceId !== instanceId);
    _commitHistory(rooms, nextItems);
    if (selectedItemId === instanceId) {
      set({ selectedItemId: null });
    }
  },

  loadDesign: (design, isTemplateLoad = false) => {
    const nextRooms =
      Array.isArray(design.rooms) && design.rooms.length > 0
        ? design.rooms.map((r) => ({ ...DEFAULT_ROOM_PROPS, ...r }))
        : [
            {
              id: 'room-1',
              name: 'Main Room',
              x: 0,
              z: 0,
              ...DEFAULT_ROOM_PROPS,
              ...design.room,
            },
          ];

    const nextItems = (design.items || []).map((item) =>
      clampItemToRoom(
        {
          ...item,
          instanceId: isTemplateLoad ? makeInstanceId() : item.instanceId || makeInstanceId(),
          dimensions: { ...item.dimensions },
        },
        nextRooms
      )
    );

    set({
      projectTitle: design.title || 'Untitled Room',
      currentDesignId: isTemplateLoad ? null : design._id || null,
      isPublic: isTemplateLoad ? false : Boolean(design.isPublic),
      rooms: nextRooms,
      activeRoomId: nextRooms[0].id,
      room: { ...nextRooms[0] },
      items: nextItems,
      history: [cloneSnapshot(nextRooms, nextItems)],
      historyIndex: 0,
      selectedItemId: null,
    });
  },

  resetRoom: () => {
    const freshRooms = makeInitialRooms();
    set({
      projectTitle: 'Untitled Room',
      currentDesignId: null,
      isPublic: false,
      rooms: freshRooms,
      activeRoomId: freshRooms[0].id,
      room: { ...freshRooms[0] },
      items: [],
      history: [cloneSnapshot(freshRooms, [])],
      historyIndex: 0,
      selectedItemId: null,
    });
  },
}));

export default useRoomStore;
