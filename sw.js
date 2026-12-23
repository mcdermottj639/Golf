// Caddie HQ service worker — offline-first cache of the app shell.
const CACHE = 'caddiehq-v322';  // bump `BUILD` in app.js to match
const ASSETS = ['./', './index.html', './styles.css', './revamp.css', './practice-lab.js', './practice-lab.css', './overview.js', './overview.css', './golfplus/index.html','./golfplus/night.html','./golfplus/weekly.html','./golfplus/stroke.html','./golfplus/dashboard.js', './data/practice-lab/lower-hands-2026-11-17.json', './explorer.js', './app.js', './lessons.js', './courses-db.js',
  './course-cards.js', './manifest.webmanifest', './icon.svg', './futurefit33-rh.jpg', './coach-feed.json', './front9-feed.json', './path-feed.json', './corrections-20260922.json', './range-20260922-feed.json', './futurefit-feed.json', './range-20260925-feed.json', './bag-20261001-feed.json', './bag-20261024-feed.json', './range-20261001-feed.json', './round-20261001-feed.json', './range-20261104-feed.json', './range-20261111-feed.json', './range-20261114-feed.json', './range-20261117-feed.json', './round-takeaways.js', './bay-takeaways.js', './round-review.js', './round-review.css', './hole-guide.js', './course-prep.js', './course-prep.css', './ux-journey.css', './course-prep-data.js', './course-packs.js', './course-prep-feed.json', './links-game.js', './links-game.css', './links-scene.js', './vendor/three-r186.js', './assets/links/oak.webp',
  './links-v4/review.js', './links-v4/twin.js', './links-v4/twin.css', './links-v4/home.js', './links-v4/home.css', './links-v4/bag.js', './links-v4/career.css', './links-v4/career.js', './links-v4/cinema.js', './links-v4/club.js', './links-v4/courses.js', './links-v4/engine.js', './links-v4/fonts/BarlowCondensed_700Bold.woff', './links-v4/fonts/DMSans_400Regular.woff', './links-v4/fonts/DMSans_700Bold.woff', './links-v4/fonts/barlow-condensed-license.txt', './links-v4/fonts/dm-sans-license.txt', './links-v4/green.js', './links-v4/host.js', './links-v4/index.html', './links-v4/main.js', './links-v4/notebook.css', './links-v4/notebook.js', './links-v4/overlay.js', './links-v4/scout.js', './links-v4/sky.js', './links-v4/sound.js', './links-v4/strategy.css', './links-v4/strategy.js', './links-v4/style.css', './links-v4/tour.css', './links-v4/tour.js', './links-v4/trainer.css', './links-v4/trainer.js', './links-v4/trees.js', './links-v4/weather.js', './links-v4/world.js',
  './today/OFL.txt', './today/bag.js', './today/compare.js', './today/compare-data.js', './today/compare.css', './today/course-stats.js', './today/tools.js', './today/hole1.webp', './today/hole10.webp', './today/hole11.webp', './today/hole12.webp', './today/hole13.webp', './today/hole14.webp', './today/hole15.webp', './today/hole16.webp', './today/hole17.webp', './today/hole18.webp', './today/hole2.webp', './today/hole3.webp', './today/hole4.webp', './today/hole5.webp', './today/hole6.webp', './today/hole7.webp', './today/hole8.webp', './today/hole9.webp', './today/home.js', './today/index.html', './today/journal.css', './today/maps.js', './today/model.js', './today/play.js', './today/putt.js', './today/records.js', './today/rounds.js', './today/studio.html', './today/today.css', './today/today.js', './today/train.js'];

const BUILD = CACHE.slice('caddiehq-'.length);
const urlFor = path => new URL(path, self.location.href).href;
// Fetch changed entry files with a fresh CDN key, then store them under
// their normal URLs. Do not let a stale HTTP response replace them on resume.
const entry = new Set(['./today/model.js','./today/putt.js','./golfplus/index.html','./golfplus/dashboard.js','./golfplus/night.html','./golfplus/weekly.html','./golfplus/stroke.html','./','./index.html','./app.js','./today/index.html',
  './links-v4/review.js','./links-v4/twin.js','./links-v4/twin.css','./links-v4/overlay.js','./links-v4/cinema.js',
  './links-game.js','./links-v4/home.js','./links-v4/home.css',
  './links-v4/index.html','./links-v4/main.js','./links-v4/engine.js',
  './links-v4/green.js','./links-v4/sound.js','./links-v4/weather.js','./links-v4/world.js','./links-v4/style.css','./links-v4/trainer.js',
  './today/today.js','./today/compare.css','./today/tools.js',
  './today/today.css','./today/course-stats.js','./overview.js','./overview.css','./practice-lab.js'].map(urlFor));
async function installShell(){
  const cache = await caches.open(CACHE);
  const files = ASSETS.filter(path => !entry.has(urlFor(path)));
  await Promise.all([
    cache.addAll(files.map(path => new Request(urlFor(path), {cache:'reload'}))),
    ...Array.from(entry, async url => {
      const res = await fetch(url+'?release='+BUILD, {cache:'no-store'});
      if(!res.ok) throw Error('Shell download failed');
      if(url === urlFor('./app.js') && !(await res.clone().text()).includes("const BUILD = '"+BUILD+"';"))
        throw Error('The app and updater versions differ');
      await cache.put(url,res);
    })
  ]);
  await self.skipWaiting();
}
self.addEventListener('install', e => e.waitUntil(installShell()));
self.addEventListener('message', e => {
  if(e.data === 'caddie-build') e.ports[0]?.postMessage(BUILD);
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => /^caddiehq-v\d+$/.test(k) && k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // External Maps/imagery responses must never enter the offline cache.
  if (new URL(e.request.url).origin !== self.location.origin) return;
  // Pack writes are validated and owned by course-packs.js; never duplicate in the shell cache.
  if (new URL(e.request.url).pathname.includes('/data/course-prep/packs/')) return;
  // no-store defeats GitHub Pages' 10-minute HTTP cache so updates land
  // immediately; the SW cache still serves everything offline.
  const url = new URL(e.request.url);
  if(e.request.mode==='navigate' && [urlFor('./'),urlFor('./index.html')].includes(url.origin+url.pathname)){
    url.search='';
  }
  // Use the same versioned bytes on first load, after installation and offline. A file that did not change in
  // this release still asks by its older number. v320 and v321 left Play Links at v319, so after those updates
  // it could not open offline until it had been opened online once. A newer number belongs to the next release
  // and must come from the network.
  const asked=/^\?release=v(\d+)$/.exec(url.search);
  if(asked && +asked[1]<=+BUILD.slice(1) && entry.has(url.origin+url.pathname))url.search='';
  if(entry.has(url.href)){
    e.respondWith(caches.open(CACHE).then(c => c.match(url.href)).then(hit =>
      hit || fetch(e.request, {cache:'no-store'})));
    return;
  }
  const cached=()=>caches.open(CACHE).then(c=>c.match(e.request));
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).then(res => {
      if(!res.ok)return cached().then(old=>old||res);
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(cached)
  );
});
