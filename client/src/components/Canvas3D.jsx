import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PointerLockControls } from '@react-three/drei';
import * as THREE from 'three';
import { Eye, Footprints, Grid, Layers, Magnet } from 'lucide-react';
import useRoomStore, {
  clampItemToRoom,
  getCollidingItemIds,
  getHouseBounds,
  snapItemToWalls,
} from '../store/useRoomStore';
import Furniture3D from './Furniture3D';

const MATERIAL_FINISH_PROPS = {
  wood: { roughness: 0.65, metalness: 0.05 },
  tile: { roughness: 0.28, metalness: 0.12 },
  concrete: { roughness: 0.9, metalness: 0.02 },
  carpet: { roughness: 0.98, metalness: 0 },
  fabric: { roughness: 0.95, metalness: 0 },
  marble: { roughness: 0.15, metalness: 0.18 },
  matte: { roughness: 0.85, metalness: 0.02 },
};

function FirstPersonController({ bounds, centerX, centerZ }) {
  const { camera } = useThree();
  const keysRef = useRef({});
  const forward = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());

  useEffect(() => {
    camera.position.set(centerX, 1.6, centerZ + 1.2);
    camera.lookAt(centerX, 1.6, centerZ - 1);

    const onKeyDown = (e) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [camera, centerX, centerZ]);

  useFrame((_, delta) => {
    const keys = keysRef.current;
    const moveZ = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const moveX = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);

    if (moveZ === 0 && moveX === 0) return;

    camera.getWorldDirection(forward.current);
    forward.current.y = 0;
    forward.current.normalize();

    right.current.crossVectors(forward.current, camera.up).normalize();

    const speed = 3.2 * Math.min(delta, 0.05);
    camera.position.addScaledVector(forward.current, moveZ * speed);
    camera.position.addScaledVector(right.current, moveX * speed);

    // Keep eye height fixed at 1.6m and clamp inside house bounds
    camera.position.y = 1.6;
    camera.position.x = Math.max(bounds.minX + 0.3, Math.min(bounds.maxX - 0.3, camera.position.x));
    camera.position.z = Math.max(bounds.minZ + 0.3, Math.min(bounds.maxZ - 0.3, camera.position.z));
  });

  return <PointerLockControls />;
}

function RoomShell({
  room,
  isActive,
  isMultiRoom,
  showAllWalls,
  selectedTarget,
  onSelectTarget,
  readOnly,
}) {
  const {
    id,
    x = 0,
    z = 0,
    width,
    length,
    wallHeight,
    wallColor,
    wallFinish = 'matte',
    floorType,
    floorColor,
  } = room;
  const wallThickness = 0.12;
  const cutawayWallH = isMultiRoom && !showAllWalls ? Math.min(wallHeight, 1.35) : wallHeight;

  const floorProps = MATERIAL_FINISH_PROPS[floorType || 'wood'] || MATERIAL_FINISH_PROPS.wood;
  const wallProps = MATERIAL_FINISH_PROPS[wallFinish || 'matte'] || MATERIAL_FINISH_PROPS.matte;

  const isWallSelected = selectedTarget?.kind === 'wall' && selectedTarget.roomId === id;
  const isFloorSelected = selectedTarget?.kind === 'floor' && selectedTarget.roomId === id;

  const handleWallClick = (e) => {
    if (readOnly) return;
    e.stopPropagation();
    onSelectTarget({ kind: 'wall', roomId: id });
  };

  const handleFloorClick = (e) => {
    if (readOnly) return;
    e.stopPropagation();
    onSelectTarget({ kind: 'floor', roomId: id });
  };

  return (
    <group position={[x, 0, z]}>
      {/* Floor */}
      <mesh position={[0, -0.05, 0]} receiveShadow onClick={handleFloorClick}>
        <boxGeometry args={[width, 0.1, length]} />
        <meshStandardMaterial
          color={floorColor || '#d6b892'}
          {...floorProps}
          emissive={isFloorSelected ? '#10b981' : '#000000'}
          emissiveIntensity={isFloorSelected ? 0.08 : 0}
        />
      </mesh>

      {isMultiRoom && isActive && (
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.min(width, length) * 0.46, Math.min(width, length) * 0.48, 4]} />
          <meshBasicMaterial color="#10b981" transparent opacity={0.35} />
        </mesh>
      )}

      {/* Back Wall (-Z) */}
      <mesh
        position={[0, cutawayWallH / 2, -length / 2 - wallThickness / 2]}
        receiveShadow
        castShadow
        onClick={handleWallClick}
      >
        <boxGeometry args={[width + wallThickness * 2, cutawayWallH, wallThickness]} />
        <meshStandardMaterial
          color={wallColor || '#f5f5f4'}
          {...wallProps}
          emissive={isWallSelected ? '#10b981' : '#000000'}
          emissiveIntensity={isWallSelected ? 0.1 : 0}
        />
      </mesh>

      {/* Left Wall (-X) */}
      <mesh
        position={[-width / 2 - wallThickness / 2, cutawayWallH / 2, 0]}
        receiveShadow
        castShadow
        onClick={handleWallClick}
      >
        <boxGeometry args={[wallThickness, cutawayWallH, length]} />
        <meshStandardMaterial
          color={wallColor || '#f5f5f4'}
          {...wallProps}
          emissive={isWallSelected ? '#10b981' : '#000000'}
          emissiveIntensity={isWallSelected ? 0.1 : 0}
        />
      </mesh>

      {/* Optional 4-wall toggle */}
      {showAllWalls && (
        <>
          <mesh
            position={[0, wallHeight / 2, length / 2 + wallThickness / 2]}
            receiveShadow
            castShadow
            onClick={handleWallClick}
          >
            <boxGeometry args={[width + wallThickness * 2, wallHeight, wallThickness]} />
            <meshStandardMaterial
              color={wallColor || '#f5f5f4'}
              {...wallProps}
              emissive={isWallSelected ? '#10b981' : '#000000'}
              emissiveIntensity={isWallSelected ? 0.1 : 0}
            />
          </mesh>
          <mesh
            position={[width / 2 + wallThickness / 2, wallHeight / 2, 0]}
            receiveShadow
            castShadow
            onClick={handleWallClick}
          >
            <boxGeometry args={[wallThickness, wallHeight, length]} />
            <meshStandardMaterial
              color={wallColor || '#f5f5f4'}
              {...wallProps}
              emissive={isWallSelected ? '#10b981' : '#000000'}
              emissiveIntensity={isWallSelected ? 0.1 : 0}
            />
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
  const selectedTarget = useRoomStore((s) => s.selectedTarget);
  const lightingMode = useRoomStore((s) => s.lightingMode);
  const cameraMode = useRoomStore((s) => s.cameraMode);
  const showAllWalls = useRoomStore((s) => s.showAllWalls);
  const snapToGrid = useRoomStore((s) => s.snapToGrid);
  const wallSnap = useRoomStore((s) => s.wallSnap);
  const setSelectedItemId = useRoomStore((s) => s.setSelectedItemId);
  const setSelectedTarget = useRoomStore((s) => s.setSelectedTarget);
  const setCameraMode = useRoomStore((s) => s.setCameraMode);
  const toggleShowAllWalls = useRoomStore((s) => s.toggleShowAllWalls);
  const toggleSnapToGrid = useRoomStore((s) => s.toggleSnapToGrid);
  const toggleWallSnap = useRoomStore((s) => s.toggleWallSnap);
  const updateItem = useRoomStore((s) => s.updateItem);
  const commitItemsSnapshot = useRoomStore((s) => s.commitItemsSnapshot);

  const isNight = lightingMode === 'night';
  const isWalkthrough = cameraMode === 'walkthrough';
  const collidingIds = getCollidingItemIds(items);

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
    if (readOnly || isWalkthrough) return;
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

    let candidate = { ...item, x: nextX, z: nextZ };
    if (wallSnap) {
      candidate = snapItemToWalls(candidate, rooms, 0.16);
    }

    const clamped = clampItemToRoom(candidate, rooms);
    updateItem(draggingId, { x: clamped.x, z: clamped.z }, false);
  };

  return (
    <div className="relative h-full w-full select-none overflow-hidden">
      <div className="absolute left-4 top-4 z-10 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setCameraMode(isWalkthrough ? 'orbit' : 'walkthrough')}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shadow-sm transition ${
            isWalkthrough
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : 'border-slate-200 bg-white/95 text-slate-700 hover:bg-slate-50'
          }`}
          title="Switch between Orbit camera and 1.6m First-Person Walkthrough"
        >
          {isWalkthrough ? <Footprints className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {isWalkthrough ? 'Walkthrough (1.6m)' : 'Orbit Camera'}
        </button>

        <button
          onClick={toggleShowAllWalls}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-sm transition ${
            showAllWalls
              ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 bg-white/95 text-slate-700 hover:bg-slate-50'
          }`}
          title="Toggle between cutaway walls and 4 full walls"
        >
          <Layers className="h-3.5 w-3.5" />
          Walls: {showAllWalls ? '4 Full' : 'Cutaway'}
        </button>

        {!readOnly && !isWalkthrough && (
          <>
            <button
              onClick={toggleSnapToGrid}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-sm transition ${
                snapToGrid
                  ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white/95 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
              Grid: {snapToGrid ? '0.1m' : 'Off'}
            </button>
            <button
              onClick={toggleWallSnap}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-sm transition ${
                wallSnap
                  ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white/95 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Magnet className="h-3.5 w-3.5" />
              Wall Snap: {wallSnap ? 'On' : 'Off'}
            </button>
          </>
        )}

        <span className="rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1.5 text-xs text-slate-500 shadow-sm">
          {isWalkthrough
            ? 'Click view to lock cursor · WASD to walk · Esc to unlock'
            : readOnly
            ? 'Drag to orbit · Scroll to zoom'
            : 'Drag furniture to move · Click wall/floor to inspect'}
        </span>
      </div>

      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{
          position: [centerX + camDist * 0.65, camDist * 0.72, centerZ + camDist * 0.85],
          fov: 45,
        }}
        onCreated={({ gl }) => {
          if (onCanvasCreated) onCanvasCreated(gl.domElement);
        }}
        onPointerMissed={() => {
          if (!readOnly && !draggingId && !isWalkthrough) setSelectedTarget(null);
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
            selectedTarget={selectedTarget}
            onSelectTarget={setSelectedTarget}
            readOnly={readOnly}
          />
        ))}

        {items.map((item) => (
          <Furniture3D
            key={item.instanceId}
            item={item}
            isSelected={item.instanceId === selectedItemId}
            isColliding={collidingIds.has(item.instanceId)}
            lightingMode={lightingMode}
            onSelect={setSelectedItemId}
            onDragStart={handleItemDragStart}
            readOnly={readOnly}
          />
        ))}

        {isWalkthrough ? (
          <FirstPersonController bounds={bounds} centerX={centerX} centerZ={centerZ} />
        ) : (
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
        )}
      </Canvas>
    </div>
  );
}
