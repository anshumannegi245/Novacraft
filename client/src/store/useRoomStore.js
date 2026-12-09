import { create } from 'zustand';
import { FALLBACK_CATALOG, FALLBACK_TEMPLATES } from '../data/fallbackData';

const MAX_HISTORY = 30;

const DEFAULT_ROOM_PROPS = {
  width: 5,
  length: 4,
  wallHeight: 2.8,
  wallColor: '#f5f5f4',
  wallFinish: 'matte',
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

export const getRotatedHalfExtents = (item) => {
  const rad = ((item.rotation || 0) * Math.PI) / 180;
  const { w, d } = item.dimensions;
  return {
    halfW: (Math.abs(w * Math.cos(rad)) + Math.abs(d * Math.sin(rad))) / 2,
    halfD: (Math.abs(w * Math.sin(rad)) + Math.abs(d * Math.cos(rad))) / 2,
  };
};

export const snapItemToWalls = (item, rooms, threshold = 0.16) => {
  const { halfW, halfD } = getRotatedHalfExtents(item);
  let bestX = item.x;
  let bestZ = item.z;
  let bestDistX = threshold;
  let bestDistZ = threshold;

  for (const r of rooms) {
    const leftWall = r.x - r.width / 2;
    const rightWall = r.x + r.width / 2;
    const topWall = r.z - r.length / 2;
    const bottomWall = r.z + r.length / 2;

    const snapLeftX = leftWall + halfW;
    const snapRightX = rightWall - halfW;
    if (Math.abs(item.x - snapLeftX) < bestDistX) {
      bestDistX = Math.abs(item.x - snapLeftX);
      bestX = snapLeftX;
    }
    if (Math.abs(item.x - snapRightX) < bestDistX) {
      bestDistX = Math.abs(item.x - snapRightX);
      bestX = snapRightX;
    }

    const snapTopZ = topWall + halfD;
    const snapBottomZ = bottomWall - halfD;
    if (Math.abs(item.z - snapTopZ) < bestDistZ) {
      bestDistZ = Math.abs(item.z - snapTopZ);
      bestZ = snapTopZ;
    }
    if (Math.abs(item.z - snapBottomZ) < bestDistZ) {
      bestDistZ = Math.abs(item.z - snapBottomZ);
      bestZ = snapBottomZ;
    }
  }

  return {
    ...item,
    x: Number(bestX.toFixed(2)),
    z: Number(bestZ.toFixed(2)),
  };
};

export const getCollidingItemIds = (items) => {
  const colliding = new Set();
  const solid = items.filter((i) => i.type !== 'rug');
  const boxes = solid.map((item) => {
    const { halfW, halfD } = getRotatedHalfExtents(item);
    return {
      id: item.instanceId,
      minX: item.x - halfW + 0.02,
      maxX: item.x + halfW - 0.02,
      minZ: item.z - halfD + 0.02,
      maxZ: item.z + halfD - 0.02,
    };
  });

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      const overlapX = a.minX < b.maxX && a.maxX > b.minX;
      const overlapZ = a.minZ < b.maxZ && a.maxZ > b.minZ;
      if (overlapX && overlapZ) {
        colliding.add(a.id);
        colliding.add(b.id);
      }
    }
  }
  return colliding;
};

export const clampItemToRoom = (item, roomOrRooms) => {
  const rooms = Array.isArray(roomOrRooms)
    ? roomOrRooms
    : [{ x: 0, z: 0, ...roomOrRooms }];
  const bounds = getHouseBounds(rooms);
  const { halfW, halfD } = getRotatedHalfExtents(item);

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
  room: { ...initialRooms[0] },
  items: [],

  // Undo / Redo history
  history: [cloneSnapshot(initialRooms, [])],
  historyIndex: 0,

  // UI & Studio controls
  viewMode: '2d', // '2d' | 'split' | '3d'
  cameraMode: 'orbit', // 'orbit' | 'walkthrough'
  lightingMode: 'day', // 'day' | 'night'
  showAllWalls: false,
  snapToGrid: true,
  wallSnap: true,
  selectedItemId: null,
  selectedTarget: null, // null | { kind: 'item', id } | { kind: 'wall', roomId } | { kind: 'floor', roomId }
  activeLeftTab: 'catalog',
  blueprintOverlay: null, // { dataUrl, opacity, scale, x, z, locked, width, height }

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
      selectedTarget: null,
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
      selectedTarget: null,
    });
  },

  // UI Setters
  setProjectTitle: (projectTitle) => set({ projectTitle }),
  setViewMode: (viewMode) =>
    set((s) => ({
      viewMode,
      cameraMode: viewMode === '2d' ? 'orbit' : s.cameraMode,
    })),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  toggleLightingMode: () =>
    set((s) => ({ lightingMode: s.lightingMode === 'day' ? 'night' : 'day' })),
  toggleShowAllWalls: () => set((s) => ({ showAllWalls: !s.showAllWalls })),
  toggleSnapToGrid: () => set((s) => ({ snapToGrid: !s.snapToGrid })),
  toggleWallSnap: () => set((s) => ({ wallSnap: !s.wallSnap })),
  setSelectedItemId: (selectedItemId) =>
    set({
      selectedItemId,
      selectedTarget: selectedItemId ? { kind: 'item', id: selectedItemId } : null,
    }),
  setSelectedTarget: (target) => {
    const { rooms } = get();
    if (!target) {
      set({ selectedTarget: null, selectedItemId: null });
      return;
    }
    if (target.kind === 'item') {
      set({ selectedTarget: target, selectedItemId: target.id });
      return;
    }
    const targetRoom = rooms.find((r) => r.id === target.roomId);
    set({
      selectedTarget: target,
      selectedItemId: null,
      ...(targetRoom ? { activeRoomId: targetRoom.id, room: { ...targetRoom } } : {}),
    });
  },
  setActiveLeftTab: (activeLeftTab) => set({ activeLeftTab }),
  setBlueprintOverlay: (blueprintOverlay) => set({ blueprintOverlay }),
  updateBlueprintOverlay: (patch) =>
    set((s) => ({
      blueprintOverlay: s.blueprintOverlay ? { ...s.blueprintOverlay, ...patch } : null,
    })),
  clearBlueprintOverlay: () => set({ blueprintOverlay: null }),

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
      wallFinish: anchor.wallFinish || 'matte',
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
    set({ activeRoomId: nextActive.id, selectedTarget: null });
    _commitHistory(nextRooms, clampedItems);
  },

  updateRoomById: (roomId, patch, commit = true) => {
    const { rooms, activeRoomId, items, _commitHistory } = get();
    const nextRooms = rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r));
    const activeRoom = nextRooms.find((r) => r.id === activeRoomId) || nextRooms[0];
    const clampedItems = items.map((item) => clampItemToRoom(item, nextRooms));
    if (commit) {
      _commitHistory(nextRooms, clampedItems);
    } else {
      set({ rooms: nextRooms, room: { ...activeRoom }, items: clampedItems });
    }
  },

  updateRoom: (patch, commit = true) => {
    const { activeRoomId, updateRoomById } = get();
    updateRoomById(activeRoomId, patch, commit);
  },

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
      finish: catalogItem.finish || 'matte',
      dimensions: { ...catalogItem.dimensions },
    };
    const clamped = clampItemToRoom(rawItem, rooms);
    const nextItems = [...items, clamped];
    _commitHistory(rooms, nextItems);
    set({
      selectedItemId: clamped.instanceId,
      selectedTarget: { kind: 'item', id: clamped.instanceId },
    });
  },

  updateItem: (instanceId, patch, commit = true) => {
    const { rooms, items, _commitHistory } = get();
    const nextItems = items.map((item) => {
      if (item.instanceId !== instanceId) return item;
      const merged = {
        ...item,
        ...patch,
        dimensions: patch.dimensions ? { ...item.dimensions, ...patch.dimensions } : item.dimensions,
      };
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
    set({
      selectedItemId: copy.instanceId,
      selectedTarget: { kind: 'item', id: copy.instanceId },
    });
  },

  deleteItem: (instanceId) => {
    const { rooms, items, selectedItemId, _commitHistory } = get();
    const nextItems = items.filter((i) => i.instanceId !== instanceId);
    _commitHistory(rooms, nextItems);
    if (selectedItemId === instanceId) {
      set({ selectedItemId: null, selectedTarget: null });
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
          finish: item.finish || 'matte',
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
      selectedTarget: null,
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
      selectedTarget: null,
    });
  },
}));

export default useRoomStore;
