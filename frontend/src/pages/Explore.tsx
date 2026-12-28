import { useEffect, useMemo, useState } from 'react';
import { api, type RecordT } from '../api/client';
import Timeline3D from '../features/timeline3d/Timeline3D';
import Timeline2D from '../features/timeline2d/Timeline2D';
import MapLibreMap from '../features/map/MapLibreMap';
import DetailPanel from '../features/detail/DetailPanel';
import '../styles.css';

function overlaps(record: RecordT, from: number, to: number) {
  if (!record.date) return false;
  const start = record.date.start ?? record.date.end;
  const end = record.date.end ?? record.date.start;
  if (start == null || end == null) return false;
  return Math.min(start, end) <= to && Math.max(start, end) >= from;
}

export default function ExplorePage() {
  const [records, setRecords] = useState<RecordT[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<'2d' | '3d'>('2d');
  const [range, setRange] = useState<[number, number]>([-12000, 2026]);
  const [mapYear, setMapYear] = useState(1200);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api<RecordT[]>('/api/records?limit=1000')
      .then(data => { if (!cancelled) setRecords(data); })
      .catch(reason => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'Falha ao carregar registros'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const visibleRecords = useMemo(() => records.filter(record => {
    const matchesDate = overlaps(record, range[0], range[1]);
    const term = search.trim().toLocaleLowerCase();
    const matchesText = !term || record.title.toLocaleLowerCase().includes(term) || (record.summary || '').toLocaleLowerCase().includes(term);
    return matchesDate && matchesText;
  }), [records, range, search]);
  const selected = useMemo(() => records.find(record => record.id === selectedId) || null, [records, selectedId]);

  function updateRange(index: 0 | 1, value: number) {
    if (!Number.isInteger(value)) return;
    setRange(current => {
      const next: [number, number] = [current[0], current[1]];
      next[index] = value;
      if (next[0] > next[1]) next[index === 0 ? 1 : 0] = value;
      return next;
    });
  }

  return <div className="atlas-layout">
    <main className="atlas-main">
      <header className="atlas-toolbar">
        <a className="atlas-brand" href="/" aria-label="History Atlas início"><span>History</span> Atlas</a>
        <span className="atlas-count">{visibleRecords.length} registros</span>
        <div className="atlas-toolbar-spacer" />
        <div className="atlas-mode-switch" aria-label="Modo de visualização">
          <button type="button" onClick={() => setMode('2d')} aria-pressed={mode === '2d'}>2D</button>
          <button type="button" onClick={() => setMode('3d')} aria-pressed={mode === '3d'}>3D</button>
        </div>
        <a className="atlas-editorial-link" href="/editorial">Área editorial ↗</a>
      </header>

      <section className="atlas-controls" aria-label="Filtros temporais e pesquisa">
        <div className="atlas-control-group"><label htmlFor="range-from">De (ano)</label>
          <input id="range-from" type="number" value={range[0]} min={-10000} max={10000}
            onChange={event => updateRange(0, Number(event.target.value))} /></div>
        <div className="atlas-control-group"><label htmlFor="range-to">Até (ano)</label>
          <input id="range-to" type="number" value={range[1]} min={-10000} max={10000}
            onChange={event => updateRange(1, Number(event.target.value))} /></div>
        <div className="atlas-control-group atlas-search"><label htmlFor="atlas-search">Pesquisar</label>
          <input id="atlas-search" type="search" value={search} placeholder="Evento ou civilização"
            onChange={event => setSearch(event.target.value)} /></div>
        <button className="atlas-reset" type="button" onClick={() => { setRange([-12000, 2026]); setSearch(''); }}>Limpar filtros</button>
        <span className="atlas-range-hint">Anos negativos = AEC</span>
      </section>

      <section className="atlas-timeline-area">
        {loading && <div className="atlas-state">Carregando atlas histórico…</div>}
        {!loading && error && <div className="atlas-state atlas-error">
          Não foi possível carregar os registros. Verifique se a API está disponível.
          <small>{error}</small><button type="button" onClick={() => window.location.reload()}>Tentar novamente</button>
        </div>}
        {!loading && !error && (mode === '3d'
          ? <Timeline3D events={visibleRecords} selectedId={selectedId} onSelect={setSelectedId} range={range} />
          : <Timeline2D events={visibleRecords} selectedId={selectedId} onSelect={setSelectedId} />)}
      </section>

      <section className="atlas-map-section">
        <div className="atlas-map-heading"><div><strong>Fronteiras históricas</strong>
          <span>Selecione o ano para explorar a geografia do período.</span></div>
          <div className="atlas-map-year"><label htmlFor="map-year">Ano</label>
            <input id="map-year" type="number" value={mapYear} min={-10000} max={10000}
              onChange={event => setMapYear(Number(event.target.value))} /></div>
        </div>
        <div className="atlas-map-canvas"><MapLibreMap year={mapYear} events={visibleRecords}
          selectedId={selectedId} onSelect={setSelectedId} /></div>
      </section>
    </main>
    <aside className="atlas-detail"><DetailPanel record={selected} /></aside>
  </div>;
}
