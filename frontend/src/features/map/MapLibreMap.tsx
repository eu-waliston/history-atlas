import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { api } from '../../api/client';
import type { RecordT } from '../../api/client';

type Props = {
  year: number;
  events: RecordT[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const BASE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  name: 'atlas-dark',
  sources: {},
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#0c1220' } },
  ],
};

export default function MapLibreMap({ year, events, selectedId, onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [borderYear, setBorderYear] = useState<number | null>(null);

  // Init
  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    mapRef.current = new maplibregl.Map({
      container: ref.current,
      style: BASE_STYLE,
      center: [0, 20],
      zoom: 1.4,
      attributionControl: false,
    });
    mapRef.current.addControl(new maplibregl.NavigationControl(), 'top-right');
    return () => { mapRef.current?.remove(); mapRef.current = null; };
  }, []);

  // Borders sync
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;
    api(`/api/geography/borders?year=${year}`).then(fc => {
      if (cancelled) return;
      setBorderYear(fc.year);
      const src = map.getSource('borders') as maplibregl.GeoJSONSource | undefined;
      if (src) {
        src.setData(fc);
      } else if (map.isStyleLoaded()) {
        map.addSource('borders', { type: 'geojson', data: fc });
        map.addLayer({
          id: 'borders-fill', type: 'fill', source: 'borders',
          paint: { 'fill-color': '#1a2338', 'fill-opacity': 0.7 },
        });
        map.addLayer({
          id: 'borders-line', type: 'line', source: 'borders',
          paint: { 'line-color': '#2a3550', 'line-width': 1 },
        });
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [year]);

  // Events sync
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const fc = {
      type: 'FeatureCollection' as const,
      features: events.filter(e => e.coords).map(e => ({
        type: 'Feature' as const,
        properties: {
          id: e.id, title: e.title,
          color: '#7aa2ff',
          selected: e.id === selectedId,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [e.coords!.lon, e.coords!.lat],
        },
      })),
    };
    const apply = () => {
      const src = map.getSource('events') as maplibregl.GeoJSONSource | undefined;
      if (src) { src.setData(fc); return; }
      if (!map.isStyleLoaded()) return;
      map.addSource('events', { type: 'geojson', data: fc });
      map.addLayer({
        id: 'events-circle', type: 'circle', source: 'events',
        paint: {
          'circle-radius': ['case', ['==', ['get', 'selected'], true], 9, 5],
          'circle-color': ['get', 'color'],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': ['case', ['==', ['get', 'selected'], true], 2, 0],
        },
      });
      map.on('click', 'events-circle', (e) => {
        const f = e.features?.[0];
        if (f?.properties?.id) onSelect(f.properties.id);
      });
      map.on('mouseenter', 'events-circle', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'events-circle', () => {
        map.getCanvas().style.cursor = '';
      });
    };
    if (map.isStyleLoaded()) apply(); else map.once('styledata', apply);
  }, [events, selectedId, onSelect]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={ref} style={{ position: 'absolute', inset: 0 }} />
      {borderYear !== null && (
        <div style={{
          position: 'absolute', bottom: 8, left: 8,
          background: 'rgba(15,17,21,.85)', border: '1px solid #2a2f3a',
          borderRadius: 6, padding: '6px 10px', fontSize: 11, color: '#9aa3b2',
        }}>
          Fronteiras: <strong>{borderYear}</strong> · fonte: historical-basemaps (CC-BY-SA)
        </div>
      )}
    </div>
  );
}