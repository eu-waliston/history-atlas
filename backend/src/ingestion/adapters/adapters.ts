import { parseHistoricalYearText, parseWikidataYear } from '../../common/date-utils';

export interface NormalizedRecord {
  externalProvider: string; externalId: string; type: string; title: string;
  summary?: string; description?: string; region?: string; themes?: string[];
  coords?: { lon: number; lat: number };
  date: { yearValue?: number; era?: 'BCE' | 'CE'; startYear?: number; endYear?: number;
    precision: 'exact' | 'circa' | 'approximate' | 'range' | 'disputed'; originalText?: string };
  sources: Array<{ type: string; title: string; author?: string; institution?: string;
    year?: number; url?: string; license?: string; rightsStatus?: string }>;
  license?: string; rightsStatus?: string; raw: any;
}
export interface Adapter { name: string; fetch(query: { q?: string; limit?: number }): Promise<NormalizedRecord[]>; }

function boundedLimit(limit: number | undefined, fallback: number, max: number) {
  return Math.max(1, Math.min(Number.isInteger(limit) ? Number(limit) : fallback, max));
}

export class LocAdapter implements Adapter {
  name = 'loc';
  async fetch({ q = 'history', limit }: { q?: string; limit?: number }) {
    const count = boundedLimit(limit, 10, 50);
    const url = 'https://www.loc.gov/search/?q=' + encodeURIComponent(q) + '&fo=json&c=' + count;
    const response = await fetch(url, { headers: { 'User-Agent': 'HistoryAtlas/1.0 (educational)' } });
    if (!response.ok) throw new Error('LoC HTTP ' + response.status);
    const json: any = await response.json();
    return (json.results || []).slice(0, count).map((item: any): NormalizedRecord => {
      const year = parseHistoricalYearText(item.date);
      const rights = item.rights?.[0] || 'unknown';
      const rightsStatus = /public domain/i.test(rights) ? 'public_domain' : 'unknown';
      return {
        externalProvider: 'loc', externalId: String(item.id || item.url || item.title),
        type: 'event', title: item.title || 'Sem título',
        summary: (item.description || []).join(' ') || undefined,
        description: (item.description || []).join(' ') || undefined,
        region: 'global', themes: ['cultura'],
        date: { yearValue: year, startYear: year, endYear: year,
          precision: year === undefined ? 'disputed' : 'approximate', originalText: item.date ? String(item.date) : undefined },
        sources: [{ type: 'database', title: 'Library of Congress item ' + (item.id || ''),
          institution: 'Library of Congress', year,
          url: item.url || (item.id ? 'https://www.loc.gov/item/' + item.id + '/' : undefined),
          license: rights, rightsStatus }],
        license: rights, rightsStatus, raw: item,
      };
    });
  }
}

export class WikidataAdapter implements Adapter {
  name = 'wikidata';
  private endpoint = 'https://query.wikidata.org/sparql';
  async fetch({ q = '', limit }: { q?: string; limit?: number }) {
    const count = boundedLimit(limit, 20, 50);
    const filter = q.trim()
      ? 'FILTER(CONTAINS(LCASE(STR(?itemLabel)), LCASE(' + JSON.stringify(q.trim().slice(0, 100)) + ')))'
      : '';
    const sparql = 'SELECT ?item ?itemLabel ?date ?coord WHERE { ' +
      '?item wdt:P31/wdt:P279* wd:Q1656682 . ?item wdt:P585 ?date . ' +
      'OPTIONAL { ?item wdt:P625 ?coord . } ' +
      'SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en". } ' +
      filter + ' } LIMIT ' + count;
    const url = this.endpoint + '?query=' + encodeURIComponent(sparql) + '&format=json';
    const response = await fetch(url, { headers: {
      'User-Agent': 'HistoryAtlas/1.0 (educational; https://github.com/eu-waliston/history-atlas)',
      Accept: 'application/sparql-results+json',
    } });
    if (!response.ok) throw new Error('Wikidata HTTP ' + response.status);
    const json: any = await response.json();
    return (json.results?.bindings || []).map((binding: any): NormalizedRecord => {
      const iso = binding.date?.value || '';
      const year = parseWikidataYear(iso);
      const coordinates = binding.coord?.value?.match(/Point\(([-0-9.]+) ([-0-9.]+)\)/);
      const title = binding.itemLabel?.value || 'Sem título';
      return {
        externalProvider: 'wikidata', externalId: binding.item?.value?.split('/').pop() || title,
        type: 'event', title, region: 'global', themes: ['politica'],
        coords: coordinates ? { lon: Number(coordinates[1]), lat: Number(coordinates[2]) } : undefined,
        date: { yearValue: year, startYear: year, endYear: year, precision: 'exact', originalText: iso },
        sources: [{ type: 'database', title: 'Wikidata item', institution: 'Wikidata', year,
          url: binding.item?.value, license: 'CC0', rightsStatus: 'public_domain' }],
        license: 'CC0', rightsStatus: 'public_domain', raw: binding,
      };
    }).filter((record: NormalizedRecord) => record.date.yearValue !== undefined);
  }
}

export class EuropeanaAdapter implements Adapter {
  name = 'europeana';
  async fetch({ q = 'history', limit }: { q?: string; limit?: number }) {
    const key = process.env.EUROPEANA_API_KEY;
    if (!key) throw new Error('EUROPEANA_API_KEY não configurada — adapter indisponível');
    const count = boundedLimit(limit, 10, 50);
    const url = 'https://api.europeana.eu/record/v2/search.json?wskey=' + encodeURIComponent(key) +
      '&query=' + encodeURIComponent(q) + '&rows=' + count + '&profile=standard';
    const response = await fetch(url);
    if (!response.ok) throw new Error('Europeana HTTP ' + response.status);
    const json: any = await response.json();
    return (json.items || []).map((item: any): NormalizedRecord => {
      const rights = (item.rights || [])[0] || 'unknown';
      const rightsStatus = /public domain|cc0/i.test(rights) ? 'public_domain' : /cc-by/i.test(rights) ? 'known' : 'unknown';
      const year = parseHistoricalYearText(item.year);
      return {
        externalProvider: 'europeana', externalId: String(item.id), type: 'event',
        title: (item.title || ['Sem título'])[0], summary: (item.dcDescription || [])[0],
        region: 'europe', themes: ['cultura'],
        date: { yearValue: year, startYear: year, endYear: year,
          precision: year === undefined ? 'disputed' : 'approximate' },
        sources: [{ type: 'database', title: 'Europeana item ' + item.id,
          institution: (item.dataProvider || ['Europeana'])[0], year, url: item.guid,
          license: rights, rightsStatus }],
        license: rights, rightsStatus, raw: item,
      };
    });
  }
}

export const ADAPTERS: Adapter[] = [new LocAdapter(), new WikidataAdapter(), new EuropeanaAdapter()];
