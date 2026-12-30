// Adds the newest wind forecast and yesterday's state grid wind to data.json.
// Usage: node CCCwind/update.mjs path/to/data.json
import { readFile, writeFile } from 'node:fs/promises';

const HOUR = 36e5, DAY = 24 * HOUR, KEEP = 15 * DAY;
const SPOTS = {
  'shiloh-west': [38.1624, -121.828], 'shiloh-east': [38.1671, -121.766],
  'high-winds': [38.149, -121.795], 'montezuma-south': [38.1169, -121.8096],
  'solano-river': [38.0938, -121.782], 'vasco': [37.7985, -121.701],
  'buena-vista': [37.8036, -121.655], 'summit': [37.77, -121.668],
  'golden-hills': [37.7187, -121.649], 'golden-hills-north': [37.7464, -121.616],
  'tracy': [37.718, -121.529], 'vernalis': [37.622, -121.36],
};
const now = Date.now();
const wait = ms => new Promise(r => setTimeout(r, ms));
const pacificDay = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
const iso = t => new Date(t).toISOString().replace('.000Z', 'Z');

async function get(url) {
  for (let n = 1; ; n++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'CCCwind-page-updater' }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) {
      if (n === 3) throw e;
      await wait(+(process.env.RETRY_MS ?? 5000) * n);
    }
  }
}

// National Weather Service point forecast: hourly sustained wind in mph
export function readForecast(id, xml, at = now) {
  const issued = Date.parse(xml.match(/<creation-date[^>]*>([^<]+)</)?.[1]);
  const times = [...xml.matchAll(/<start-valid-time[^>]*>([^<]+)</g)].map(m => Date.parse(m[1]));
  const block = xml.match(/<wind-speed[^>]*type=["']sustained["'][^>]*>([\s\S]*?)<\/wind-speed>/)?.[1] ?? '';
  const mph = [];
  for (const m of block.matchAll(/<value(?:\s[^>]*)?(?:\/>|>([^<]*)<\/value>)/g)) {
    const v = m[1]?.trim() ? Number(m[1]) : NaN;
    if (!(v >= 0 && v < 120)) break; // stop at the first gap
    mph.push(v);
  }
  const start = times[0];
  if (!(at - issued < 24 * HOUR)) throw new Error('forecast is old or undated');
  if (mph.length < 48 || start % HOUR || Math.abs(start - at) > 6 * HOUR) throw new Error('unexpected forecast shape');
  if (times.slice(0, mph.length).some((t, i) => t !== start + i * HOUR)) throw new Error('forecast hours are not in a row');
  return { id, issued: iso(issued), start: iso(start), mph };
}

// California ISO "Today's Outlook" supply file: wind in MW every five minutes, Pacific time
export function readGrid(date, csv) {
  const [head, ...rows] = csv.trim().split(/\r?\n/).map(l => l.split(','));
  const w = head.findIndex(h => h.trim() === 'Wind');
  if (w < 0) throw new Error('no Wind column');
  const hours = Array.from({ length: 24 }, () => []);
  for (const r of rows) {
    const h = Number(r[0]?.split(':')[0]), v = r[w]?.trim() ? Number(r[w]) : NaN;
    if (hours[h] && Number.isFinite(v)) hours[h].push(v);
  }
  const wind = hours.map(a => a.length >= 6 ? Math.max(0, Math.round(a.reduce((x, y) => x + y, 0) / a.length)) : null);
  if (wind.filter(x => x !== null).length < 20) throw new Error('too few hours');
  return { date, wind };
}

// Each forecast keeps only the hours before the next one starts
export function mergeForecast(layers, fresh, at = now) {
  const from = Object.fromEntries(fresh.map(r => [r.id, Date.parse(r.start)]));
  const old = layers.map(layer => layer.map(r => {
    let a = Date.parse(r.start), mph = r.mph;
    if (from[r.id] !== undefined) mph = mph.slice(0, Math.max(0, (from[r.id] - a) / HOUR));
    const drop = Math.max(0, Math.ceil((at - KEEP - a) / HOUR));
    return { ...r, start: iso(a + drop * HOUR), mph: mph.slice(drop) };
  }).filter(r => r.mph.length)).filter(l => l.length);
  return fresh.length ? [...old, fresh] : old;
}

async function main(file) {
  const data = JSON.parse(await readFile(file, 'utf8')), fresh = [];
  for (const [id, [lat, lon]] of Object.entries(SPOTS)) {
    try {
      fresh.push(readForecast(id, await get(`https://forecast.weather.gov/MapClick.php?lat=${lat}&lon=${lon}&FcstType=digitalDWML`)));
    } catch (e) { console.warn(`${id}: ${e.message}`); }
  }
  data.wind = mergeForecast(data.wind, fresh);

  const have = new Set(data.caiso.filter(c => !c.wind.includes(null)).map(c => c.date));
  for (let i = 1; i <= 5; i++) {
    const date = pacificDay(now - i * DAY);
    if (have.has(date)) continue;
    try {
      const day = readGrid(date, await get(`https://www.caiso.com/outlook/history/${date.replaceAll('-', '')}/fuelsource.csv`));
      data.caiso = [...data.caiso.filter(c => c.date !== date), day];
    } catch (e) { console.warn(`state grid ${date}: ${e.message}`); }
  }
  const oldest = pacificDay(now - KEEP);
  data.caiso = data.caiso.filter(c => c.date >= oldest).sort((a, b) => a.date < b.date ? -1 : 1);
  if (data.readings && Date.parse(data.readings.start) + data.readings.north.length * HOUR < now - KEEP) data.readings = null;
  data.updated = iso(Math.floor(now / 1000) * 1000);
  await writeFile(file, JSON.stringify(data) + '\n');
  console.log(`${fresh.length} of ${Object.keys(SPOTS).length} forecasts, state grid through ${data.caiso.at(-1)?.date}`);
  if (fresh.length < 6) process.exitCode = 1; // shows up as a failed run
}
if (process.argv[2]) await main(process.argv[2]);
