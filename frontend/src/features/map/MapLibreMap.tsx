import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { api } from '../../api/client';
import type { RecordT } from '../../api/client';

type Props = { year: number; events: RecordT[]; selectedId: string | null; onSelect: (id: string) => void };
const BASE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  name: 'history-atlas-basemap',
  sources: {
    openstreetmap: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'osm-raster', type: 'raster', source: 'openstreetmap' }],
};

export default function MapLibreMap({ year, events, selectedId, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const onSelectRef = useRef(onSelect);
  const [borderYear, setBorderYear] = useState<number | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: BASE_STYLE,
      center: [10, 25],
      zoom: 1.5,
      minZoom: 1,
      maxZoom: 12,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.on('error', () => setMapError('Não foi possível carregar o mapa base.'));
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;
    api<any>('/api/geography/borders?year=' + year).then(collection => {
      if (cancelled) return;
      setBorderYear(collection.year ?? null);
      const apply = () => {
        if (cancelled) return;
        const source = map.getSource('historical-borders') as maplibregl.GeoJSONSource | undefined;
        if (source) { source.setData(collection); return; }
        map.addSource('historical-borders', { type: 'geojson', data: collection });
        map.addLayer({ id: 'historical-borders-fill', type: 'fill', source: 'historical-borders',
          paint: { 'fill-color': '#b78a3c', 'fill-opacity': 0.25 } });
        map.addLayer({ id: 'historical-borders-line', type: 'line', source: 'historical-borders',
          paint: { 'line-color': '#e0b44a', 'line-width': 1.1 } });
      };
      if (map.loaded()) apply(); else map.once('load', apply);
    }).catch(() => {
      if (!cancelled) setMapError('Não foi possível carregar as fronteiras históricas.');
    });
    return () => { cancelled = true; };
  }, [year]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const collection = {
      type: 'FeatureCollection' as const,
      features: events.filter(event => event.coords).map(event => ({
        type: 'Feature' as const,
        properties: { id: event.id, title: event.title, selected: event.id === selectedId },
        geometry: {
          type: 'Point' as const,
          coordinates: [event.coords!.lon, event.coords!.lat] as [number, number],
        },
      })),
    };
    const apply = () => {
      const source = map.getSource('historical-events') as maplibregl.GeoJSONSource | undefined;
      if (source) { source.setData(collection); return; }
      map.addSource('historical-events', { type: 'geojson', data: collection });
      map.addLayer({ id: 'historical-events-points', type: 'circle', source: 'historical-events',
        paint: {
          'circle-radius': ['case', ['==', ['get', 'selected'], true], 8, 5],
          'circle-color': '#e0b44a',
          'circle-stroke-color': '#111722',
          'circle-stroke-width': 1.5,
        } });
      map.on('click', 'historical-events-points', event => {
        const id = event.features?.[0]?.properties?.id;
        if (typeof id === 'string') onSelectRef.current(id);
      });
      map.on('mouseenter', 'historical-events-points', () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'historical-events-points', () => { map.getCanvas().style.cursor = ''; });
    };
    if (map.loaded()) apply(); else map.once('load', apply);
  }, [events, selectedId]);

  return <div className="atlas-map-wrapper">
    <div ref={containerRef} className="atlas-map-instance" />
    {borderYear !== null && <div className="atlas-map-attribution">
      Fronteiras: <strong>{borderYear}</strong> · historical-basemaps (CC-BY-SA)
    </div>}
    {mapError && <div className="atlas-map-error">{mapError}</div>}
  </div>;
}
