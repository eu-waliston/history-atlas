import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import { useAuth } from '../features/auth/useAuth';
import '../styles.css';

type QueueItem = {
  id: string; title: string; type: string; editorialStatus: string;
  provider?: string; externalId?: string;
  license?: string; rightsStatus?: string;
};

const PROVIDERS = ['loc', 'wikidata', 'europeana'];

export default function EditorialPage() {
  const { user, ready, login, logout } = useAuth();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [provider, setProvider] = useState('loc');
  const [query, setQuery] = useState('history');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) refreshQueue();
  }, [user]);

  async function refreshQueue() {
    try {
      const result = await api<QueueItem[]>('/api/editorial/queue');
      setQueue(result);
    } catch (reason: any) {
      setError(reason.message);
    }
  }

  async function onLogin(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await login(email, password);
    } catch (reason: any) {
      setError(reason.message);
    }
  }

  async function runIngest() {
    setLoading(true);
    setMsg(null);
    setError(null);
    try {
      const result = await api('/api/ingestion/run-now', {
        method: 'POST',
        body: JSON.stringify({ provider, q: query, limit: 10 }),
      });
      setMsg(`Ingestão: ${result.created?.length || 0} criados, ${result.skipped?.length || 0} ignorados`);
      await refreshQueue();
    } catch (reason: any) {
      setError(reason.message);
    } finally {
      setLoading(false);
    }
  }

  async function setStatus(id: string, status: string) {
    setError(null);
    try {
      await api(`/api/editorial/records/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason: `editorial: ${status}` }),
      });
      await refreshQueue();
    } catch (reason: any) {
      setError(reason.message);
    }
  }

  if (!ready) return <div className="editorial-shell">Carregando…</div>;

  if (!user) {
    return (
      <div className="editorial-shell">
        <form className="editorial-login" onSubmit={onLogin}>
          <a href="/" className="atlas-brand"><span>History</span> Atlas</a>
          <h1>Área editorial</h1>
          <p>Entre com a conta administrativa configurada durante a implantação.</p>
          <label htmlFor="editorial-email">E-mail</label>
          <input id="editorial-email" type="email" autoComplete="username"
            value={email} onChange={event => setEmail(event.target.value)} required />
          <label htmlFor="editorial-password">Senha</label>
          <input id="editorial-password" type="password" autoComplete="current-password"
            value={password} onChange={event => setPassword(event.target.value)} required />
          <button type="submit">Entrar</button>
          {error && <div className="editorial-error">{error}</div>}
        </form>
      </div>
    );
  }

  return (
    <div className="editorial-shell">
      <div className="editorial-content">
        <header className="editorial-header">
          <div>
            <a href="/" className="atlas-brand"><span>History</span> Atlas</a>
            <h1>Área editorial</h1>
            <p>{user.email} · {user.role}</p>
          </div>
          <button type="button" onClick={logout}>Sair</button>
        </header>

        <section className="editorial-panel">
          <h2>Ingestão de fontes</h2>
          <div className="editorial-ingest-controls">
            <label>
              Fonte
              <select value={provider} onChange={event => setProvider(event.target.value)}>
                {PROVIDERS.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              Pesquisa
              <input value={query} onChange={event => setQuery(event.target.value)} />
            </label>
            <button type="button" onClick={runIngest} disabled={loading}>
              {loading ? 'Importando…' : 'Executar ingestão'}
            </button>
          </div>
          <p className="editorial-help">
            Europeana requer EUROPEANA_API_KEY. LoC e Wikidata não exigem chave.
            Registros importados entram como pendentes e não são publicados automaticamente.
          </p>
          {msg && <p className="editorial-success">{msg}</p>}
          {error && <p className="editorial-error">{error}</p>}
        </section>

        <section>
          <h2>Fila editorial ({queue.length})</h2>
          {!queue.length && <p className="editorial-help">Não há registros pendentes de revisão.</p>}
          {queue.map(item => (
            <article className="editorial-queue-item" key={item.id}>
              <strong>{item.title}</strong>
              <span>{item.type} · {item.provider || 'manual'} · estado: {item.editorialStatus} · licença: {item.license || 'desconhecida'} · direitos: {item.rightsStatus || 'unknown'}</span>
              <div>
                {item.editorialStatus === 'imported' && (
                  <button type="button" onClick={() => setStatus(item.id, 'in_review')}>Enviar para revisão</button>
                )}
                {(item.editorialStatus === 'in_review' || item.editorialStatus === 'disputed') && (
                  <button type="button" onClick={() => setStatus(item.id, 'verified')}>Marcar verificado</button>
                )}
                {item.editorialStatus === 'verified' && (
                  <button type="button" onClick={() => setStatus(item.id, 'published')}>Publicar</button>
                )}
                <button type="button" onClick={() => setStatus(item.id, 'retired')}>Retirar</button>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
