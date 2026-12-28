import type { RecordT } from '../../api/client';
import { formatYear } from './formatYear';

type Props = {
  events: RecordT[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export default function Timeline2D({ events, selectedId, onSelect }: Props) {
  const sorted = [...events].filter(event => event.date)
    .sort((a, b) => (a.date?.start ?? 0) - (b.date?.start ?? 0));

  if (!sorted.length) {
    return <div className="atlas-empty">Nenhum registro neste intervalo histórico.</div>;
  }

  return (
    <div className="timeline-2d" aria-label="Linha do tempo histórica">
      {sorted.map(event => (
        <button
          type="button"
          key={event.id}
          className={`timeline-card ${selectedId === event.id ? 'is-selected' : ''}`}
          onClick={() => onSelect(event.id)}
          aria-pressed={selectedId === event.id}
        >
          <span className="timeline-card-date">{event.date?.display || formatYear(event.date?.start ?? 0)}</span>
          <strong>{event.title}</strong>
          <span className="timeline-card-meta">
            {event.region || 'Região não informada'} · {event.type}
          </span>
          {event.summary && <span className="timeline-card-summary">{event.summary}</span>}
          <span className="timeline-card-themes">{(event.themes || []).join(' · ')}</span>
        </button>
      ))}
    </div>
  );
}
