#!/usr/bin/env node
// Writes data/widget-summary.json for the Home Screen widget: the newest range day,
// club by club, and the rounds that arrived through the published feeds.
//
// SAME RULES AS THE APP. Nothing is re-analysed. The club numbers come from app.js's
// own functions, lifted out of the file text at run time (isClearMishit, struckShots,
// premierMeans, analysisClubs, analysisDelivery, clubCanon, clubEvidenceKey,
// clubCanonLabel, sameRound, targetedRound) plus bay-takeaways.js prepare(), which is
// exactly how the full-day Range view builds its one combined set per club. The feeds
// are replayed in fetchFeed()'s order with applyFeed()'s bay and round semantics.
//
// Fed rounds only: nothing from the phone (localStorage) is read or exported, and
// simulator rounds are left out exactly as realRounds() leaves them out.
// Run after adding a range or round feed:  node scripts/build-widget-summary.cjs
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'widget-summary.json');
const MAX_BYTES = 50000;
const APP = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

// ── Lift named top-level functions out of app.js. Each one closes with a "}" alone at the
// start of a line (app.js's own layout), which avoids parsing regex and template literals.
function lift(name) {
  const start = APP.indexOf('\nfunction ' + name + '(');
  if (start < 0) throw new Error('app.js has no function ' + name);
  const end = APP.indexOf('\n}', start + 1);
  if (end < 0) throw new Error('unterminated function ' + name);
  return APP.slice(start + 1, end + 2);
}
const LIFTED = ['rangeShotMedian', 'isClearMishit', 'struckShots', 'mishitShots', 'premierN', 'shotRank', 'premierShots',
  'premierMeans', 'meanKeyed', 'apexFeet', 'analysisClubs', 'analysisDelivery', 'clubAbbr', 'clubBaseName', 'clubCanon',
  'clubEvidenceKey', 'clubCanonLabel', 'sameRound', 'targetedRound'];
function appRules() {
  const ctx = { S: { carries: [] }, window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'bay-takeaways.js'), 'utf8'), ctx);
  vm.runInContext(LIFTED.map(lift).join('\n') + '\nthis.rules={' + LIFTED.join(',') + '};', ctx);
  const takeaways = ctx.CaddieBayTakeaways || ctx.window.CaddieBayTakeaways;
  if (!takeaways || typeof takeaways.prepare !== 'function') throw new Error('bay-takeaways.js prepare() unavailable');
  return { ...ctx.rules, prepare: takeaways.prepare };
}

// The feed files, in fetchFeed()'s order, read from app.js so the two cannot drift.
function feedFiles() {
  const m = /function fetchFeed\(\)\{[\s\S]*?Promise\.all\(\[([^\]]+)\]/.exec(APP);
  if (!m) throw new Error('fetchFeed() feed list not found in app.js');
  return [...m[1].matchAll(/'([^']+\.json)'/g)].map(x => x[1]);
}

// applyFeed()'s bay and round handling, verbatim in effect.
function replay(R, files) {
  const bays = [], rounds = [], seen = new Set();
  for (const file of files) {
    const p = path.join(ROOT, file);
    if (!fs.existsSync(p)) continue;
    for (const e of JSON.parse(fs.readFileSync(p, 'utf8')).entries || []) {
      if (!e.id || seen.has(e.id)) continue;
      let applied = true;
      if (e.type === 'bay' && e.bay) bays.push({ ...e.bay, _fid: e.id });
      else if (e.type === 'bay-update') {
        const b = bays.find(x => x._fid === e.target) || bays.find(x => e.setupMatch && (x.setup || '').startsWith(e.setupMatch));
        if (!b || !e.bay) applied = false;
        else { const detail = e.bay.detail ? { ...(b.detail || {}), ...e.bay.detail } : b.detail; Object.assign(b, e.bay); if (e.bay.detail) b.detail = detail; }
      } else if (e.type === 'bay-shot-heights') {
        const b = bays.find(x => x._fid === e.target);
        if (!b || !Array.isArray(b.detail?.rangeShots)) applied = false;
        else for (const patch of e.groups || []) {
          const g = b.detail.rangeShots.find(x => x.club === patch.club && x.target === patch.target);
          for (const [n, h] of (g && patch.readings) || []) {
            const s = g.shots?.find(x => x.shot === n);
            if (s && (s.carry != null || s.total != null) && R.apexFeet(h) != null) s.height = h;
          }
        }
      } else if (e.type === 'bay-remove') { for (let i = bays.length - 1; i >= 0; i--) if (e.target && bays[i]._fid === e.target) bays.splice(i, 1); }
      else if (e.type === 'round' && e.round) {
        if (!rounds.some(r => r.feedId === e.id) && !R.sameRound(rounds, e.round))
          rounds.push({ feedId: e.id, troubles: [], putts: null, note: '', holes: [], ...e.round });
      } else if (e.type === 'round-update' && e.round) {
        const r = R.targetedRound(rounds, e, e.round);
        if (!r) applied = false;
        else {
          const { holes, force, ...rest } = e.round;
          if (r.live && !force) Object.keys(rest).forEach(k => { if (r[k] == null || r[k] === '') r[k] = rest[k]; });
          else Object.assign(r, rest);
          if (Array.isArray(holes) && Array.isArray(r.holes)) {
            holes.forEach(h => { const hit = r.holes.find(x => x.n === h.n); if (hit) Object.assign(hit, h); else if (h.s != null) r.holes.push(h); });
            r.holes.sort((a, b) => a.n - b.n);
            if (rest.score == null && r.holes.every(h => h.s != null)) r.score = r.holes.reduce((a, h) => a + h.s, 0);
            if (rest.par == null && r.holes.every(h => h.par != null)) r.par = r.holes.reduce((a, h) => a + h.par, 0);
          }
        }
      } else applied = !/^(bay|round)/.test(e.type || '');
      if (applied) seen.add(e.id);   // a missing-target update is retried by later files, as on the phone
    }
  }
  return { bays, rounds };
}

const r1 = v => (v == null || !Number.isFinite(+v) ? null : Math.round(+v * 10) / 10);
const swing = b => !b.discipline || b.discipline === 'swing';

/** The newest range day, exactly as the full-day Range view assembles it. */
function practice(R, bays) {
  const dates = [...new Set(bays.filter(b => swing(b) && b.date && b.detail?.rangeShots?.length).map(b => b.date))].sort();
  for (const date of dates.reverse()) {
    const withCanon = bays.map((x, index) => ({ ...x, index, detail: { ...(x.detail || {}),
      rangeShots: (x.detail?.rangeShots || []).map(g => ({ ...g, canon: R.clubEvidenceKey(g.club),
        canonicalLabel: /\[|·\s*(before cue|club first)/i.test(g.club) ? R.clubCanonLabel(R.clubEvidenceKey(g.club)) : undefined })) } }));
    const day = R.prepare(date, withCanon, R.isClearMishit);
    if (!day.usable) continue;
    const d = { combinedDay: true, clubs: day.clubs.map(g => ({ club: g.club, n: g.shots.length })), rangeShots: day.clubs };
    const analyzed = R.analysisClubs(d), delivery = R.analysisDelivery(d);
    const sources = bays.filter(b => b.date === date && swing(b));
    const review = sources.map(b => b.detail?.sessionReview).find(Boolean);
    const written = review?.takeaway || sources.map(b => b.detail?.gist || b.finding).find(Boolean) || null;
    return {
      date,
      title: review?.title || (sources.length === 1 ? sources[0].setup || sources[0].mode || 'Range' : `Range day · ${sources.length} sessions`),
      clubs: day.clubs.map(g => {
        const a = analyzed.find(c => c.club === g.club) || {}, x = delivery.find(c => c.club === g.club) || {};
        return { club: g.club, clean: g.shots.length, captured: g.sourceCount, carry: r1(a.carry), best5: r1(a.best),
          path: r1(a.path ?? x.path), faceToPath: r1(a.ftp ?? x.ftp) };
      }),
      focus: written ? String(written).split('\n')[0] : null,
    };
  }
  return null;
}

/** Fed outdoor rounds only (realRounds() leaves simulator cards out). Newest first. */
function stats(rounds) {
  const count = (holes, k) => {
    const known = holes.filter(h => typeof h[k] === 'boolean');
    return known.length ? { hit: known.filter(h => h[k]).length, of: known.length } : null;
  };
  const list = rounds.filter(r => !r.sim).map(r => {
    const holes = Array.isArray(r.holes) ? r.holes : [];
    const putts = r.putts != null ? +r.putts : (holes.length && holes.every(h => h.putts != null) ? holes.reduce((a, h) => a + +h.putts, 0) : null);
    return { date: r.date, course: r.course, nine: r.nine || null, score: r.score ?? null, par: r.par ?? null, putts: Number.isFinite(putts) ? putts : null,
      gir: count(holes, 'gir'), fw: count(holes, 'fw') };
  }).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return { rounds: list, source: 'fed rounds only' };
}

const FORBIDDEN = /note|why|lat|lon|here|gps|token|key|email|phone|address/i;
function check(doc) {
  const walk = (v, p) => {
    if (v && typeof v === 'object') for (const k of Object.keys(v)) {
      if (!Array.isArray(v) && FORBIDDEN.test(k)) throw new Error('widget-summary: unexpected field ' + p + '.' + k);
      walk(v[k], p + '.' + k);
    }
  };
  walk(doc, '$');
  if (Buffer.byteLength(JSON.stringify(doc)) > MAX_BYTES) throw new Error('widget-summary: over 50 KB');
  return doc;
}

function build(generatedAt = new Date().toISOString()) {
  const R = appRules();
  const { bays, rounds } = replay(R, feedFiles());
  return check({ schema: 1, generatedAt, practice: practice(R, bays), stats: stats(rounds) });
}

module.exports = { build, check, feedFiles, lift, MAX_BYTES };

if (require.main === module) {
  const doc = build();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + '\n');
  console.log(`widget-summary: ${doc.practice ? doc.practice.date + ' · ' + doc.practice.clubs.length + ' clubs' : 'no range day'} · ${doc.stats.rounds.length} fed rounds`);
}
