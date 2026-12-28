import { Canvas } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import { useMemo, useState } from 'react';
import type { RecordT } from '../../api/client';
import { fmtYear } from '../../api/types';
import { themeColor, themeOrder } from './helpers';

type Props = { events: RecordT[]; selectedId: string | null; onSelect: (id: string) => void; range: [number, number] };
const X_SPAN = 20;
const Y_SPACING = 0.7;
function timeToX(year: number, range: [number, number]) {
  const span = Math.max(1, range[1] - range[0]);
  return ((year - range[0]) / span) * X_SPAN - X_SPAN / 2;
}
function themeToY(theme: string, order: string[]) {
  const index = order.indexOf(theme);
  return index < 0 ? 0 : (index - (order.length - 1) / 2) * Y_SPACING;
}

export default function Timeline3D({ events, selectedId, onSelect, range }: Props) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const order = useMemo(() => themeOrder(events), [events]);
  const ticks = useMemo(() => {
    const span = range[1] - range[0];
    const step = span > 5000 ? 1000 : span > 1000 ? 250 : span > 250 ? 50 : 10;
    const start = Math.ceil(range[0] / step) * step;
    const values: number[] = [];
    for (let year = start; year <= range[1]; year += step) values.push(year);
    return values;
  }, [range]);

  return <Canvas camera={{ position: [0, 4, 12], fov: 50 }} style={{ background: '#0f1115', width: '100%', height: '100%' }} frameloop="demand">
    <ambientLight intensity={0.7} /><directionalLight position={[5, 10, 5]} intensity={0.9} />
    <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.01, 0.01, X_SPAN, 8]} /><meshStandardMaterial color="#4a5262" /></mesh>
    {ticks.map(year => <group key={year} position={[timeToX(year, range), 0, 0]}>
      <mesh><boxGeometry args={[0.03, 0.3, 0.03]} /><meshBasicMaterial color="#4a5262" /></mesh>
      <Text position={[0, -0.5, 0]} fontSize={0.22} color="#7a8394" anchorX="center" anchorY="middle">{fmtYear(year)}</Text>
    </group>)}
    {order.map(theme => <mesh key={theme} position={[0, themeToY(theme, order), 0]}>
      <boxGeometry args={[X_SPAN, 0.005, 0.005]} /><meshBasicMaterial color={themeColor(theme)} transparent opacity={0.15} />
    </mesh>)}
    {events.map(event => {
      if (!event.date) return null;
      const x = timeToX(event.date.start, range);
      const y = themeToY(event.themes[0] || 'cultura', order);
      const selected = selectedId === event.id;
      const hovered = hoverId === event.id;
      return <mesh key={event.id} position={[x, y, 0]}
        onClick={e => { e.stopPropagation(); onSelect(event.id); }}
        onPointerOver={e => { e.stopPropagation(); setHoverId(event.id); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHoverId(null); document.body.style.cursor = 'default'; }}>
        <sphereGeometry args={[selected ? 0.28 : hovered ? 0.22 : 0.16, 16, 16]} />
        <meshStandardMaterial color={themeColor(event.themes[0] || 'cultura')} emissive={selected ? '#ffffff' : '#000000'} emissiveIntensity={selected ? 0.5 : 0} />
      </mesh>;
    })}
    {selectedId && (() => {
      const event = events.find(item => item.id === selectedId);
      if (!event?.date) return null;
      const x = timeToX(event.date.start, range);
      const y = themeToY(event.themes[0] || 'cultura', order);
      return <Text position={[x, y + 0.6, 0]} fontSize={0.25} color="#ffffff" anchorX="center">{event.title}</Text>;
    })()}
    <OrbitControls enablePan enableZoom minDistance={3} maxDistance={30} target={[0, 0, 0]} />
  </Canvas>;
}
