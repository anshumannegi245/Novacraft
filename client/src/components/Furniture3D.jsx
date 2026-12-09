import React from 'react';

const FINISH_PROPS = {
  wood: { roughness: 0.58, metalness: 0.06 },
  fabric: { roughness: 0.94, metalness: 0.0 },
  marble: { roughness: 0.16, metalness: 0.18 },
  matte: { roughness: 0.82, metalness: 0.02 },
};

export default function Furniture3D({
  item,
  isSelected,
  isColliding,
  lightingMode,
  onSelect,
  onDragStart,
  readOnly,
}) {
  const { w, d, h } = item.dimensions;
  const color = isColliding ? '#ef4444' : item.color || '#64748b';
  const finishProps = FINISH_PROPS[item.finish || 'matte'] || FINISH_PROPS.matte;
  const rotationY = -((item.rotation || 0) * Math.PI) / 180;
  const isNight = lightingMode === 'night';

  const handlePointerDown = (e) => {
    if (readOnly) return;
    e.stopPropagation();
    onSelect(item.instanceId);
    if (onDragStart) onDragStart(item.instanceId, e);
  };

  const renderMesh = () => {
    switch (item.type) {
      case 'sofa': {
        const legH = 0.1;
        const baseH = 0.24;
        const seatH = 0.14;
        const backH = h - legH;
        const armW = 0.16;
        const backD = 0.2;
        return (
          <group>
            {/* Legs */}
            {[
              [-w / 2 + 0.08, legH / 2, -d / 2 + 0.08],
              [w / 2 - 0.08, legH / 2, -d / 2 + 0.08],
              [-w / 2 + 0.08, legH / 2, d / 2 - 0.08],
              [w / 2 - 0.08, legH / 2, d / 2 - 0.08],
            ].map((pos, idx) => (
              <mesh key={idx} position={pos} castShadow receiveShadow>
                <cylinderGeometry args={[0.025, 0.02, legH, 10]} />
                <meshStandardMaterial color="#334155" roughness={0.6} />
              </mesh>
            ))}
            {/* Base */}
            <mesh position={[0, legH + baseH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, baseH, d]} />
              <meshStandardMaterial color={color} roughness={0.8} />
            </mesh>
            {/* Seat Cushions */}
            <mesh position={[0, legH + baseH + seatH / 2, backD / 2]} castShadow receiveShadow>
              <boxGeometry args={[w - armW * 2 - 0.02, seatH, d - backD - 0.02]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            {/* Backrest */}
            <mesh position={[0, legH + backH / 2, -d / 2 + backD / 2]} castShadow receiveShadow>
              <boxGeometry args={[w, backH, backD]} />
              <meshStandardMaterial color={color} roughness={0.82} />
            </mesh>
            {/* Armrests */}
            <mesh position={[-w / 2 + armW / 2, legH + (h * 0.65) / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[armW, h * 0.65, d]} />
              <meshStandardMaterial color={color} roughness={0.82} />
            </mesh>
            <mesh position={[w / 2 - armW / 2, legH + (h * 0.65) / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[armW, h * 0.65, d]} />
              <meshStandardMaterial color={color} roughness={0.82} />
            </mesh>
          </group>
        );
      }

      case 'armchair': {
        const legH = 0.12;
        const armW = 0.13;
        const backD = 0.18;
        return (
          <group>
            {[
              [-w / 2 + 0.08, legH / 2, -d / 2 + 0.08],
              [w / 2 - 0.08, legH / 2, -d / 2 + 0.08],
              [-w / 2 + 0.08, legH / 2, d / 2 - 0.08],
              [w / 2 - 0.08, legH / 2, d / 2 - 0.08],
            ].map((pos, idx) => (
              <mesh key={idx} position={pos} castShadow>
                <cylinderGeometry args={[0.025, 0.018, legH, 10]} />
                <meshStandardMaterial color="#475569" roughness={0.5} />
              </mesh>
            ))}
            <mesh position={[0, legH + 0.18, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.36, d]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            <mesh position={[0, legH + (h - legH) / 2, -d / 2 + backD / 2]} castShadow receiveShadow>
              <boxGeometry args={[w, h - legH, backD]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            <mesh position={[-w / 2 + armW / 2, legH + 0.28, 0]} castShadow>
              <boxGeometry args={[armW, 0.56, d]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            <mesh position={[w / 2 - armW / 2, legH + 0.28, 0]} castShadow>
              <boxGeometry args={[armW, 0.56, d]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
          </group>
        );
      }

      case 'coffee-table': {
        const topT = 0.05;
        const legH = h - topT;
        return (
          <group>
            <mesh position={[0, h - topT / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, topT, d]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
            <mesh position={[0, legH * 0.35, 0]} castShadow receiveShadow>
              <boxGeometry args={[w * 0.86, 0.025, d * 0.78]} />
              <meshStandardMaterial color={color} roughness={0.6} />
            </mesh>
            {[
              [-w / 2 + 0.06, legH / 2, -d / 2 + 0.06],
              [w / 2 - 0.06, legH / 2, -d / 2 + 0.06],
              [-w / 2 + 0.06, legH / 2, d / 2 - 0.06],
              [w / 2 - 0.06, legH / 2, d / 2 - 0.06],
            ].map((pos, idx) => (
              <mesh key={idx} position={pos} castShadow>
                <cylinderGeometry args={[0.025, 0.018, legH, 10]} />
                <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.3} />
              </mesh>
            ))}
          </group>
        );
      }

      case 'tv-unit': {
        const cabH = h * 0.8;
        return (
          <group>
            <mesh position={[0, cabH / 2 + 0.06, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, cabH, d]} />
              <meshStandardMaterial color={color} roughness={0.6} />
            </mesh>
            {/* TV Stand */}
            <mesh position={[0, cabH + 0.1, 0]} castShadow>
              <boxGeometry args={[0.3, 0.08, 0.14]} />
              <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
            </mesh>
            {/* Flat-screen TV */}
            <mesh position={[0, cabH + 0.44, -0.02]} castShadow>
              <boxGeometry args={[w * 0.72, 0.62, 0.04]} />
              <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={0.6} />
            </mesh>
          </group>
        );
      }

      case 'bed': {
        const frameH = 0.24;
        const mattH = 0.22;
        return (
          <group>
            {/* Bed Frame */}
            <mesh position={[0, frameH / 2 + 0.06, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, frameH, d]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
            </mesh>
            {/* Headboard */}
            <mesh position={[0, h / 2, -d / 2 + 0.06]} castShadow receiveShadow>
              <boxGeometry args={[w, h, 0.12]} />
              <meshStandardMaterial color={color} roughness={0.75} />
            </mesh>
            {/* Mattress */}
            <mesh position={[0, frameH + 0.06 + mattH / 2, 0.04]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.08, mattH, d - 0.14]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.9} />
            </mesh>
            {/* Duvet */}
            <mesh position={[0, frameH + 0.08 + mattH, d * 0.15]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.04, 0.07, d * 0.62]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            {/* Pillows */}
            <mesh position={[-w * 0.24, frameH + 0.1 + mattH, -d / 2 + 0.3]} castShadow>
              <boxGeometry args={[w * 0.36, 0.1, 0.32]} />
              <meshStandardMaterial color="#ffffff" roughness={0.9} />
            </mesh>
            <mesh position={[w * 0.24, frameH + 0.1 + mattH, -d / 2 + 0.3]} castShadow>
              <boxGeometry args={[w * 0.36, 0.1, 0.32]} />
              <meshStandardMaterial color="#ffffff" roughness={0.9} />
            </mesh>
          </group>
        );
      }

      case 'nightstand': {
        return (
          <group>
            <mesh position={[0, h / 2 + 0.04, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h - 0.08, d]} />
              <meshStandardMaterial color={color} roughness={0.6} />
            </mesh>
            <mesh position={[0, h * 0.72, d / 2 + 0.01]} castShadow>
              <boxGeometry args={[w * 0.84, h * 0.28, 0.02]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
            <mesh position={[0, h * 0.72, d / 2 + 0.03]}>
              <boxGeometry args={[0.1, 0.02, 0.02]} />
              <meshStandardMaterial color="#334155" metalness={0.6} />
            </mesh>
          </group>
        );
      }

      case 'wardrobe': {
        return (
          <group>
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={color} roughness={0.65} />
            </mesh>
            {/* Door seam */}
            <mesh position={[0, h / 2, d / 2 + 0.005]}>
              <boxGeometry args={[0.015, h - 0.1, 0.01]} />
              <meshStandardMaterial color="#64748b" />
            </mesh>
            {/* Handles */}
            <mesh position={[-0.06, h * 0.52, d / 2 + 0.02]}>
              <boxGeometry args={[0.02, 0.22, 0.025]} />
              <meshStandardMaterial color="#334155" metalness={0.5} />
            </mesh>
            <mesh position={[0.06, h * 0.52, d / 2 + 0.02]}>
              <boxGeometry args={[0.02, 0.22, 0.025]} />
              <meshStandardMaterial color="#334155" metalness={0.5} />
            </mesh>
          </group>
        );
      }

      case 'desk': {
        const topT = 0.04;
        const legH = h - topT;
        return (
          <group>
            <mesh position={[0, h - topT / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, topT, d]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
            {/* Legs */}
            {[
              [-w / 2 + 0.05, legH / 2, -d / 2 + 0.05],
              [w / 2 - 0.05, legH / 2, -d / 2 + 0.05],
              [-w / 2 + 0.05, legH / 2, d / 2 - 0.05],
              [w / 2 - 0.05, legH / 2, d / 2 - 0.05],
            ].map((pos, idx) => (
              <mesh key={idx} position={pos} castShadow>
                <boxGeometry args={[0.045, legH, 0.045]} />
                <meshStandardMaterial color="#1e293b" metalness={0.4} roughness={0.4} />
              </mesh>
            ))}
            {/* Monitor */}
            <mesh position={[0, h + 0.08, -d * 0.26]} castShadow>
              <cylinderGeometry args={[0.02, 0.04, 0.16, 8]} />
              <meshStandardMaterial color="#334155" metalness={0.5} />
            </mesh>
            <mesh position={[0, h + 0.28, -d * 0.26]} castShadow>
              <boxGeometry args={[0.56, 0.34, 0.03]} />
              <meshStandardMaterial color="#0f172a" roughness={0.25} />
            </mesh>
          </group>
        );
      }

      case 'office-chair': {
        const seatY = 0.46;
        return (
          <group>
            {/* 5-star base */}
            <mesh position={[0, 0.04, 0]} castShadow>
              <cylinderGeometry args={[0.26, 0.28, 0.05, 5]} />
              <meshStandardMaterial color="#334155" metalness={0.5} />
            </mesh>
            <mesh position={[0, seatY / 2, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, seatY, 10]} />
              <meshStandardMaterial color="#1e293b" metalness={0.6} />
            </mesh>
            {/* Seat */}
            <mesh position={[0, seatY, 0]} castShadow receiveShadow>
              <boxGeometry args={[w * 0.8, 0.08, d * 0.8]} />
              <meshStandardMaterial color={color} roughness={0.8} />
            </mesh>
            {/* Backrest */}
            <mesh position={[0, seatY + 0.3, -d * 0.34]} castShadow>
              <boxGeometry args={[w * 0.72, 0.52, 0.07]} />
              <meshStandardMaterial color={color} roughness={0.8} />
            </mesh>
          </group>
        );
      }

      case 'bookshelf': {
        const shelfCount = 4;
        return (
          <group>
            {/* Side panels */}
            <mesh position={[-w / 2 + 0.02, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.04, h, d]} />
              <meshStandardMaterial color={color} roughness={0.65} />
            </mesh>
            <mesh position={[w / 2 - 0.02, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.04, h, d]} />
              <meshStandardMaterial color={color} roughness={0.65} />
            </mesh>
            {/* Back panel */}
            <mesh position={[0, h / 2, -d / 2 + 0.01]} castShadow receiveShadow>
              <boxGeometry args={[w, h, 0.02]} />
              <meshStandardMaterial color={color} roughness={0.75} />
            </mesh>
            {/* Shelves */}
            {Array.from({ length: shelfCount + 1 }).map((_, idx) => {
              const y = (idx / shelfCount) * (h - 0.04) + 0.02;
              return (
                <mesh key={idx} position={[0, y, 0]} castShadow receiveShadow>
                  <boxGeometry args={[w - 0.04, 0.035, d]} />
                  <meshStandardMaterial color={color} roughness={0.6} />
                </mesh>
              );
            })}
            {/* Decorative books */}
            <mesh position={[-w * 0.22, h * 0.58, 0.02]} castShadow>
              <boxGeometry args={[0.18, 0.24, d * 0.65]} />
              <meshStandardMaterial color="#059669" roughness={0.7} />
            </mesh>
            <mesh position={[w * 0.16, h * 0.34, 0.02]} castShadow>
              <boxGeometry args={[0.22, 0.22, d * 0.65]} />
              <meshStandardMaterial color="#475569" roughness={0.7} />
            </mesh>
          </group>
        );
      }

      case 'rug': {
        return (
          <mesh position={[0, 0.01, 0]} receiveShadow>
            <boxGeometry args={[w, 0.02, d]} />
            <meshStandardMaterial color={color} roughness={0.95} />
          </mesh>
        );
      }

      case 'plant': {
        return (
          <group>
            {/* Pot */}
            <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.16, 0.12, 0.36, 16]} />
              <meshStandardMaterial color="#b45309" roughness={0.75} />
            </mesh>
            {/* Trunk */}
            <mesh position={[0, 0.52, 0]} castShadow>
              <cylinderGeometry args={[0.025, 0.035, 0.45, 8]} />
              <meshStandardMaterial color="#78350f" roughness={0.9} />
            </mesh>
            {/* Foliage spheres */}
            <mesh position={[0, 0.85, 0]} castShadow>
              <sphereGeometry args={[0.22, 16, 16]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            <mesh position={[-0.12, 0.74, 0.08]} castShadow>
              <sphereGeometry args={[0.14, 14, 14]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            <mesh position={[0.13, 0.78, -0.07]} castShadow>
              <sphereGeometry args={[0.15, 14, 14]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
          </group>
        );
      }

      case 'floor-lamp': {
        return (
          <group>
            {/* Base */}
            <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.17, 0.18, 0.05, 18]} />
              <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
            </mesh>
            {/* Pole */}
            <mesh position={[0, (h - 0.35) / 2, 0]} castShadow>
              <cylinderGeometry args={[0.018, 0.018, h - 0.35, 10]} />
              <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.3} />
            </mesh>
            {/* Lampshade */}
            <mesh position={[0, h - 0.2, 0]} castShadow>
              <cylinderGeometry args={[0.13, 0.21, 0.32, 20, 1, true]} />
              <meshStandardMaterial
                color={color}
                roughness={0.6}
                emissive={isNight ? '#fbbf24' : '#000000'}
                emissiveIntensity={isNight ? 0.65 : 0}
                side={2}
              />
            </mesh>
            {/* Inner glowing bulb */}
            <mesh position={[0, h - 0.22, 0]}>
              <sphereGeometry args={[0.05, 12, 12]} />
              <meshStandardMaterial
                color="#fef3c7"
                emissive="#fbbf24"
                emissiveIntensity={isNight ? 2.2 : 0.3}
              />
            </mesh>
            {/* Warm Night Point Light */}
            {isNight && (
              <pointLight
                position={[0, h - 0.25, 0]}
                color="#fbbf24"
                intensity={3.2}
                distance={6.5}
                decay={1.8}
                castShadow
              />
            )}
          </group>
        );
      }

      default:
        return (
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial color={color} roughness={0.7} />
          </mesh>
        );
    }
  };

  return (
    <group
      position={[item.x, 0, item.z]}
      rotation={[0, rotationY, 0]}
      onPointerDown={handlePointerDown}
      onPointerOver={(e) => {
        if (!readOnly) {
          e.stopPropagation();
          document.body.style.cursor = 'grab';
        }
      }}
      onPointerOut={() => {
        if (!readOnly) document.body.style.cursor = 'auto';
      }}
    >
      {renderMesh()}

      {isColliding && !readOnly && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.max(w, d) * 0.58, Math.max(w, d) * 0.67, 32]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.92} />
        </mesh>
      )}

      {isSelected && !isColliding && !readOnly && (
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.max(w, d) * 0.55, Math.max(w, d) * 0.62, 32]} />
          <meshBasicMaterial color="#10b981" transparent opacity={0.85} />
        </mesh>
      )}

      {/* Hidden invisible material finish metadata applied via group key */}
      {finishProps && null}
    </group>
  );
}
