import { Canvas } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import { useMemo, useState } from 'react';
import type { RecordT } from '../../api/client';
import { themeColor, themeOrder } from './helpers';

type Props = {
  events: RecordT[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  range: [number, number];
};

const X_SPAN = 20;
const Y_SPACING = 0.7;

function timeToX(year: number, [min, max]: [number, number]) {
  const span = Math.max(1, max - min);
  return ((year - min) / span) * X_SPAN - X_SPAN / 2;
}

function themeToY(theme: string, order: string[]) {
  const idx = order.indexOf(theme);
  if (idx < 0) return 0;
  return (idx - (order.length - 1) / 2) * Y_SPACING;
}

export default function Timeline3D({ events, selectedId, onSelect, range }: Props) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const order = useMemo(() => themeOrder(events), [events]);

  const ticks = useMemo(() => {
    const span = range[1] - range[0];
    const step = span > 5000 ? 1000 : span > 1000 ? 250 : span > 250 ? 50 : 10;
    const start = Math.ceil(range[0] / step) * step;
    const arr: number[] = [];
    for (let y = start; y <= range[1]; y += step) arr.push(y);
    return arr;
  }, [range]);

  return (
    <Canvas
      camera={{ position: [0, 4, 12], fov: 50 }}
      style={{ background: '#0f1115', width: '100%', height: '100%' }}
      frameloop="demand"
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 10, 5]} intensity={0.9} />

      {/* Eixo */}
      <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.01, 0.01, X_SPAN, 8]} />
        <meshStandardMaterial color="#4a5262" />
      </mesh>

      {/* Ticks */}
      {ticks.map(y => (
        <group key={y} position={[timeToX(y, range), 0, 0]}>
          <mesh>
            <boxGeometry args={[0.03, 0.3, 0.03]} />
            <meshBasicMaterial color="#4a5262" />
          </mesh>
          <Text
            position={[0, -0.5, 0]}
            fontSize={0.22}
            color="#7a8394"
            anchorX="center"
            anchorY="middle"
          >
            {y < 0 ? `${-y} AEC` : `${y} EC`}
          </Text>
        </group>
      ))}

      {/* Faixas de tema (linhas guia) */}
      {order.map(t => (
        <mesh key={t} position={[0, themeToY(t, order), 0]}>
          <boxGeometry args={[X_SPAN, 0.005, 0.005]} />
          <meshBasicMaterial color={themeColor(t)} transparent opacity={0.15} />
        </mesh>
      ))}

      {/* Eventos */}
      {events.map(ev => {
        if (!ev.date) return null;
        const x = timeToX(ev.date.start, range);
        const y = themeToY(ev.themes[0] || 'cultura', order);
        const sel = selectedId === ev.id;
        const hov = hoverId === ev.id;
        return (
          <mesh
            key={ev.id}
            position={[x, y, 0]}
            onClick={(e) => { e.stopPropagation(); onSelect(ev.id); }}
            onPointerOver={(e) => { e.stopPropagation(); setHoverId(ev.id); document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { setHoverId(null); document.body.style.cursor = 'default'; }}
          >
            <sphereGeometry args={[sel ? 0.28 : hov ? 0.22 : 0.16, 16, 16]} />
            <meshStandardMaterial
              color={themeColor(ev.themes[0] || 'cultura')}
              emissive={sel ? '#ffffff' : '#000000'}
              emissiveIntensity={sel ? 0.5 : 0}
            />
          </mesh>
        );
      })}

      {/* Label do selecionado */}
      {selectedId && (() => {
        const ev = events.find(e => e.id === selectedId);
        if (!ev || !ev.date) return null;
        const x = timeToX(ev.date.start, range);
        const y = themeToY(ev.themes[0] || 'cultura', order);
        return (
          <Text
            position={[x, y + 0.6, 0]}
            fontSize={0.25}
            color="#ffffff"
            anchorX="center"
          >
            {ev.title}
          </Text>
        );
      })()}

      <OrbitControls
        enablePan
        enableZoom
        minDistance={3}
        maxDistance={30}
        target={[0, 0, 0]}
      />
    </Canvas>
  );
}