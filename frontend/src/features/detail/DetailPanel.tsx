import type { RecordT } from '../../api/client';
import { THEME_COLORS } from '../../api/types';

export default function DetailPanel({ record }: { record: RecordT | null }) {
  if (!record) {
    return <div style={{ padding: 24, color: '#9aa3b2' }}>Selecione um evento</div>;
  }
  const color = THEME_COLORS[record.themes[0]] || '#9aa3b2';
  return (
    <div style={{ padding: 20, overflowY: 'auto', height: '100%' }}>
      <h2 style={{ margin: '0 0 6px', fontSize: 18 }}>{record.title}</h2>
      <div style={{ color: '#9aa3b2', fontSize: 12, marginBottom: 12 }}>
        <span style={{ marginRight: 12 }}>{record.date?.display}</span>
        <span>{record.region}</span>
      </div>
      <div style={{ marginBottom: 14, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <Badge color={
          record.editorialStatus === 'verified' ? '#4caf7d' :
          record.editorialStatus === 'published' ? '#4caf7d' :
          record.editorialStatus === 'disputed' ? '#e0a04a' :
          record.editorialStatus === 'in_review' ? '#7aa2ff' : '#9aa3b2'
        }>{record.editorialStatus}</Badge>
        <Badge color={color}>{record.themes.join(' · ')}</Badge>
        <Badge color="#9aa3b2">precisão: {record.date?.precision}</Badge>
        <Badge color="#9aa3b2">v{record.version}</Badge>
      </div>
      {record.summary && (
        <p style={{ color: '#e6e8ee', fontWeight: 600 }}>{record.summary}</p>
      )}
      {record.description && <p style={{ color: '#c3c8d4' }}>{record.description}</p>}

      <h3 style={{ fontSize: 12, color: '#9aa3b2', textTransform: 'uppercase', marginTop: 20, letterSpacing: 0.5 }}>
        Fontes ({record.sources.length})
      </h3>
      {record.sources.map((s, i) => (
        <div key={i} style={{
          background: '#1e222b', border: '1px solid #2a2f3a',
          borderRadius: 6, padding: 8, marginBottom: 6, fontSize: 12,
        }}>
          <div style={{ color: '#e0b44a', fontSize: 10, textTransform: 'uppercase' }}>
            {s.type}
          </div>
          <div style={{ fontWeight: 600 }}>{s.title}</div>
          <div style={{ color: '#9aa3b2' }}>
            {s.author}{s.year ? ` · ${s.year}` : ''}
          </div>
          {s.url && (
            <a href={s.url} target="_blank" rel="noopener noreferrer"
               style={{ color: '#7aa2ff', wordBreak: 'break-all', fontSize: 11 }}>
              {s.url}
            </a>
          )}
          <div style={{ color: '#9aa3b2', fontSize: 10, marginTop: 4 }}>
            licença: {s.license || 'desconhecida'} · status: {s.rightsStatus}
          </div>
        </div>
      ))}
    </div>
  );
}

function Badge({ children, color }: { children: any; color: string }) {
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 99,
      fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5,
      border: `1px solid ${color}`, color,
    }}>{children}</span>
  );
}