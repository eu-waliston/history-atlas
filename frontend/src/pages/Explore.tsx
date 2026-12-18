import { useEffect, useMemo, useState } from 'react';
import { api, type RecordT } from '../api/client';
import Timeline3D from '../features/timeline3d/Timeline3D';
import MapLibreMap from '../features/map/MapLibreMap';
import DetailPanel from '../features/detail/DetailPanel';

export default function ExplorePage() {
  const [records, setRecords] = useState<RecordT[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<'2d' | '3d'>('2d');
  const [range, setRange] = useState<[number, number]>([-5000, 2050]);
  const [mapYear, setMapYear] = useState(1200);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api<RecordT[]>('/api/records')
      .then(setRecords)
      .finally(() => setLoading(false));
  }, []);

  const selected = useMemo(
    () => records.find(r => r.id === selectedId) || null,
    [records, selectedId],
  );

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', height: '100vh' }}>
      <div style={{ display: 'grid', gridTemplateRows: 'auto 1fr 280px', height: '100vh' }}>
        <header style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '10px 16px', borderBottom: '1px solid #2a2f3a',
          background: '#171a21',
        }}>
          <h1 style={{ fontSize: 14, margin: 0 }}>
            <span style={{ color: '#e0b44a' }}>History</span> Atlas
          </h1>
          <div style={{ flex: 1 }} />
          <button onClick={() => setMode('2d')} disabled={mode === '2d'}>2D</button>
          <button onClick={() => setMode('3d')} disabled={mode === '3d'}>3D</button>
          <a href="/editorial" style={{
            color: '#7aa2ff', fontSize: 12, textDecoration: 'none',
            marginLeft: 12,
          }}>Editorial →</a>
        </header>

        <div style={{ position: 'relative', background: '#0f1115', overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 20, color: '#9aa3b2' }}>Carregando…</div>
          ) : mode === '3d' ? (
            <Timeline3D
              events={records}
              selectedId={selectedId}
              onSelect={setSelectedId}
              range={range}
            />
          ) : (
            <div style={{ padding: 20, color: '#9aa3b2' }}>
              Modo 2D (fallback acessível) — veja o mapa abaixo.
              <br />Eventos: {records.length}
            </div>
          )}
        </div>

        <div style={{ borderTop: '1px solid #2a2f3a', background: '#0c1220', position: 'relative' }}>
          <MapLibreMap
            year={mapYear}
            events={records}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>
      </div>

      <aside style={{ borderLeft: '1px solid #2a2f3a', background: '#171a21', overflowY: 'auto' }}>
        <DetailPanel record={selected} />
      </aside>
    </div>
  );
}