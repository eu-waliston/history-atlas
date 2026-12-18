// Baixa fronteiras históricas do dataset historical-basemaps e injeta via API.
// Uso: node scripts/seed-borders.mjs 1200 1500 1800
import { readFile } from 'fs/promises';

const API = process.env.API_URL || 'http://localhost:3000';
const YEARS = process.argv.slice(2).map(Number).filter(Boolean);
if (!YEARS.length) { console.error('Uso: node scripts/seed-borders.mjs 1200 [1500 1800...]'); process.exit(1); }

const BASE = process.env.BORDERS_SOURCE_URL
  || 'https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_{year}.geojson';

async function login() {
  const res = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@atlas.local', password: 'change-me' }),
  });
  if (!res.ok) throw new Error(`Login falhou: ${res.status}`);
  const { token } = await res.json();
  return token;
}

async function fetchYear(year) {
  const url = BASE.replace('{year}', String(year));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch ${url}: ${res.status}`);
  return { url, data: await res.json() };
}

async function upload(token, year, url, fc) {
  const res = await fetch(`${API}/api/geography/borders/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
    body: JSON.stringify({
      year,
      sourceUrl: url,
      sourceName: 'historical-basemaps',
      license: 'CC-BY-SA-4.0',
      features: fc.features,
    }),
  });
  if (!res.ok) throw new Error(`Upload ${year}: ${res.status} ${await res.text()}`);
  return res.json();
}

(async () => {
  const token = await login();
  for (const year of YEARS) {
    console.log(`→ ${year}`);
    const { url, data } = await fetchYear(year);
    const res = await upload(token, year, url, data);
    console.log(`  ok: ${res.inserted} features`);
  }
})().catch(e => { console.error(e); process.exit(1); });