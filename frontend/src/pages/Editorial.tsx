import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../features/auth/useAuth';

type QueueItem = {
  id: string; title: string; type: string;
  provider?: string; externalId?: string;
  license?: string; rightsStatus?: string;
};

const PROVIDERS = ['loc', 'wikidata', 'europeana'];

export default function EditorialPage() {
  const { user, ready, login, logout } = useAuth();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [email, setEmail] = useState('admin@atlas.local');
  const [password, setPassword] = useState('change-me');
  const [error, setError] = useState<string | null>(null);
  const [provider, setProvider] = useState('loc');
  const [query, setQuery] = useState('history');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    refreshQueue();
  }, [user]);

  async function refreshQueue() {
    try {
      const q = await api<QueueItem[]>('/api/editorial/queue');
      setQueue(q);
    } catch (e: any) { setError(e.message); }
  }

  async function onLogin() {
    setError(null);
    try { await login(email, password); }
    catch (e: any) { setError(e.message); }
  }

  async function runIngest() {
    setLoading(true); setMsg(null); setError(null);
    try {
      const res = await api('/api/ingestion/run-now', {
        method: 'POST',
        body: JSON.stringify({ provider, q: query, limit: 10 }),
      });
      setMsg(`Ingestão: ${res.created?.length || 0} criados, ${res.skipped?.length || 0} ignorados`);
      await refreshQueue();
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function setStatus(id: string, status: string) {
    try {
      await api(`/api/editorial/records/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason: `editorial: ${status}` }),
      });
      await refreshQueue();
    } catch (e: any) { setError(e.message); }
  }

  if (!ready) return <div style={{ padding: 20 }}>Carregando…</div>;

  if (!user) {
    return (
      <div style={{ padding: 40, maxWidth: 400, margin: '0 auto' }}>
        <h2>Editorial — login</h2>
        <p style={{ color: '#9aa3b2', fontSize: 12 }}>
          Use admin@atlas.local / change-me (seed)
        </p>
        <input value={email} onChange={e => setEmail(e.target.value)}
          placeholder="email" style={{ width: '100%', padding: 8, marginBottom: 8 }} />
        <input value={password} onChange={e => setPassword(e.target.value)}
          placeholder="senha" type="password" style={{ width: '100%', padding: 8, marginBottom: 8 }} />
        <button onClick={onLogin} style={{ padding: '8px 16px' }}>Entrar</button>
        {error && <div style={{ color: '#e05d5d', marginTop: 8 }}>{error}</div>}
      </div>
    );
  }

  return (
    <div style={{ padding: 20, maxWidth: 900, margin: '0 auto' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <h2 style={{ margin: 0 }}>Editorial</h2>
        <span style={{ color: '#9aa3b2', fontSize: 12 }}>
          {user.email} · {user.role}
        </span>
        <div style={{ flex: 1 }} />
        <a href="/" style={{ color: '#7aa2ff', fontSize: 12 }}>← Explore</a>
        <button onClick={logout}>Sair</button>
      </header>

      <section style={{
        background: '#171a21', border: '1px solid #2a2f3a',
        borderRadius: 8, padding: 16, marginBottom: 20,
      }}>
        <h3 style={{ marginTop: 0 }}>Ingestão</h3>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select value={provider} onChange={e => setProvider(e.target.value)}
            style={{ padding: 6 }}>
            {PROVIDERS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <input value={query} onChange={e => setQuery(e.target.value)}
            placeholder="termo" style={{ padding: 6, width: 200 }} />
          <button onClick={runIngest} disabled={loading}>
            {loading ? 'Rodando…' : 'Executar agora'}
          </button>
          {msg && <span style={{ color: '#4caf7d', fontSize: 12 }}>{msg}</span>}
        </div>
        <p style={{ color: '#9aa3b2', fontSize: 11, marginTop: 8 }}>
          Europeana exige EUROPEANA_API_KEY no backend. LoC e Wikidata funcionam sem chave.
        </p>
      </section>

      <section>
        <h3>Fila editorial ({queue.length} importados)</h3>
        {queue.length === 0 && (
          <div style={{ color: '#9aa3b2', fontSize: 12 }}>
            Nada na fila. Rode uma ingestão acima.
          </div>
        )}
        {queue.map(item => (
          <div key={item.id} style={{
            background: '#1e222b', border: '1px solid #2a2f3a',
            borderRadius: 6, padding: 12, marginBottom: 8,
          }}>
            <div style={{ fontWeight: 600 }}>{item.title}</div>
            <div style={{ color: '#9aa3b2', fontSize: 12 }}>
              {item.type} · {item.provider} · licença: {item.license || '—'}
              {' '}· direitos: {item.rightsStatus}
            </div>
            <div style={{ marginTop: 8, display: 'flex', gap: 6 }}>
              <button onClick={() => setStatus(item.id, 'in_review')}>→ em revisão</button>
              <button onClick={() => setStatus(item.id, 'verified')}>→ verificado</button>
              <button onClick={() => setStatus(item.id, 'published')}>→ publicado</button>
              <button onClick={() => setStatus(item.id, 'retired')}>→ retirado</button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}