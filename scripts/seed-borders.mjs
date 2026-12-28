// Import historical borders from historical-basemaps into the API.
// Usage: ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/seed-borders.mjs 1200 1500 1800
const API = process.env.API_URL || 'http://localhost:8080';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const YEARS = process.argv.slice(2).map(Number).filter(Number.isInteger);
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) { console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD.'); process.exit(1); }
if (!YEARS.length) { console.error('Usage: node scripts/seed-borders.mjs 1200 [1500 1800...]'); process.exit(1); }
const BASE = process.env.BORDERS_SOURCE_URL || 'https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_{year}.geojson';

async function login() {
  const response = await fetch(API + '/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  if (!response.ok) throw new Error('Login failed: ' + response.status + ' ' + await response.text());
  return (await response.json()).token;
}
async function importYear(token, year) {
  const url = BASE.replace('{year}', String(year));
  const response = await fetch(url);
  if (!response.ok) throw new Error('Fetch ' + url + ': ' + response.status);
  const collection = await response.json();
  const features = collection.features || [];
  if (!features.length) { console.warn('No features for year ' + year); return; }
  if (features.length > 5000) throw new Error('Dataset exceeds API batch limit for year ' + year);
  const upload = await fetch(API + '/api/geography/borders/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ year, sourceUrl: url, sourceName: 'historical-basemaps', license: 'CC-BY-SA-4.0', features }),
  });
  if (!upload.ok) throw new Error('Upload ' + year + ': ' + upload.status + ' ' + await upload.text());
  console.log('Year ' + year + ': ' + (await upload.json()).inserted + ' features inserted');
}

(async () => {
  const token = await login();
  for (const year of YEARS) await importYear(token, year);
})().catch(error => { console.error(error); process.exit(1); });
