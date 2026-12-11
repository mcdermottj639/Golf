/* v302 Overview, Phase 3 (Jack OK, Dec 11 2026). Ported from the Caddie HQ LAB (caddie-duo.js).
   DISPLAY ONLY. Every figure is read from what Overview already renders (the hero, The numbers,
   The one thing) or from the saved state (localStorage 'caddiehq_v1', read only, never written).
   No number, calculation or logic changes; a piece with no data is left out.
   1  The one thing: one line under the hero's four numbers (tap = scroll to the full card)
   2  Indoor game rows as one table (tap a row = that round's card; full cards one tap away)
   3  Where your strokes go: tee, greens, up & down, putts; ring = lowest of the three rates
   4  Putting at a glance: 1 / 2 / 3+ putt bar + the latest putting film's face and tempo
   5  Course vs sim: 18-hole average on course vs in the simulator, the gap, handicap vs estimate
   Overview Book (iPhone Duo inner screen) uses the Practice Lab's fold rules and mode key. */
(function () {
  'use strict';
  function txt(el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function frac(s) { var m = /(\d+)\s*\/\s*(\d+)/.exec(s || ''); return m && +m[2] > 0 ? { n: +m[1], d: +m[2] } : null; }
  function pctNum(s) { var m = /^(\d+(?:\.\d+)?)%$/.exec((s || '').trim()); return m ? +m[1] : null; }
  function num(s) { var m = /^-?\d+(?:\.\d+)?$/.exec((s || '').trim()); return m ? +m[0] : null; }
  function fmt1(x) { return Math.round(x * 10) / 10 === Math.round(x) ? String(Math.round(x)) : (Math.round(x * 10) / 10).toFixed(1); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function day(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? MON[+m[2] - 1] + ' ' + (+m[3]) : ''; }

  /* the app's own saved state, read only; cached by size so a home render parses it once */
  var cache = { len: -1, s: null };
  function saved() {
    try {
      var raw = window.localStorage && localStorage.getItem('caddiehq_v1');
      if (!raw) return null;
      if (raw.length !== cache.len) { cache.s = JSON.parse(raw); cache.len = raw.length; }
      return cache.s;
    } catch (e) { return null; }
  }

  /* tiles of The numbers, found by their own labels */
  function chartTile(root, re) {
    var t = root.querySelectorAll('.charttile');
    for (var i = 0; i < t.length; i++) if (re.test(txt(t[i].querySelector('.lab')))) return t[i];
    return null;
  }
  function statTile(root, re) {
    var t = root.querySelectorAll('.stat');
    for (var i = 0; i < t.length; i++) if (re.test(txt(t[i].querySelector('.l')))) return t[i];
    return null;
  }
  function statValue(st) {
    var v = st && st.querySelector('.v'); if (!v) return '';
    var c = v.cloneNode(true); c.querySelectorAll('button').forEach(function (b) { b.remove(); });
    return txt(c);
  }
  function copyAction(from, to) {
    if (!from) return false;
    var ok = false;
    ['action', 'view', 'seg', 'kind', 'i', 'id'].forEach(function (k) { if (from.dataset[k] != null) { to.dataset[k] = from.dataset[k]; ok = true; } });
    return ok && !!to.dataset.action;
  }
  function reveal(el) {
    if (!el) return;
    var d = el.closest('details'); if (d && !d.open) d.open = true;
    el.querySelectorAll(':scope > details.fold').forEach(function (x) { x.open = true; });
    try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { el.scrollIntoView(); }
    el.classList.add('ov-flash'); setTimeout(function () { el.classList.remove('ov-flash'); }, 1400);
  }

  /* ---------- 1: the one thing, in the hero ---------- */
  function ideaOne(hero) {
    if (hero.querySelector('.ov-one')) return;
    var card = document.querySelector('#view .card.one'); if (!card) return;
    var h = card.querySelector('.oneh'); var head = txt(h); if (!head) return;
    var ev = h.nextElementSibling && h.nextElementSibling.tagName === 'P' ? txt(h.nextElementSibling) : '';
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ov-one';
    b.setAttribute('aria-label', 'The one thing: ' + head + '. Open the full card');
    b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>' +
      '<span class="ov-one-t"><small>The one thing</small><b>' + esc(head) + '</b>' + (ev ? '<em>' + esc(ev) + '</em>' : '') + '</span><i aria-hidden="true">→</i>';
    b.addEventListener('click', function () { reveal(document.querySelector('#view .card.one')); });
    var m = hero.querySelector('.hq-metrics');
    if (m) m.after(b); else hero.appendChild(b);
  }

  /* ---------- 3: where your strokes go ---------- */
  function ideaStrokes(nums) {
    var tee = chartTile(nums, /^off the tee/i), grn = chartTile(nums, /^into the green/i),
        put = chartTile(nums, /^putting/i), ud = statTile(nums, /^up\s*&\s*down/i), scr = statTile(nums, /^scramble/i);
    var steps = [];
    function chart(t, lab) {
      if (!t) return;
      var big = txt(t.querySelector('.big')), f = frac(txt(t.querySelector('.sub'))), p = pctNum(big);
      if (p == null) return;
      steps.push({ lab: lab, v: big, sub: f ? f.n + ' of ' + f.d : '', rate: p, src: t });
    }
    chart(tee, 'Off the tee'); chart(grn, 'Greens');
    if (ud) {
      var v = statValue(ud), f = frac(v), sv = scr ? statValue(scr) : '';
      if (f) steps.push({ lab: 'Up & down', v: f.n + '/' + f.d, sub: pctNum(sv) != null ? 'scramble ' + sv : '', rate: f.n / f.d * 100, src: ud });
    }
    if (put) {
      var pv = txt(put.querySelector('.big'));
      if (num(pv) != null) steps.push({ lab: 'Putts', v: pv, sub: txt(put.querySelector('.sub')).replace(/^putts\s+/i, ''), rate: null, src: put });
    }
    if (steps.length < 2) return null;
    var rated = steps.filter(function (s) { return s.rate != null; }), low = null;
    if (rated.length >= 2) {
      var min = Math.min.apply(null, rated.map(function (s) { return s.rate; }));
      var lows = rated.filter(function (s) { return s.rate === min; });
      if (lows.length === 1) low = lows[0];
    }
    var box = document.createElement('div'); box.className = 'ov-strokes';
    var row = document.createElement('div'); row.className = 'ov-steps'; row.style.setProperty('--n', steps.length);
    steps.forEach(function (s) {
      var b = document.createElement('button'); b.type = 'button';
      b.className = 'ov-step' + (s === low ? ' ov-low' : '');
      b.innerHTML = '<small>' + esc(s.lab) + '</small><b>' + esc(s.v) + '</b>' + (s.sub ? '<em>' + esc(s.sub) + '</em>' : '');
      if (!copyAction(s.src, b)) b.addEventListener('click', function () { reveal(s.src); });
      row.appendChild(b);
    });
    box.appendChild(row);
    var basis = nums.querySelector('p.sm b');
    var note = (basis && /cards? on record|live round/i.test(txt(basis)) ? txt(basis).replace(/\.$/, '') + ' · ' : '') +
      (low ? 'ring = lowest of tee, green and up & down rates' : '');
    if (note) { var p = document.createElement('p'); p.className = 'ov-note'; p.textContent = note; box.appendChild(p); }
    return box;
  }

  /* ---------- 4: putting at a glance ---------- */
  function latestFilm() {
    var s = saved(); if (!s || !Array.isArray(s.sessions)) return null;
    var best = null;
    s.sessions.forEach(function (x) {
      var ms = x && x.detail && Array.isArray(x.detail.metrics) ? x.detail.metrics : null; if (!ms || !x.date) return;
      if (!/putt/i.test(JSON.stringify(x.detail) + ' ' + (x.setup || '') + ' ' + (x.finding || ''))) return;
      var face = null, tempo = null;
      ms.forEach(function (m) {
        var k = String(m.k || ''), v = String(m.v || '');
        if (!face && /^face/i.test(k) && /\d\s*°/.test(v)) face = v;
        if (!tempo && /^tempo/i.test(k)) { var t = /(\d+(?:\.\d+)?)\s*:\s*1\b/.exec(v); if (t) tempo = t[1] + ':1'; }
      });
      if (face && tempo && (!best || x.date > best.date)) best = { date: x.date, face: face, tempo: tempo };
    });
    return best;
  }
  function ideaPutting(nums) {
    var put = chartTile(nums, /^putting/i); if (!put) return null;
    var parts = [];
    put.querySelectorAll('.tcr').forEach(function (r) {
      var n = txt(r.querySelector('.tcn')), f = frac(txt(r.querySelector('.tcf')));
      if (!f) return;
      if (/^1-putt/i.test(n)) parts[0] = { k: '1-putt', f: f };
      else if (/^2-putt/i.test(n)) parts[1] = { k: '2-putt', f: f };
      else if (/^3\+/i.test(n)) parts[2] = { k: '3+ putts', f: f };
    });
    if (!parts[0] || !parts[1] || !parts[2]) return null;
    var d = parts[0].f.d; if (parts[1].f.d !== d || parts[2].f.d !== d) return null;
    var t = document.createElement('div'); t.className = 'ov-tile ov-putt';
    copyAction(put, t); t.setAttribute('role', 'button'); t.tabIndex = 0;
    var bar = parts.map(function (p, i) {
      var w = p.f.n / d * 100; return w > 0 ? '<span class="ov-s' + (i + 1) + '" style="width:' + w.toFixed(2) + '%"' + ' title="' + p.k + ' ' + Math.round(w) + '%"></span>' : '';
    }).join('');
    var legend = parts.map(function (p, i) { return '<span><i class="ov-s' + (i + 1) + '"></i>' + p.k + ' <b>' + Math.round(p.f.n / d * 100) + '%</b></span>'; }).join('');
    var html = '<small class="ov-lbl">Putting · ' + d + ' holes on record</small><div class="ov-bar">' + bar + '</div><div class="ov-legend">' + legend + '</div>';
    var film = latestFilm();
    if (film) html += '<div class="ov-film"><span><small>Face at impact</small><b>within ' + esc(film.face.replace(/^within\s*/i, '')) + '</b></span><span><small>Tempo</small><b>' + esc(film.tempo) + '</b></span></div><p class="ov-note">Putting film · ' + esc(day(film.date)) + '</p>';
    t.innerHTML = html;
    return t;
  }

  /* ---------- 5: course vs sim ---------- */
  function ideaGap(nums) {
    var s = saved(), box = null;
    var hc = statTile(nums, /^handicap/i), hv = hc ? statValue(hc) : '', he = hc ? txt(hc.querySelector('.sv')) : '';
    var est = /(\d+(?:\.\d+)?)\s*est/i.exec(he);
    var c = [], m = [];
    if (s && Array.isArray(s.rounds)) s.rounds.forEach(function (r) {
      if (!r || !Array.isArray(r.holes) || r.holes.length !== 18 || !isFinite(r.score) || r.score <= 0) return;
      (r.sim ? m : c).push(+r.score);
    });
    var avg = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
    var t = document.createElement('div'); t.className = 'ov-tile ov-gap';
    var scores = chartTile(nums, /^round scores/i); copyAction(scores, t); t.setAttribute('role', 'button'); t.tabIndex = 0;
    var html = '<small class="ov-lbl">Course vs sim · 18-hole average</small>';
    if (c.length && m.length) {
      // the gap is taken between the two averages as shown, so the three numbers always add up
      var a = +fmt1(avg(c)), b = +fmt1(avg(m)), g = Math.round((a - b) * 10) / 10;
      html += '<div class="ov-gaprow"><span><b>' + fmt1(a) + '</b><em>on course · ' + c.length + ' round' + (c.length === 1 ? '' : 's') + '</em></span>' +
        '<span class="ov-mid"><b>' + fmt1(Math.abs(g)) + '</b><em>' + (g === 0 ? 'no gap' : (Math.abs(g) === 1 ? (g > 0 ? 'shot more on course' : 'shot fewer on course') : (g > 0 ? 'shots more on course' : 'shots fewer on course'))) + '</em></span>' +
        '<span><b>' + fmt1(b) + '</b><em>simulator · ' + m.length + ' round' + (m.length === 1 ? '' : 's') + '</em></span></div>';
      box = t;
    }
    if (num(hv) != null) {
      html += '<p class="ov-note">Handicap <b>' + esc(hv) + '</b> on course' + (est ? ' · <b>' + esc(est[1]) + '</b> estimated off your cards' : '') + '</p>';
      box = t;
    }
    if (!box) return null;
    t.innerHTML = html;
    return t;
  }

  /* ---------- 2: indoor game as one table ---------- */
  function ideaIndoor(nums) {
    var btn = nums.querySelector('.indoornums'); if (!btn || nums.querySelector('.ov-indoor')) return;
    var rows = [];
    btn.querySelectorAll('.indoor-row').forEach(function (r) {
      var cells = r.querySelectorAll('.indoor-grid > span > b');
      rows.push({ name: txt(r.querySelector('.indoor-course b')), score: txt(r.querySelector('.indoor-course em')),
        c: [0, 1, 2, 3].map(function (i) { return txt(cells[i]); }) });
    });
    if (rows.length < 2) return;
    var s = saved();
    function roundIndex(row) {
      if (!s || !Array.isArray(s.rounds)) return -1;
      var hit = [];
      s.rounds.forEach(function (r, i) { if (r && r.sim && Array.isArray(r.holes) && r.holes.length === 18 && String(r.course || '').trim() === row.name && String(r.score) === row.score) hit.push(i); });
      return hit.length === 1 ? hit[0] : -1;
    }
    var putts = rows.map(function (r) { return r.c[3]; });
    var puttsSame = putts.every(function (p) { return p === putts[0]; });
    // columns: [label, value getter, higher is better?]
    var cols = [['Score', function (r) { return r.score; }, false], ['Off tee', function (r) { return r.c[0]; }, true],
      ['Greens', function (r) { return r.c[1]; }, true], ['Up & down', function (r) { return r.c[2]; }, true]];
    if (!puttsSame) cols.push(['Putts', function (r) { return r.c[3]; }, false]);
    var mark = cols.map(function (col) {
      var vals = rows.map(function (r) { var v = col[1](r); var n = pctNum(v); return n != null ? n : num(v); });
      var ok = vals.filter(function (v) { return v != null; });
      if (ok.length < 2) return vals.map(function () { return ''; });
      var hi = Math.max.apply(null, ok), lo = Math.min.apply(null, ok);
      if (hi === lo) return vals.map(function () { return ''; });
      var best = col[2] ? hi : lo, worst = col[2] ? lo : hi;
      return vals.map(function (v) { return v === best ? 'ov-best' : v === worst ? 'ov-worst' : ''; });
    });
    var wrap = document.createElement('div'); wrap.className = 'ov-indoor';
    var head = document.createElement('button'); head.type = 'button'; head.className = 'ov-indoor-head';
    copyAction(btn, head); head.innerHTML = btn.querySelector('.indoor-head') ? btn.querySelector('.indoor-head').innerHTML : 'Indoor game';
    wrap.appendChild(head);
    var tbl = document.createElement('table'); tbl.className = 'ov-table';
    tbl.innerHTML = '<thead><tr><th scope="col">Course</th>' + cols.map(function (c) { return '<th scope="col">' + esc(c[0]) + '</th>'; }).join('') + '</tr></thead>';
    var tb = document.createElement('tbody');
    rows.forEach(function (r, ri) {
      var tr = document.createElement('tr'); var idx = roundIndex(r);
      if (idx >= 0) { tr.dataset.action = 'open-round'; tr.dataset.i = String(idx); }
      else copyAction(btn, tr);
      tr.tabIndex = 0; tr.setAttribute('role', 'button'); tr.setAttribute('aria-label', 'Open ' + r.name + ' round, score ' + r.score);
      tr.innerHTML = '<th scope="row" title="' + esc(r.name) + '">' + esc(r.name.split(' · ')[0]) + '</th>' +
        cols.map(function (c, ci) { return '<td class="' + mark[ci][ri] + '">' + esc(c[1](r) || '—') + '</td>'; }).join('');
      tb.appendChild(tr);
    });
    tbl.appendChild(tb); wrap.appendChild(tbl);
    var foot = txt(btn.querySelector('.indoor-foot'));
    var note = document.createElement('p'); note.className = 'ov-note';
    note.textContent = (puttsSame && putts[0] && putts[0] !== '—' ? 'Putts are ' + putts[0] + ' a hole on all ' + rows.length + ' · ' : '') +
      'green = best, red = lowest in each column · tap a row for its card' + (foot ? ' · ' + foot : '');
    wrap.appendChild(note);
    var more = document.createElement('button'); more.type = 'button'; more.className = 'ov-more';
    more.textContent = 'Show the full cards'; more.setAttribute('aria-expanded', 'false');
    more.addEventListener('click', function () {
      var open = btn.classList.toggle('ov-shown');
      more.textContent = open ? 'Hide the full cards' : 'Show the full cards'; more.setAttribute('aria-expanded', String(open));
    });
    wrap.appendChild(more);
    btn.classList.add('ov-tucked');
    btn.before(wrap);
  }

  /* keyboard: Enter / Space on the table rows and tiles acts like a tap */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target; if (!t || !t.matches || !t.matches('.ov-table tr[role=button], .ov-tile[role=button]')) return;
    e.preventDefault(); t.click();
  });

  function glance() {
    var hero = document.querySelector('#view .hq-dashboard > .hq-hero'); if (!hero) return;
    var nums = document.querySelector('#view section.nums');
    try { ideaOne(hero); } catch (e) {}
    if (!nums) return;
    try { ideaIndoor(nums); } catch (e) {}
    if (hero.nextElementSibling && hero.nextElementSibling.classList.contains('ov-glance')) return;
    var g = document.createElement('section'); g.className = 'ov-glance'; g.setAttribute('aria-label', 'Your game at a glance');
    try { var st = ideaStrokes(nums); if (st) g.appendChild(st); } catch (e) {}
    var two = document.createElement('div'); two.className = 'ov-two';
    try { var p = ideaPutting(nums); if (p) two.appendChild(p); } catch (e) {}
    try { var gp = ideaGap(nums); if (gp) two.appendChild(gp); } catch (e) {}
    if (two.children.length) g.appendChild(two);
    if (g.children.length) hero.after(g);
  }

  /* ---------- Overview Book: the Practice Lab's fold rules (practice-lab.js), on Overview ---------- */
  var MODE_KEY = 'caddiehq:duo-mode', FOLD_GAP = 24, root = document.documentElement;
  var mode = 'auto', pose = '', onHome = false, moved = [], MQ = null;
  function readMode() {
    try {
      var m = localStorage.getItem(MODE_KEY);
      var q = (location.search.match(/[?&]duo=(book|seated|off|auto)\b/) || [])[1];
      if (q) { m = q; localStorage.setItem(MODE_KEY, q); }
      if (/^(auto|book|seated|off)$/.test(m || '')) mode = m;
    } catch (e) {}
  }
  function segments() {
    var v = window.viewport, s = v && v.segments;
    if (s && s.length === 2) { var p = Array.prototype.slice.call(s).sort(function (a, b) { return a.top - b.top || a.left - b.left; }); return { n: 2, a: p[0], b: p[1] }; }
    return { n: s ? s.length : null };
  }
  function posture() {
    var dp = navigator.devicePosture; if (dp && dp.type) return dp.type;
    if (MQ && MQ.matches) return 'folded';
    return '';
  }
  function restore() {
    while (moved.length) {
      var m = moved.pop();
      if (m.ph.parentNode) { m.ph.parentNode.insertBefore(m.node, m.ph); m.ph.parentNode.removeChild(m.ph); }
    }
  }
  function leftPane() {
    var p = document.getElementById('ovLeft');
    if (!p) { p = document.createElement('aside'); p.id = 'ovLeft'; p.setAttribute('aria-label', 'Left page'); document.body.appendChild(p); }
    return p;
  }
  function fill() {
    var v = document.getElementById('view'), hero = v && v.querySelector('.hq-dashboard > .hq-hero');
    var nodes = [document.querySelector('header.hero')];
    if (hero) {
      nodes.push(hero);
      var gl = hero.nextElementSibling; if (gl && gl.classList.contains('ov-glance')) nodes.push(gl);
      var nums = v.querySelector('section.nums'); if (nums) nodes.push(nums);
    }
    nodes.push(document.getElementById('nav'));
    var pane = leftPane();
    nodes.filter(Boolean).forEach(function (n) {
      if (n.parentNode === pane) return;
      var ph = document.createComment('ov-home');
      n.parentNode.insertBefore(ph, n); moved.push({ node: n, ph: ph }); pane.appendChild(n);
    });
  }
  function button() {
    var b = document.getElementById('ovBookBtn');
    if (!b) {
      var slot = document.querySelector('header.hero .hq-shell-actions'); if (!slot) return;
      b = document.createElement('button'); b.type = 'button'; b.id = 'ovBookBtn';
      b.addEventListener('click', function () { setMode(pose === 'book' ? 'off' : 'book'); });
      slot.appendChild(b);
    }
    b.textContent = pose === 'book' ? '✕ Single page' : '📖 Book';
    b.setAttribute('aria-pressed', String(pose === 'book'));
    b.title = 'Fold layout (iPhone Duo): ' + mode;
  }
  function decide() {
    var W = window.innerWidth, H = window.innerHeight, big = Math.min(W, H) >= 600, wide = W > H;
    var seg = segments(), post = posture(), name = '', fl = 0, fr = 0;
    if (onHome && mode !== 'off' && seg.n === 2 && post !== 'continuous') {
      var a = seg.a, b = seg.b;
      if (b.left >= a.right - 1 && Math.abs(a.top - b.top) < 2 && mode !== 'seated') { name = 'book'; var mx = (a.right + b.left) / 2; fl = Math.min(a.right, mx - FOLD_GAP / 2); fr = Math.max(b.left, mx + FOLD_GAP / 2); }
    }
    // Safari usually reports no segments: split at the middle only when Jack chose Book (or the
    // posture says folded) and only on the big inner screen. Never forced on the folded screen.
    var want = mode === 'book' ? 'book' : (mode === 'auto' && post === 'folded' && wide ? 'book' : '');
    if (onHome && !name && big && wide && want === 'book') { name = 'book'; fl = W / 2 - FOLD_GAP / 2; fr = W / 2 + FOLD_GAP / 2; }
    root.classList.toggle('ov-can-book', onHome && big && wide);
    restore();
    pose = name;
    root.classList.toggle('ov-book', !!name);
    var v = document.getElementById('view');
    if (v) v.classList.toggle('ov-main', !!name);
    if (name) {
      root.style.setProperty('--ov-fold-left', Math.round(fl) + 'px'); root.style.setProperty('--ov-fold-right', Math.round(fr) + 'px');
      fill();
    } else { root.style.removeProperty('--ov-fold-left'); root.style.removeProperty('--ov-fold-right'); }
    button();
  }
  function setMode(m) { mode = m; try { localStorage.setItem(MODE_KEY, m); } catch (e) {} decide(); }

  var t = 0; function soon() { clearTimeout(t); t = setTimeout(decide, 60); }
  readMode();
  try { MQ = window.matchMedia ? window.matchMedia('(device-posture: folded)') : null; } catch (e) { MQ = null; }
  addEventListener('resize', soon); addEventListener('orientationchange', soon);
  if (window.visualViewport) visualViewport.addEventListener('resize', soon);
  try { if (MQ && MQ.addEventListener) MQ.addEventListener('change', soon); } catch (e) {}
  try { if (navigator.devicePosture && navigator.devicePosture.addEventListener) navigator.devicePosture.addEventListener('change', soon); } catch (e) {}
  try { if (window.viewport && window.viewport.addEventListener) window.viewport.addEventListener('segmentschange', soon); } catch (e) {}

  window.CaddieOverview = {
    // called by render() before the view is replaced: every moved node goes home first
    before: function () { restore(); },
    // called by render() after the view is drawn
    after: function (view) {
      readMode();
      onHome = view === 'home';
      if (onHome) try { glance(); } catch (e) {}
      decide();
    },
    get pose() { return pose; }, get mode() { return mode; }
  };
})();
