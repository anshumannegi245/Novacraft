import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Stage, Layer, Rect, Line, Circle, Group, Text, Image as KonvaImage } from 'react-konva';
import { Grid, Lock, Magnet, Unlock, X } from 'lucide-react';
import useRoomStore, {
  clampItemToRoom,
  getCollidingItemIds,
  getHouseBounds,
  snapItemToWalls,
} from '../store/useRoomStore';

const BASE_SCALE = 90; // 1m = 90px

const shadeColor = (hex, percent) => {
  try {
    const clean = hex.replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + percent));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + percent));
    const b = Math.min(255, Math.max(0, (num & 0x0000ff) + percent));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  } catch {
    return hex;
  }
};

function FurnitureSilhouette({ item, scale }) {
  const w = item.dimensions.w * scale;
  const d = item.dimensions.d * scale;
  const hw = w / 2;
  const hd = d / 2;
  const fill = item.color || '#64748b';
  const stroke = shadeColor(fill, -35);
  const light = shadeColor(fill, 30);

  switch (item.type) {
    case 'sofa': {
      const armW = Math.min(w * 0.12, 16);
      const backD = Math.min(d * 0.26, 22);
      return (
        <Group>
          <Rect x={-hw} y={-hd} width={w} height={d} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={6} />
          <Rect x={-hw + 2} y={-hd + 2} width={w - 4} height={backD} fill={shadeColor(fill, -18)} cornerRadius={4} />
          <Rect x={-hw + 2} y={-hd + 2} width={armW} height={d - 4} fill={shadeColor(fill, -14)} cornerRadius={4} />
          <Rect x={hw - armW - 2} y={-hd + 2} width={armW} height={d - 4} fill={shadeColor(fill, -14)} cornerRadius={4} />
          <Line points={[-w * 0.12, -hd + backD, -w * 0.12, hd - 3]} stroke={stroke} strokeWidth={1} opacity={0.6} />
          <Line points={[w * 0.12, -hd + backD, w * 0.12, hd - 3]} stroke={stroke} strokeWidth={1} opacity={0.6} />
        </Group>
      );
    }

    case 'armchair': {
      const armW = w * 0.16;
      const backD = d * 0.24;
      return (
        <Group>
          <Rect x={-hw} y={-hd} width={w} height={d} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={8} />
          <Rect x={-hw + 2} y={-hd + 2} width={w - 4} height={backD} fill={shadeColor(fill, -18)} cornerRadius={5} />
          <Rect x={-hw + 2} y={-hd + 2} width={armW} height={d - 4} fill={shadeColor(fill, -14)} cornerRadius={5} />
          <Rect x={hw - armW - 2} y={-hd + 2} width={armW} height={d - 4} fill={shadeColor(fill, -14)} cornerRadius={5} />
        </Group>
      );
    }

    case 'bed': {
      const pillowW = w * 0.36;
      const pillowD = d * 0.16;
      return (
        <Group>
          <Rect x={-hw} y={-hd} width={w} height={d} fill="#f8fafc" stroke={stroke} strokeWidth={1.5} cornerRadius={5} />
          <Rect x={-hw} y={-hd} width={w} height={d * 0.07} fill={shadeColor(fill, -25)} cornerRadius={3} />
          <Rect x={-hw + 3} y={-hd + d * 0.28} width={w - 6} height={d * 0.7 - 3} fill={fill} cornerRadius={4} />
          <Line points={[-hw + 3, -hd + d * 0.36, hw - 3, -hd + d * 0.36]} stroke={light} strokeWidth={2} />
          <Rect x={-hw + w * 0.09} y={-hd + d * 0.1} width={pillowW} height={pillowD} fill="#ffffff" stroke="#cbd5e1" strokeWidth={1} cornerRadius={4} />
          <Rect x={hw - w * 0.09 - pillowW} y={-hd + d * 0.1} width={pillowW} height={pillowD} fill="#ffffff" stroke="#cbd5e1" strokeWidth={1} cornerRadius={4} />
        </Group>
      );
    }

    case 'desk': {
      return (
        <Group>
          <Rect x={-hw} y={-hd} width={w} height={d} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={4} />
          <Rect x={-w * 0.24} y={-hd + d * 0.25} width={w * 0.48} height={d * 0.55} fill="#1e293b" opacity={0.18} cornerRadius={3} />
          <Rect x={-w * 0.18} y={-hd + d * 0.12} width={w * 0.36} height={Math.max(4, d * 0.08)} fill="#334155" cornerRadius={2} />
        </Group>
      );
    }

    case 'office-chair': {
      const r = Math.min(hw, hd);
      return (
        <Group>
          <Line points={[-r * 0.85, 0, r * 0.85, 0]} stroke="#475569" strokeWidth={2} />
          <Line points={[0, -r * 0.85, 0, r * 0.85]} stroke="#475569" strokeWidth={2} />
          <Circle x={0} y={0} radius={r * 0.72} fill={fill} stroke={stroke} strokeWidth={1.5} />
          <Rect x={-r * 0.65} y={-r * 0.85} width={r * 1.3} height={r * 0.3} fill={shadeColor(fill, -20)} cornerRadius={4} />
        </Group>
      );
    }

    case 'coffee-table': {
      return (
        <Group>
          <Rect x={-hw} y={-hd} width={w} height={d} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={6} />
          <Rect x={-hw + 6} y={-hd + 6} width={w - 12} height={d - 12} stroke={light} strokeWidth={1} opacity={0.6} cornerRadius={3} />
        </Group>
      );
    }

    case 'tv-unit': {
      return (
        <Group>
          <Rect x={-hw} y={-hd} width={w} height={d} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={3} />
          <Rect x={-w * 0.38} y={-3} width={w * 0.76} height={6} fill="#0f172a" cornerRadius={2} />
        </Group>
      );
    }

    case 'nightstand': {
      return (
        <Group>
          <Rect x={-hw} y={-hd} width={w} height={d} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={4} />
          <Rect x={-w * 0.15} y={hd - 4} width={w * 0.3} height={2.5} fill={stroke} cornerRadius={1} />
        </Group>
      );
    }

    case 'wardrobe': {
      return (
        <Group>
          <Rect x={-hw} y={-hd} width={w} height={d} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={3} />
          <Line points={[0, -hd + 2, 0, hd - 2]} stroke={stroke} strokeWidth={1} />
          <Line points={[-hw + 4, hd - 4, hw - 4, hd - 4]} stroke={stroke} strokeWidth={1.5} opacity={0.45} />
        </Group>
      );
    }

    case 'bookshelf': {
      return (
        <Group>
          <Rect x={-hw} y={-hd} width={w} height={d} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={2} />
          <Line points={[-hw + 2, 0, hw - 2, 0]} stroke={stroke} strokeWidth={1} opacity={0.6} />
          <Line points={[-w * 0.25, -hd + 2, -w * 0.25, hd - 2]} stroke={stroke} strokeWidth={1} opacity={0.5} />
          <Line points={[w * 0.25, -hd + 2, w * 0.25, hd - 2]} stroke={stroke} strokeWidth={1} opacity={0.5} />
        </Group>
      );
    }

    case 'rug': {
      return (
        <Group>
          <Rect x={-hw} y={-hd} width={w} height={d} fill={fill} stroke={stroke} strokeWidth={1} opacity={0.78} cornerRadius={2} />
          <Rect x={-hw + 8} y={-hd + 8} width={Math.max(4, w - 16)} height={Math.max(4, d - 16)} stroke={light} strokeWidth={1.2} dash={[6, 4]} opacity={0.8} />
        </Group>
      );
    }

    case 'plant': {
      const r = Math.min(hw, hd);
      return (
        <Group>
          <Circle x={0} y={0} radius={r * 0.65} fill="#9a6b4c" stroke="#7c5238" strokeWidth={1.5} />
          <Circle x={-r * 0.35} y={-r * 0.25} radius={r * 0.45} fill={fill} stroke={stroke} strokeWidth={1} />
          <Circle x={r * 0.35} y={-r * 0.2} radius={r * 0.42} fill={light} stroke={stroke} strokeWidth={1} />
          <Circle x={0} y={r * 0.35} radius={r * 0.44} fill={fill} stroke={stroke} strokeWidth={1} />
          <Circle x={0} y={-r * 0.05} radius={r * 0.32} fill={light} />
        </Group>
      );
    }

    case 'floor-lamp': {
      const r = Math.min(hw, hd);
      return (
        <Group>
          <Circle x={0} y={0} radius={r * 0.85} fill={fill} stroke={stroke} strokeWidth={1.5} opacity={0.9} />
          <Circle x={0} y={0} radius={r * 0.35} fill="#fef3c7" stroke="#f59e0b" strokeWidth={1} />
        </Group>
      );
    }

    default:
      return <Rect x={-hw} y={-hd} width={w} height={d} fill={fill} stroke={stroke} strokeWidth={1.5} cornerRadius={4} />;
  }
}

export default function Canvas2D({ stageRef, readOnly = false }) {
  const containerRef = useRef(null);
  const [size, setSize] = useState({ width: 800, height: 600 });
  const [cursorStyle, setCursorStyle] = useState('default');

  const rooms = useRoomStore((s) => s.rooms);
  const activeRoomId = useRoomStore((s) => s.activeRoomId);
  const items = useRoomStore((s) => s.items);
  const selectedItemId = useRoomStore((s) => s.selectedItemId);
  const snapToGrid = useRoomStore((s) => s.snapToGrid);
  const wallSnap = useRoomStore((s) => s.wallSnap);
  const setSelectedItemId = useRoomStore((s) => s.setSelectedItemId);
  const setSelectedTarget = useRoomStore((s) => s.setSelectedTarget);
  const toggleSnapToGrid = useRoomStore((s) => s.toggleSnapToGrid);
  const toggleWallSnap = useRoomStore((s) => s.toggleWallSnap);
  const updateItem = useRoomStore((s) => s.updateItem);
  const commitItemsSnapshot = useRoomStore((s) => s.commitItemsSnapshot);

  const blueprintOverlay = useRoomStore((s) => s.blueprintOverlay);
  const updateBlueprintOverlay = useRoomStore((s) => s.updateBlueprintOverlay);
  const clearBlueprintOverlay = useRoomStore((s) => s.clearBlueprintOverlay);
  const [blueprintImg, setBlueprintImg] = useState(null);

  useEffect(() => {
    if (!blueprintOverlay?.dataUrl) {
      setBlueprintImg(null);
      return;
    }
    const img = new window.Image();
    img.onload = () => setBlueprintImg(img);
    img.src = blueprintOverlay.dataUrl;
  }, [blueprintOverlay?.dataUrl]);

  const collidingIds = getCollidingItemIds(items);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setSize({
          width: Math.max(300, entry.contentRect.width),
          height: Math.max(300, entry.contentRect.height),
        });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const bounds = getHouseBounds(rooms);
  const houseW = Math.max(1, bounds.maxX - bounds.minX);
  const houseL = Math.max(1, bounds.maxZ - bounds.minZ);
  const houseCenterX = (bounds.minX + bounds.maxX) / 2;
  const houseCenterZ = (bounds.minZ + bounds.maxZ) / 2;

  const padding = 100;
  const maxFitScaleX = (size.width - padding) / houseW;
  const maxFitScaleY = (size.height - padding) / houseL;
  const scale = Math.min(BASE_SCALE, maxFitScaleX, maxFitScaleY);

  const originX = size.width / 2 - houseCenterX * scale;
  const originY = size.height / 2 - houseCenterZ * scale;

  const sortedItems = [...items].sort((a, b) => {
    if (a.type === 'rug' && b.type !== 'rug') return -1;
    if (a.type !== 'rug' && b.type === 'rug') return 1;
    return 0;
  });

  const handleStageMouseDown = (e) => {
    if (e.target === e.target.getStage()) {
      setSelectedItemId(null);
    }
  };

  const handleDragMove = useCallback(
    (item, e) => {
      if (readOnly) return;
      const node = e.target;
      let nextX = (node.x() - originX) / scale;
      let nextZ = (node.y() - originY) / scale;

      if (snapToGrid) {
        nextX = Math.round(nextX * 10) / 10;
        nextZ = Math.round(nextZ * 10) / 10;
      }

      let candidate = { ...item, x: nextX, z: nextZ };
      if (wallSnap) {
        candidate = snapItemToWalls(candidate, rooms, 0.16);
      }
      const clamped = clampItemToRoom(candidate, rooms);
      node.x(originX + clamped.x * scale);
      node.y(originY + clamped.z * scale);
      updateItem(item.instanceId, { x: clamped.x, z: clamped.z }, false);
    },
    [originX, originY, scale, snapToGrid, wallSnap, rooms, updateItem, readOnly]
  );

  const handleDragEnd = useCallback(() => {
    if (readOnly) return;
    setCursorStyle('grab');
    commitItemsSnapshot();
  }, [commitItemsSnapshot, readOnly]);

  const handleRotateDrag = useCallback(
    (item, e) => {
      if (readOnly) return;
      e.cancelBubble = true;
      const stage = e.target.getStage();
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const itemCenterX = originX + item.x * scale;
      const itemCenterY = originY + item.z * scale;
      const angleRad = Math.atan2(pointer.y - itemCenterY, pointer.x - itemCenterX);
      let deg = ((angleRad * 180) / Math.PI + 90 + 360) % 360;
      if (snapToGrid) {
        deg = Math.round(deg / 5) * 5;
      } else {
        deg = Math.round(deg);
      }
      updateItem(item.instanceId, { rotation: deg % 360 }, false);
    },
    [originX, originY, scale, snapToGrid, updateItem, readOnly]
  );

  const houseLeftPx = originX + bounds.minX * scale;
  const houseTopPx = originY + bounds.minZ * scale;
  const housePxW = houseW * scale;
  const housePxH = houseL * scale;

  return (
    <div
      ref={containerRef}
      style={{ cursor: cursorStyle }}
      className="relative h-full w-full bg-stone-100/80 select-none overflow-hidden"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {!readOnly && (
        <div className="absolute left-4 top-4 z-10 flex flex-wrap items-center gap-2">
          <button
            onClick={toggleSnapToGrid}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-sm transition ${
              snapToGrid
                ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
            title="Toggle 0.1m grid snapping"
          >
            <Grid className="h-3.5 w-3.5" />
            Grid: {snapToGrid ? '0.1m' : 'Off'}
          </button>
          <button
            onClick={toggleWallSnap}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-sm transition ${
              wallSnap
                ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
            title="Toggle magnetic wall-snapping"
          >
            <Magnet className="h-3.5 w-3.5" />
            Wall Snap: {wallSnap ? 'On' : 'Off'}
          </button>
          <span className="rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1.5 text-xs text-slate-500 shadow-sm">
            1m = {Math.round(scale)}px
          </span>
        </div>
      )}

      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        onMouseDown={handleStageMouseDown}
        onTouchStart={handleStageMouseDown}
      >
        <Layer>
          {/* Overall House Dimension Labels */}
          <Group listening={false}>
            <Line points={[houseLeftPx, houseTopPx - 22, houseLeftPx + housePxW, houseTopPx - 22]} stroke="#64748b" strokeWidth={1} />
            <Line points={[houseLeftPx, houseTopPx - 27, houseLeftPx, houseTopPx - 17]} stroke="#64748b" strokeWidth={1} />
            <Line points={[houseLeftPx + housePxW, houseTopPx - 27, houseLeftPx + housePxW, houseTopPx - 17]} stroke="#64748b" strokeWidth={1} />
            <Text
              x={houseLeftPx}
              y={houseTopPx - 38}
              width={housePxW}
              align="center"
              text={`${houseW.toFixed(2)} m`}
              fontSize={12}
              fontFamily="Inter, sans-serif"
              fontStyle="600"
              fill="#475569"
            />

            <Line points={[houseLeftPx - 22, houseTopPx, houseLeftPx - 22, houseTopPx + housePxH]} stroke="#64748b" strokeWidth={1} />
            <Line points={[houseLeftPx - 27, houseTopPx, houseLeftPx - 17, houseTopPx]} stroke="#64748b" strokeWidth={1} />
            <Line points={[houseLeftPx - 27, houseTopPx + housePxH, houseLeftPx - 17, houseTopPx + housePxH]} stroke="#64748b" strokeWidth={1} />
            <Text
              x={houseLeftPx - 42}
              y={houseTopPx + housePxH / 2 + 24}
              rotation={-90}
              text={`${houseL.toFixed(2)} m`}
              fontSize={12}
              fontFamily="Inter, sans-serif"
              fontStyle="600"
              fill="#475569"
            />
          </Group>

          {/* Render Each Room */}
          {rooms.map((r) => {
            const rPxW = r.width * scale;
            const rPxH = r.length * scale;
            const rLeft = originX + (r.x - r.width / 2) * scale;
            const rTop = originY + (r.z - r.length / 2) * scale;
            const isActiveRoom = r.id === activeRoomId && rooms.length > 1;

            const vLines = [];
            for (let m = 0.5; m < r.width; m += 0.5) {
              const x = rLeft + m * scale;
              const isMajor = Math.abs(m - Math.round(m)) < 0.01;
              vLines.push(
                <Line
                  key={`v-${r.id}-${m}`}
                  points={[x, rTop, x, rTop + rPxH]}
                  stroke={isMajor ? '#94a3b8' : '#cbd5e1'}
                  strokeWidth={isMajor ? 0.85 : 0.45}
                  opacity={isMajor ? 0.42 : 0.3}
                  listening={false}
                />
              );
            }

            const hLines = [];
            for (let m = 0.5; m < r.length; m += 0.5) {
              const y = rTop + m * scale;
              const isMajor = Math.abs(m - Math.round(m)) < 0.01;
              hLines.push(
                <Line
                  key={`h-${r.id}-${m}`}
                  points={[rLeft, y, rLeft + rPxW, y]}
                  stroke={isMajor ? '#94a3b8' : '#cbd5e1'}
                  strokeWidth={isMajor ? 0.85 : 0.45}
                  opacity={isMajor ? 0.42 : 0.3}
                  listening={false}
                />
              );
            }

            return (
              <Group key={r.id}>
                <Rect
                  x={rLeft + 3}
                  y={rTop + 5}
                  width={rPxW}
                  height={rPxH}
                  fill="#0f172a"
                  opacity={0.05}
                  listening={false}
                />
                <Rect
                  name="room-floor"
                  x={rLeft}
                  y={rTop}
                  width={rPxW}
                  height={rPxH}
                  fill={r.floorColor || '#d6b892'}
                  stroke={isActiveRoom ? '#10b981' : '#334155'}
                  strokeWidth={isActiveRoom ? 3 : 2}
                  onMouseDown={() => {
                    if (!readOnly) {
                      setSelectedTarget({ kind: 'floor', roomId: r.id });
                    }
                  }}
                  onTouchStart={() => {
                    if (!readOnly) {
                      setSelectedTarget({ kind: 'floor', roomId: r.id });
                    }
                  }}
                />
                {vLines}
                {hLines}
                {rooms.length > 1 && (
                  <Text
                    x={rLeft + 8}
                    y={rTop + 8}
                    text={`${r.name} (${r.width}×${r.length}m)`}
                    fontSize={11}
                    fontFamily="Inter, sans-serif"
                    fontStyle="600"
                    fill="#334155"
                    opacity={0.75}
                    listening={false}
                  />
                )}
              </Group>
            );
          })}

          {/* Blueprint Trace Overlay (Mode 1) */}
          {blueprintOverlay && blueprintImg && (() => {
            const baseW = houseW * scale * (blueprintOverlay.scale || 1);
            const aspect = blueprintImg.naturalHeight / Math.max(1, blueprintImg.naturalWidth);
            const baseH = baseW * aspect;
            return (
              <KonvaImage
                image={blueprintImg}
                x={originX + (blueprintOverlay.x || 0) * scale - baseW / 2}
                y={originY + (blueprintOverlay.z || 0) * scale - baseH / 2}
                width={baseW}
                height={baseH}
                opacity={blueprintOverlay.opacity ?? 0.45}
                draggable={!readOnly && !blueprintOverlay.locked}
                listening={!readOnly && !blueprintOverlay.locked}
                onDragEnd={(e) => {
                  const nx = (e.target.x() + baseW / 2 - originX) / scale;
                  const nz = (e.target.y() + baseH / 2 - originY) / scale;
                  updateBlueprintOverlay({ x: Number(nx.toFixed(2)), z: Number(nz.toFixed(2)) });
                }}
              />
            );
          })()}

          {/* Furniture Items */}
          {sortedItems.map((item) => {
            const isSelected = item.instanceId === selectedItemId;
            const isColliding = collidingIds.has(item.instanceId);
            const itemW = item.dimensions.w * scale;
            const itemD = item.dimensions.d * scale;
            const handleOffset = itemD / 2 + 22;

            return (
              <Group
                key={item.instanceId}
                x={originX + item.x * scale}
                y={originY + item.z * scale}
                rotation={item.rotation}
                draggable={!readOnly}
                onMouseEnter={() => !readOnly && setCursorStyle('grab')}
                onMouseLeave={() => !readOnly && setCursorStyle('default')}
                onMouseDown={(e) => {
                  e.cancelBubble = true;
                  if (!readOnly) {
                    setSelectedItemId(item.instanceId);
                    setCursorStyle('grabbing');
                  }
                }}
                onTouchStart={(e) => {
                  e.cancelBubble = true;
                  if (!readOnly) setSelectedItemId(item.instanceId);
                }}
                onDragStart={() => !readOnly && setCursorStyle('grabbing')}
                onDragMove={(e) => handleDragMove(item, e)}
                onDragEnd={handleDragEnd}
              >
                <FurnitureSilhouette item={item} scale={scale} />

                {/* Red collision warning highlight */}
                {isColliding && (
                  <Rect
                    x={-itemW / 2 - 2}
                    y={-itemD / 2 - 2}
                    width={itemW + 4}
                    height={itemD + 4}
                    fill="#ef4444"
                    opacity={0.18}
                    stroke="#ef4444"
                    strokeWidth={2}
                    cornerRadius={4}
                    listening={false}
                  />
                )}

                {isSelected && !readOnly && (
                  <Group>
                    <Rect
                      x={-itemW / 2 - 4}
                      y={-itemD / 2 - 4}
                      width={itemW + 8}
                      height={itemD + 8}
                      stroke="#10b981"
                      strokeWidth={2}
                      dash={[5, 3]}
                      cornerRadius={4}
                      listening={false}
                    />
                    <Line
                      points={[0, -itemD / 2 - 4, 0, -handleOffset]}
                      stroke="#10b981"
                      strokeWidth={1.5}
                      listening={false}
                    />
                    <Circle
                      x={0}
                      y={-handleOffset}
                      radius={7}
                      fill="#10b981"
                      stroke="#ffffff"
                      strokeWidth={2}
                      draggable
                      onDragMove={(e) => {
                        e.target.x(0);
                        e.target.y(-handleOffset);
                        handleRotateDrag(item, e);
                      }}
                      onDragEnd={(e) => {
                        e.cancelBubble = true;
                        e.target.x(0);
                        e.target.y(-handleOffset);
                        commitItemsSnapshot();
                      }}
                    />
                  </Group>
                )}
              </Group>
            );
          })}
        </Layer>
      </Stage>

      {/* Floating Blueprint Trace Controls */}
      {blueprintOverlay && !readOnly && (
        <div className="absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-md">
          <span className="font-semibold text-emerald-700">Blueprint</span>
          <label className="flex items-center gap-1.5 text-slate-600">
            Opacity
            <input
              type="range"
              min={0.1}
              max={0.9}
              step={0.05}
              value={blueprintOverlay.opacity}
              onChange={(e) => updateBlueprintOverlay({ opacity: Number(e.target.value) })}
              className="w-16 accent-emerald-600"
            />
          </label>
          <label className="flex items-center gap-1.5 text-slate-600">
            Scale
            <input
              type="range"
              min={0.4}
              max={2.5}
              step={0.05}
              value={blueprintOverlay.scale}
              onChange={(e) => updateBlueprintOverlay({ scale: Number(e.target.value) })}
              className="w-16 accent-emerald-600"
            />
          </label>
          <button
            onClick={() => updateBlueprintOverlay({ locked: !blueprintOverlay.locked })}
            className={`flex items-center gap-1 rounded-md border px-2 py-1 font-medium transition ${
              blueprintOverlay.locked
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
            title={blueprintOverlay.locked ? 'Unlock blueprint position' : 'Lock blueprint position'}
          >
            {blueprintOverlay.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
            {blueprintOverlay.locked ? 'Locked' : 'Lock'}
          </button>
          <button
            onClick={clearBlueprintOverlay}
            className="rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
            title="Remove blueprint overlay"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
