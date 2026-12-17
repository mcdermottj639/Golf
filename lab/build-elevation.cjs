'use strict';
/* LAB · builds data/links-elevation/<course>.json from USGS 3DEP.
   Source: USGS 3D Elevation Program, 3DEPElevation ImageServer (public domain).
   The course geometry comes from the existing packs (read only). Positions are
   taken through the game's own engine so they match what a player sees.
   Usage: node lab/build-elevation.cjs [course-id ...]   (skips files that exist; --force rebuilds) */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const OUT = path.join(root, 'data/links-elevation');
const URL3DEP = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/getSamples';
const YD = 1.0936, FT = 3.28084;

function engine() {
  const w = {};
  vm.runInContext(fs.readFileSync(path.join(root, 'links-v4/engine.js'), 'utf8'),
    vm.createContext({window: w, console, Math, performance: {now: () => 0}}));
  return w.LinksEngine;
}
const inPoly = (p, pts) => {
  let c = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const xi = pts[i], yi = pts[i + 1], xj = pts[j], yj = pts[j + 1];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const along = (pts, step) => {
  const out = [pts[0]]; let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let d = step - carry;
    while (d < L) { out.push([a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]); d += step; }
    carry = (carry + L) % step;
  }
  out.push(pts[pts.length - 1]);
  return out;
};
async function sample(lonlat) {
  const out = [];
  for (let i = 0; i < lonlat.length; i += 350) {
    const part = lonlat.slice(i, i + 350);
    const body = new URLSearchParams({
      geometry: JSON.stringify({points: part.map(p => [+p[0].toFixed(7), +p[1].toFixed(7)]), spatialReference: {wkid: 4326}}),
      geometryType: 'esriGeometryMultipoint', returnFirstValueOnly: 'true',
      interpolation: 'RSP_BilinearInterpolation', f: 'json'
    });
    let j;
    for (let attempt = 0; ; attempt++) {
      try {
        const r = await fetch(URL3DEP, {method: 'POST', body});
        j = await r.json();
        if (Array.isArray(j.samples)) break;
        throw new Error(JSON.stringify(j).slice(0, 200));
      } catch (e) {
        if (attempt >= 2) throw e;
        await new Promise(r => setTimeout(r, 2500 * (attempt + 1)));
      }
    }
    const got = new Array(part.length).fill(null);
    for (const s of j.samples) {
      const v = Number(s.value);
      got[s.locationId] = Number.isFinite(v) && v > -500 ? {m: v, res: s.resolution} : null;
    }
    out.push(...got);
  }
  return out;
}
// least squares for z = c + a·x + b·y + q·(x²+y²)
function fit(rows) {
  const n = 4, A = Array.from({length: n}, () => new Array(n + 1).fill(0));
  for (const [x, y, z] of rows) {
    const f = [1, x, y, x * x + y * y];
    for (let i = 0; i < n; i++) { for (let k = 0; k < n; k++) A[i][k] += f[i] * f[k]; A[i][n] += f[i] * z; }
  }
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]];
    if (Math.abs(A[i][i]) < 1e-9) return null;
    for (let r = 0; r < n; r++) if (r !== i) { const m = A[r][i] / A[i][i]; for (let k = i; k <= n; k++) A[r][k] -= m * A[i][k]; }
  }
  const s = A.map((r, i) => r[n] / r[i]);
  let e = 0; for (const [x, y, z] of rows) e += (z - (s[0] + s[1] * x + s[2] * y + s[3] * (x * x + y * y))) ** 2;
  return {c: s[0], a: s[1], b: s[2], q: s[3], rms: Math.sqrt(e / rows.length)};
}

async function build(file, LinksEngine) {
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  const numbers = (pack.holes || []).filter(h => Array.isArray(h.path) && h.path.length > 1 && h.mapReady !== false).map(h => h.n);
  if (!numbers.length) return null;
  const lat0 = pack.center[0], lon0 = pack.center[1], ky = YD * 111320, kx = ky * Math.cos(lat0 * Math.PI / 180);
  const LL = p => [lon0 + p[0] / kx, lat0 + p[1] / ky];
  const pts = [], jobs = [];
  for (const n of numbers) {
    const g = new LinksEngine(pack, n), h = g.hole;
    const line = along(h.path.slice(0, -1).concat([h.pin]), 25);
    const grid = [], bb = h.green.bb;
    for (let x = bb[0]; x <= bb[2]; x += 3) for (let y = bb[1]; y <= bb[3]; y += 3) if (inPoly([x, y], h.green.pts)) grid.push([x, y]);
    const job = {n, h, i0: pts.length, line: line.length, grid};
    pts.push(...line.map(LL), ...grid.map(LL));
    jobs.push(job);
  }
  const z = await sample(pts);
  const holes = {}; let fits = 0;
  for (const job of jobs) {
    const {h} = job, prof = z.slice(job.i0, job.i0 + job.line), gz = z.slice(job.i0 + job.line, job.i0 + job.line + job.grid.length);
    if (prof.some(v => !v)) continue;
    const ft = prof.map(v => Math.round(v.m * FT * 10) / 10);
    const o = {tee: ft[0], pin: ft[ft.length - 1], change: Math.round((ft[ft.length - 1] - ft[0]) * 10) / 10,
      low: Math.min(...ft), high: Math.max(...ft), step: 25, profile: ft, res: Math.max(...prof.map(v => v.res))};
    const rows = job.grid.map((p, i) => gz[i] && [p[0] - h.gc[0], p[1] - h.gc[1], gz[i].m * YD]).filter(Boolean);
    const s = rows.length >= 12 && fit(rows);
    if (s) {
      // engine convention: slope = downhill gradient; slope(p) = [bx,by] + dome·(p−gc)/gr
      const bx = -s.a, by = -s.b, dome = -2 * s.q * h.gr, tilt = Math.hypot(bx, by);
      o.green = {bx: +bx.toFixed(5), by: +by.toFixed(5), dome: +dome.toFixed(5), tiltPct: +(tilt * 100).toFixed(2),
        // compass bearing the green falls toward (0 = north, 90 = east)
        falls: Math.round((Math.atan2(bx, by) * 180 / Math.PI + 360) % 360),
        n: rows.length, rmsIn: +(s.rms * 36).toFixed(1), mapped: !h.green.drawn};
      fits++;
    }
    holes[job.n] = o;
  }
  return {id: pack.id, name: pack.name, schema: 1,
    source: {dataset: 'USGS 3D Elevation Program (3DEP), 3DEPElevation ImageServer dynamic mosaic',
      url: URL3DEP, license: 'U.S. Government work, public domain', fetched: new Date().toISOString().slice(0, 10),
      method: 'Bilinear samples every 25 yd along the mapped route and on a 3 yd grid inside each green. The green entry is a least-squares plane plus one crown/bowl term, a whole-green tilt, not surveyed contours.'},
    units: {profile: 'ft above datum (NAVD88)', green: 'grade as rise/run; engine downhill convention'},
    holes, coverage: {holes: numbers.length, withElevation: Object.keys(holes).length, withGreenFit: fits, points: pts.length}};
}

(async () => {
  const args = process.argv.slice(2), force = args.includes('--force'), want = args.filter(a => !a.startsWith('--'));
  const LinksEngine = engine(), dir = path.join(root, 'data/course-prep/packs');
  fs.mkdirSync(OUT, {recursive: true});
  const index = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const id = f.replace(/\.json$/, ''), out = path.join(OUT, f);
    if (want.length && !want.includes(id)) continue;
    try {
      let d = !force && fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : null;
      if (!d) { d = await build(path.join(dir, f), LinksEngine); if (d) fs.writeFileSync(out, JSON.stringify(d) + '\n'); }
      if (!d) { console.log(id, 'no mapped holes'); continue; }
      index[id] = d.coverage; console.log(id, JSON.stringify(d.coverage));
    } catch (e) { console.log(id, 'BLOCKED', String(e.message || e).slice(0, 160)); }
  }
  if (!want.length) fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({schema: 1, courses: index}, null, 1) + '\n');
})();
