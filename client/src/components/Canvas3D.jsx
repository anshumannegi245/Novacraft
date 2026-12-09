import React, { useCallback, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Grid, Layers } from 'lucide-react';
import useRoomStore, { clampItemToRoom, getHouseBounds } from '../store/useRoomStore';
import Furniture3D from './Furniture3D';

function RoomShell({ room, isActive, isMultiRoom, showAllWalls, onSelectRoom, onDeselect }) {
  const { id, x = 0, z = 0, width, length, wallHeight, wallColor, floorType, floorColor } = room;
  const wallThickness = 0.12;
  const cutawayWallH = isMultiRoom && !showAllWalls ? Math.min(wallHeight, 1.35) : wallHeight;

  const floorProps = {
    wood: { roughness: 0.65, metalness: 0.05 },
    tile: { roughness: 0.28, metalness: 0.12 },
    concrete: { roughness: 0.9, metalness: 0.02 },
    carpet: { roughness: 0.98, metalness: 0 },
  }[floorType || 'wood'] || { roughness: 0.7, metalness: 0.05 };

  return (
    <group position={[x, 0, z]}>
      {/* Floor */}
      <mesh
        position={[0, -0.05, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onDeselect();
          if (onSelectRoom) onSelectRoom(id);
        }}
      >
        <boxGeometry args={[width, 0.1, length]} />
        <meshStandardMaterial color={floorColor || '#d6b892'} {...floorProps} />
      </mesh>

      {/* Subtle active room outline in multi-room mode */}
      {isMultiRoom && isActive && (
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.min(width, length) * 0.46, Math.min(width, length) * 0.48, 4]} />
          <meshBasicMaterial color="#10b981" transparent opacity={0.35} />
        </mesh>
      )}

      {/* Back Wall (-Z) */}
      <mesh position={[0, cutawayWallH / 2, -length / 2 - wallThickness / 2]} receiveShadow castShadow>
        <boxGeometry args={[width + wallThickness * 2, cutawayWallH, wallThickness]} />
        <meshStandardMaterial color={wallColor || '#f5f5f4'} roughness={0.85} />
      </mesh>

      {/* Left Wall (-X) */}
      <mesh position={[-width / 2 - wallThickness / 2, cutawayWallH / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[wallThickness, cutawayWallH, length]} />
        <meshStandardMaterial color={wallColor || '#f5f5f4'} roughness={0.85} />
      </mesh>

      {/* Optional 4-wall toggle */}
      {showAllWalls && (
        <>
          <mesh position={[0, wallHeight / 2, length / 2 + wallThickness / 2]} receiveShadow castShadow>
            <boxGeometry args={[width + wallThickness * 2, wallHeight, wallThickness]} />
            <meshStandardMaterial color={wallColor || '#f5f5f4'} roughness={0.85} />
          </mesh>
          <mesh position={[width / 2 + wallThickness / 2, wallHeight / 2, 0]} receiveShadow castShadow>
            <boxGeometry args={[wallThickness, wallHeight, length]} />
            <meshStandardMaterial color={wallColor || '#f5f5f4'} roughness={0.85} />
          </mesh>
        </>
      )}
    </group>
  );
}

export default function Canvas3D({ onCanvasCreated, readOnly = false }) {
  const [draggingId, setDraggingId] = useState(null);
  const [dragOffset, setDragOffset] = useState({ dx: 0, dz: 0 });

  const rooms = useRoomStore((s) => s.rooms);
  const activeRoomId = useRoomStore((s) => s.activeRoomId);
  const items = useRoomStore((s) => s.items);
  const selectedItemId = useRoomStore((s) => s.selectedItemId);
  const lightingMode = useRoomStore((s) => s.lightingMode);
  const showAllWalls = useRoomStore((s) => s.showAllWalls);
  const snapToGrid = useRoomStore((s) => s.snapToGrid);
  const setSelectedItemId = useRoomStore((s) => s.setSelectedItemId);
  const selectRoom = useRoomStore((s) => s.selectRoom);
  const toggleShowAllWalls = useRoomStore((s) => s.toggleShowAllWalls);
  const toggleSnapToGrid = useRoomStore((s) => s.toggleSnapToGrid);
  const updateItem = useRoomStore((s) => s.updateItem);
  const commitItemsSnapshot = useRoomStore((s) => s.commitItemsSnapshot);

  const isNight = lightingMode === 'night';
  const bounds = getHouseBounds(rooms);
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerZ = (bounds.minZ + bounds.maxZ) / 2;
  const span = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ);
  const camDist = Math.max(6.2, span * 1.15);

  const finishDrag = useCallback(() => {
    if (!draggingId) return;
    setDraggingId(null);
    document.body.style.cursor = 'auto';
    commitItemsSnapshot();
  }, [draggingId, commitItemsSnapshot]);

  useEffect(() => {
    window.addEventListener('pointerup', finishDrag);
    return () => window.removeEventListener('pointerup', finishDrag);
  }, [finishDrag]);

  const handleItemDragStart = (instanceId, e) => {
    if (readOnly) return;
    const item = items.find((i) => i.instanceId === instanceId);
    if (!item) return;
    setDraggingId(instanceId);
    setDragOffset({
      dx: item.x - e.point.x,
      dz: item.z - e.point.z,
    });
    document.body.style.cursor = 'grabbing';
  };

  const handlePlanePointerMove = (e) => {
    if (!draggingId || readOnly) return;
    e.stopPropagation();
    const item = items.find((i) => i.instanceId === draggingId);
    if (!item) return;

    let nextX = e.point.x + dragOffset.dx;
    let nextZ = e.point.z + dragOffset.dz;

    if (snapToGrid) {
      nextX = Math.round(nextX * 10) / 10;
      nextZ = Math.round(nextZ * 10) / 10;
    }

    const clamped = clampItemToRoom({ ...item, x: nextX, z: nextZ }, rooms);
    updateItem(draggingId, { x: clamped.x, z: clamped.z }, false);
  };

  return (
    <div className="relative h-full w-full select-none overflow-hidden">
      <div className="absolute left-4 top-4 z-10 flex flex-wrap items-center gap-2">
        <button
          onClick={toggleShowAllWalls}
          className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium shadow-sm transition ${
            showAllWalls
              ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 bg-white/95 text-slate-700 hover:bg-slate-50'
          }`}
          title="Toggle between cutaway walls and 4 full walls"
        >
          <Layers className="h-3.5 w-3.5" />
          Walls: {showAllWalls ? '4 Full' : 'Cutaway'}
        </button>

        {!readOnly && (
          <button
            onClick={toggleSnapToGrid}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium shadow-sm transition ${
              snapToGrid
                ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white/95 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            Snap 0.1m: {snapToGrid ? 'On' : 'Off'}
          </button>
        )}

        <span className="rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1.5 text-xs text-slate-500 shadow-sm">
          {readOnly
            ? 'Drag to orbit · Scroll to zoom'
            : 'Drag furniture to move · Drag empty space to orbit'}
        </span>
      </div>

      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ position: [centerX + camDist * 0.65, camDist * 0.72, centerZ + camDist * 0.85], fov: 45 }}
        onCreated={({ gl }) => {
          if (onCanvasCreated) onCanvasCreated(gl.domElement);
        }}
        onPointerMissed={() => {
          if (!readOnly && !draggingId) setSelectedItemId(null);
        }}
      >
        <color attach="background" args={[isNight ? '#0f172a' : '#f1f5f9']} />

        <ambientLight intensity={isNight ? 0.18 : 0.72} color={isNight ? '#94a3b8' : '#ffffff'} />
        <directionalLight
          position={[centerX + 8, 12, centerZ + 6]}
          intensity={isNight ? 0.28 : 1.15}
          color={isNight ? '#93c5fd' : '#fffbeb'}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={0.5}
          shadow-camera-far={35}
          shadow-camera-left={-12}
          shadow-camera-right={12}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
        />
        <directionalLight position={[centerX - 6, 5, centerZ - 5]} intensity={isNight ? 0.08 : 0.3} />

        {/* Invisible horizontal drag plane for smooth 3D cursor movement */}
        {draggingId && (
          <mesh
            position={[centerX, 0, centerZ]}
            rotation={[-Math.PI / 2, 0, 0]}
            onPointerMove={handlePlanePointerMove}
            onPointerUp={(e) => {
              e.stopPropagation();
              finishDrag();
            }}
          >
            <planeGeometry args={[80, 80]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        )}

        {rooms.map((r) => (
          <RoomShell
            key={r.id}
            room={r}
            isActive={r.id === activeRoomId}
            isMultiRoom={rooms.length > 1}
            showAllWalls={showAllWalls}
            onSelectRoom={(id) => !readOnly && selectRoom(id)}
            onDeselect={() => !readOnly && setSelectedItemId(null)}
          />
        ))}

        {items.map((item) => (
          <Furniture3D
            key={item.instanceId}
            item={item}
            isSelected={item.instanceId === selectedItemId}
            lightingMode={lightingMode}
            onSelect={setSelectedItemId}
            onDragStart={handleItemDragStart}
            readOnly={readOnly}
          />
        ))}

        <OrbitControls
          makeDefault
          enabled={!draggingId}
          target={[centerX, 0.3, centerZ]}
          enableDamping
          dampingFactor={0.07}
          maxPolarAngle={Math.PI / 2 - 0.04}
          minDistance={2}
          maxDistance={28}
        />
      </Canvas>
    </div>
  );
}
