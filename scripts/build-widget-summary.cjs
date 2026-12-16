#!/usr/bin/env node
'use strict';

// Run Classic's importer and readers against the public feeds in a fresh, empty
// profile. No browser, saved rounds, network calls, or second set of shot rules.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'data/widget-summary.json');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function readers() {
  const el = { addEventListener(){}, querySelectorAll: () => [], classList:{ add(){}, remove(){}, toggle(){} }, style:{}, dataset:{} };
  const window = { addEventListener(){}, matchMedia: () => ({matches:false, addEventListener(){}}),
    CaddieReview:require('../round-review.js'), CaddieBayTakeaways:require('../bay-takeaways.js') };
  const context = vm.createContext({
    window, navigator:{}, setTimeout(){}, clearTimeout(){}, setInterval(){},
    document:{ addEventListener(){}, body:el, querySelector:() => el, getElementById:() => el, querySelectorAll:() => [] },
    localStorage:{ getItem:() => null, setItem(){} }
  });
  for (const f of ['lessons.js','courses-db.js','course-cards.js']) vm.runInContext(read(f), context);
  // As in tests/source-rounds.cjs, stop before browser boot and use the app's
  // own apply-once logic. Empty the two collections to exclude any seed rows.
  const src = read('app.js'), boot = src.indexOf('// ---------- Boot ----------');
  if (boot < 0) throw Error('Classic boot boundary is missing');
  vm.runInContext(src.slice(0, boot) + `
    rerender = toast = () => {};
    load();
    S.bays = []; S.rounds = [];
    window.reader = { applyFeed, baysFor, bayDayData, analysisClubs, bagRank,
      roundAnalysis, rounds:S.rounds, excludeLiveBays(){ S.bays = S.bays.filter(b => !b.live); } };
  })();`, context);
  // Read the same ordered feed list used by Classic and its course-prep test.
  const list = src.match(/Promise\.all\(\[([^\]]+)\]\.map\(name => fetch/);
  if (!list) throw Error('Missing Classic feed list');
  window.reader.files = [...list[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  return window.reader;
}

function publishedFeeds(files) {
  for (const f of fs.readdirSync(root)) {
    if (/^(range|round)-.*-feed\.json$/.test(f) && !files.includes(f)) {
      throw Error('Register the new feed in fetchFeed() first: ' + f);
    }
  }
  return files.map(f => JSON.parse(read(f)));
}

function line(text) {
  return typeof text === 'string' && text.trim() && !/[\r\n]/.test(text) ? text : null;
}

function practice(app) {
  const ranges = app.baysFor('swing').map(row => row.b).filter(b => b.date && b._fid && !b.live);
  if (!ranges.length) return null;
  const date = ranges[0].date;
  const sessions = ranges.filter(b => b.date === date);
  // Clubs cover the whole day. Attribute the focus to the last source session
  // on that day so a batch-specific finding isn't presented as a day total.
  const last = sessions.at(-1);
  const batch = line(last.detail?.practiceLab?.batch) || 'session ' + sessions.length;
  const title = sessions.length > 1 ? 'Range day · ' + sessions.length + ' sessions · ' + batch + ' focus'
    : line(last.setup) || line(last.mode) || 'Range day';
  const day = app.bayDayData(last);
  const groups = [...day.clubs].sort((a,b) => app.bagRank(a.club) - app.bagRank(b.club) || a.club.localeCompare(b.club));
  const metrics = app.analysisClubs({rangeShots:groups});
  const clubs = groups.map(({canon, sourceCount, shots}, i) => {
    const {n, carry, bestN, best, path, ftp} = metrics[i];
    // Classic may show "Best 3" or average only measured values. Neither
    // amounts to five measured carries for the widget's best5 field.
    const five = bestN === 5 && shots.filter(s => Number.isFinite(s.carry)).length >= 5;
    return {club:canon, clean:n, captured:sourceCount, carry, best5:five ? best : null, path, faceToPath:ftp};
  });
  return {date, title, clubs, focus:line(last.finding) || line(last.detail?.gist)};
}

function summary(feeds, generatedAt = new Date().toISOString()) {
  const app = readers();
  for (const feed of feeds ?? publishedFeeds(app.files)) {
    if (!Array.isArray(feed.entries)) throw Error('Invalid public feed');
    app.applyFeed(feed);
  }
  app.excludeLiveBays();
  const numeric = value => Number.isFinite(value) ? value : null;
  const rounds = [...app.rounds].filter(r => r.feedId && !r.live)
    .sort((a,b) => (b.date || '').localeCompare(a.date || ''))
    .map(r => {
      const a = app.roundAnalysis(r);
      const complete = a.holes.length && a.holes.length === r.holes.length;
      const eligible = a.holes.filter(h => h.par > 3).length;
      return {date:r.date ?? null, course:line(r.course), score:numeric(r.score),
        par:numeric(r.par) ?? (complete ? a.par : null),
        putts:numeric(r.putts) ?? (complete && a.putts.n === a.holes.length ? a.putts.total : null),
        gir:complete && a.gir.n === a.holes.length ? a.gir.hit : null,
        fw:complete && eligible && a.fw.n === eligible ? a.fw.hit : null};
    });
  return {schema:1, generatedAt, practice:practice(app), stats:{rounds, source:'fed rounds only'}};
}

function encode(data) {
  const bytes = JSON.stringify(data) + '\n';
  if (Buffer.byteLength(bytes) >= 50000) throw Error('Widget must be under 50 KB');
  return bytes;
}

if (require.main === module) {
  const data = summary();
  const existing = fs.existsSync(output) ? fs.readFileSync(output, 'utf8') : '';
  const stamp = existing && JSON.parse(existing).generatedAt;
  // An unrelated site release must not make old readings appear newer.
  if (!stamp || encode({...data, generatedAt:stamp}) !== existing) fs.writeFileSync(output, encode(data));
}
module.exports = {summary, encode};
