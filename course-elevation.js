/* LAB · real ground for Course Prep and the live hole, from USGS 3DEP (public domain).
   Reads data/links-elevation/<course>.json (built by lab/build-elevation.cjs) on demand.
   Display only: it fills <span|div data-elev-course data-elev-hole [data-elev-mode="chip"]>
   slots that the app has already rendered. No slot data, no network or an unmapped hole
   leaves the slot empty (empty slots are hidden in CSS). Reads and writes no golf state. */
(() => {
  'use strict';
  const cache = new Map();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  function load(id) {
    if (!/^[a-z0-9_-]+$/i.test(id || '')) return Promise.resolve(null);
    if (!cache.has(id)) cache.set(id, fetch('./data/links-elevation/' + id + '.json')
      .then(r => r.ok ? r.json() : null)
      .then(d => d && d.schema === 1 && d.id === id && d.holes ? d : null)
      .catch(() => null)
      .then(d => { if (d) cache.set(id, d); else cache.delete(id); return d; }));
    return Promise.resolve(cache.get(id));
  }
  const usable = e => !!e && [e.tee, e.pin, e.change].every(Number.isFinite);
  const compass = d => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(d / 45) % 8];
  // Under 3 ft over a whole hole is inside what a 25-yd sample of a 1 m model can tell apart.
  function words(e) {
    const ft = Math.round(e.change);
    return Math.abs(ft) < 3 ? 'About level' : Math.abs(ft) + ' ft ' + (ft > 0 ? 'uphill' : 'downhill');
  }
  function chip(e) {
    const ft = Math.round(e.change);
    return Math.abs(ft) < 3 ? 'LEVEL TEE–GREEN' : (ft > 0 ? '↑' : '↓') + Math.abs(ft) + ' FT TEE–GREEN';
  }
  // Side view of the ground along the mapped route. Height is stretched to fill the box.
  function profile(e) {
    const p = Array.isArray(e.profile) ? e.profile.filter(Number.isFinite) : [];
    if (p.length < 3) return '';
    const lo = Math.min(...p), hi = Math.max(...p), span = Math.max(hi - lo, 6), W = 300, H = 54, pad = 6;
    const x = i => (i / (p.length - 1)) * W, y = v => pad + (1 - (v - lo) / span) * (H - pad * 2);
    const line = p.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
    return '<svg class="elev-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Side view of the ground from tee to green">' +
      '<path d="' + line + ' L' + W + ' ' + H + ' L0 ' + H + ' Z" style="fill:var(--elev-fill)"/>' +
      '<path d="' + line + '" style="fill:none;stroke:var(--elev-line);stroke-width:2;vector-effect:non-scaling-stroke"/></svg>';
  }
  function card(e) {
    const g = e.green, tilt = g && g.mapped && g.rmsIn <= 6 && Number.isFinite(g.tiltPct) && Number.isFinite(g.falls);
    const mid = Number.isFinite(e.high) && Number.isFinite(e.low) ? [Math.round(e.high - Math.max(e.tee, e.pin)), Math.round(Math.min(e.tee, e.pin) - e.low)] : [0, 0];
    const between = mid[0] >= 8 ? 'climbs ' + mid[0] + ' ft above both ends on the way' : mid[1] >= 8 ? 'dips ' + mid[1] + ' ft below both ends on the way' : '';
    return '<span class="elev-eyebrow">REAL GROUND</span>' +
      '<p class="elev-head"><b>' + esc(words(e)) + '</b> tee to green' + (between ? ' · ' + between : '') + '</p>' +
      '<div class="elev-chart">' + profile(e) + '<div class="elev-ends"><span>Tee ' + Math.round(e.tee) + ' ft</span><span>Green ' + Math.round(e.pin) + ' ft</span></div></div>' +
      (tilt ? '<p class="elev-green">Green falls <b>' + compass(g.falls) + '</b>, ' + (g.tiltPct >= 3 ? 'steep' : g.tiltPct >= 1.5 ? 'moderate' : 'gentle') + ' (' + g.tiltPct.toFixed(1) + '%). Whole-green tilt, not contours.</p>' : '') +
      '<p class="elev-src">USGS 3DEP 1 m elevation, sampled every ' + (e.step || 25) + ' yd along the mapped route. Height is stretched to fit. No plays-like yardage is worked out from it.</p>';
  }
  function paint(slot, d) {
    if (!slot.isConnected) return;
    // A slot the app has since pointed at another hole must not take a late answer.
    const e = d && d.id === slot.dataset.elevCourse ? d.holes[slot.dataset.elevHole] : null;
    if (!usable(e)) { slot.textContent = ''; return; }
    if (slot.dataset.elevMode === 'chip') { slot.textContent = chip(e); slot.title = words(e) + ' tee to green · USGS 3DEP'; }
    else slot.innerHTML = card(e);
  }
  function fill(root) {
    (root || document).querySelectorAll('[data-elev-course]').forEach(slot => {
      const id = slot.dataset.elevCourse, hit = cache.get(id);
      if (hit && !(hit instanceof Promise)) paint(slot, hit);
      else load(id).then(d => paint(slot, d));
    });
  }
  const slot = (id, n, mode) => /^[a-z0-9_-]+$/i.test(id || '') && Number.isFinite(+n)
    ? (mode === 'chip' ? '<span class="elev-chip" data-elev-mode="chip"' : '<div class="elev-card"') +
      ' data-elev-course="' + esc(id) + '" data-elev-hole="' + (+n) + '">' + (mode === 'chip' ? '</span>' : '</div>') : '';
  window.CaddieElevation = Object.freeze({load, fill, slot, words, chip, usable,
    hole: (id, n) => { const d = cache.get(id); return d && !(d instanceof Promise) && d.holes[n] || null; }});
})();
