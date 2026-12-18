// Contrato comum: cada adapter busca dados externos e devolve registros normalizados.
export interface NormalizedRecord {
  externalProvider: string;
  externalId: string;
  type: string;
  title: string;
  summary?: string;
  description?: string;
  region?: string;
  themes?: string[];
  coords?: { lon: number; lat: number };
  date: {
    yearValue?: number;
    era?: 'BCE' | 'CE';
    startYear?: number;
    endYear?: number;
    precision: 'exact' | 'circa' | 'approximate' | 'range' | 'disputed';
    originalText?: string;
  };
  sources: Array<{
    type: string; title: string; author?: string;
    institution?: string; year?: number; url?: string;
    license?: string; rightsStatus?: string;
  }>;
  license?: string;
  rightsStatus?: string;
  raw: any;
}

export interface Adapter {
  name: string;
  fetch(query: { q?: string; limit?: number }): Promise<NormalizedRecord[]>;
}

// ---------------------------------------------------------------------------
// Library of Congress — não exige chave. JSON API pública.
// ---------------------------------------------------------------------------
export class LocAdapter implements Adapter {
  name = 'loc';
  async fetch({ q = 'history', limit = 10 }: { q?: string; limit?: number }) {
    const url = `https://www.loc.gov/search/?q=${encodeURIComponent(q)}&fo=json&c=${limit}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`LoC HTTP ${res.status}`);
    const json: any = await res.json();
    const results = json.results || [];
    return results.slice(0, limit).map((item: any): NormalizedRecord => {
      const year = item.date ? Number(String(item.date).match(/\d{4}/)?.[0]) : undefined;
      const rights = item.rights?.[0] || 'unknown';
      const rightsStatus = /public domain|no known restrictions/i.test(rights)
        ? 'public_domain'
        : 'unknown';
      return {
        externalProvider: 'loc',
        externalId: String(item.id || item.url || item.title),
        type: 'event',
        title: item.title || 'Sem título',
        summary: (item.description || []).join(' ') || undefined,
        description: (item.description || []).join(' ') || undefined,
        region: 'global',
        themes: ['cultura'],
        date: {
          yearValue: year,
          startYear: year, endYear: year,
          precision: year ? 'approximate' : 'disputed',
          originalText: item.date ? String(item.date) : undefined,
        },
        sources: [{
          type: 'database',
          title: `Library of Congress item ${item.id || ''}`,
          institution: 'Library of Congress',
          year,
          url: item.url || `https://www.loc.gov/item/${item.id}/`,
          license: rights,
          rightsStatus,
        }],
        license: rights,
        rightsStatus,
        raw: item,
      };
    });
  }
}

// ---------------------------------------------------------------------------
// Wikidata — SPARQL endpoint público, sem chave.
// Busca eventos com data (P585) e coordenadas (P625) num intervalo.
// ---------------------------------------------------------------------------
export class WikidataAdapter implements Adapter {
  name = 'wikidata';
  private endpoint = 'https://query.wikidata.org/sparql';

  async fetch({ q, limit = 20 }: { q?: string; limit?: number }) {
    // Consulta mínima: instâncias de "evento histórico" com data e coordenadas.
    const sparql = `
      SELECT ?item ?itemLabel ?date ?coord ?image WHERE {
        ?item wdt:P31/wdt:P279* wd:Q1656682 .
        ?item wdt:P585 ?date .
        OPTIONAL { ?item wdt:P625 ?coord . }
        OPTIONAL { ?item wdt:P18 ?image . }
        SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en". }
      }
      LIMIT ${Math.min(limit, 50)}
    `;
    const url = `${this.endpoint}?query=${encodeURIComponent(sparql)}&format=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'HistoryAtlas/0.1 (educational)' },
    });
    if (!res.ok) throw new Error(`Wikidata HTTP ${res.status}`);
    const json: any = await res.json();
    const bindings = json.results?.bindings || [];
    return bindings.map((b: any): NormalizedRecord => {
      const iso = b.date?.value || '';
      const year = iso ? Number(iso.slice(0, 4)) : undefined;
      const coords = b.coord?.value?.match(/Point\(([-\d.]+) ([-\d.]+)\)/);
      const imageUrl = b.image?.value;
      const title = b.itemLabel?.value || 'Sem título';
      return {
        externalProvider: 'wikidata',
        externalId: b.item?.value?.split('/').pop() || title,
        type: 'event',
        title,
        summary: undefined,
        region: 'global',
        themes: ['politica'],
        coords: coords ? { lon: Number(coords[1]), lat: Number(coords[2]) } : undefined,
        date: {
          yearValue: year, startYear: year, endYear: year,
          precision: 'exact',
          originalText: iso,
        },
        sources: [{
          type: 'database',
          title: `Wikidata item`,
          institution: 'Wikidata',
          year,
          url: b.item?.value,
          license: 'CC0',
          rightsStatus: 'public_domain',
        }],
        license: 'CC0',
        rightsStatus: 'public_domain',
        raw: b,
      };
    });
  }
}

// ---------------------------------------------------------------------------
// Europeana — exige API key (env EUROPEANA_API_KEY). Sem chave, retorna erro claro.
// ---------------------------------------------------------------------------
export class EuropeanaAdapter implements Adapter {
  name = 'europeana';

  async fetch({ q = 'history', limit = 10 }: { q?: string; limit?: number }) {
    const key = process.env.EUROPEANA_API_KEY;
    if (!key) throw new Error('EUROPEANA_API_KEY não configurada — adapter indisponível');
    const url = `https://api.europeana.eu/record/v2/search.json?wskey=${key}&query=${encodeURIComponent(q)}&rows=${limit}&profile=standard`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Europeana HTTP ${res.status}`);
    const json: any = await res.json();
    const items = json.items || [];
    return items.map((it: any): NormalizedRecord => {
      const rights = (it.rights || [])[0] || 'unknown';
      const rightsStatus = /public domain|cc0/i.test(rights)
        ? 'public_domain'
        : /cc-by/i.test(rights) ? 'known' : 'unknown';
      const year = it.year ? Number(String(it.year).match(/\d{4}/)?.[0]) : undefined;
      return {
        externalProvider: 'europeana',
        externalId: it.id,
        type: 'event',
        title: (it.title || ['Sem título'])[0],
        summary: (it.dcDescription || [])[0],
        region: 'europe',
        themes: ['cultura'],
        date: {
          yearValue: year, startYear: year, endYear: year,
          precision: year ? 'approximate' : 'disputed',
        },
        sources: [{
          type: 'database',
          title: `Europeana item ${it.id}`,
          institution: (it.dataProvider || ['Europeana'])[0],
          year,
          url: it.guid,
          license: rights,
          rightsStatus,
        }],
        license: rights,
        rightsStatus,
        raw: it,
      };
    });
  }
}

export const ADAPTERS: Adapter[] = [
  new LocAdapter(),
  new WikidataAdapter(),
  new EuropeanaAdapter(),
];