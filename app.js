(function () {
  'use strict';
  // Two ways to read it: from a folder (one page, everything in data.js), or on the web, where tools/publish.py has
  // already written every page out and data-root says the way back to the front page.
  var W = window.WIKI, ROOT = document.documentElement.getAttribute('data-root'), WEB = ROOT !== null;
  function $(s, e) { return (e || document).querySelector(s); }
  function $$(s, e) { return Array.prototype.slice.call((e || document).querySelectorAll(s)); }
  var main = $('#main'), menu = $('#menu'), q = $('#q'), hits = $('#hits');
  if (!W && !WEB) { main.innerHTML = '<h1>Nothing to show</h1><p>The file data.js is missing from this folder. Keep all the wiki’s files together.</p>'; return; }
  var T = 0, S = 1, I = 2, G = 3, H = 4, K = 5;   // a page: title, summary, picture, group, body, keywords
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function to(r) { return !WEB ? '#/' + r : r === 'home' ? ROOT : ROOT + r.replace(/[:_]/g, '-') + '/'; }   // (publish.py's address() says the same)
  function img(src, c) { return src ? '<img class="' + (c || 'ic') + '" src="' + (ROOT || '') + 'img/' + src + '" alt="" loading="lazy">' : '<span class="' + (c || 'ic') + ' none"></span>'; }

  // ---------- the menu ----------
  if (!WEB) menu.innerHTML = W.menu.map(function (m) {
    return '<details><summary>' + esc(m[0]) + '</summary><ul>' + m[1].map(function (x) { return '<li><a href="#/' + x[0] + '">' + esc(x[1]) + '</a></li>'; }).join('') + '</ul></details>';
  }).join('') + '<p class="built">Written from the game as it was on ' + esc(W.built) + '.</p>';

  function drawer(open) { document.body.classList.toggle('open', open); $('#shade').hidden = !open; $('#burger').setAttribute('aria-expanded', open); }
  $('#burger').onclick = function () { drawer(!document.body.classList.contains('open')); };
  $('#shade').onclick = function () { drawer(false); };

  // ---------- light or dark ----------
  var themeButton = $('#theme');
  function theme(t) {
    document.documentElement.dataset.theme = t;
    themeButton.textContent = t === 'wood' ? 'Light' : 'Dark';
    try { localStorage.setItem('ours-wiki-theme', t); } catch (e) { /* (a private window: it just isn't kept) */ }
  }
  theme(document.documentElement.dataset.theme);
  themeButton.onclick = function () { theme(document.documentElement.dataset.theme === 'wood' ? 'paper' : 'wood'); };

  // ---------- search ----------
  function plain(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ''); }
  var SMALL = {};
  'a an and are at be by can do does find for from get go how i in is it me my of on or our the there to use we what when where which who why with you your'.split(' ').forEach(function (w) { SMALL[w] = 1; });
  var RANK = { 'Getting started': 9, 'Your island': 9, 'Activities': 9, 'The village': 9, 'Money and shopping': 9, 'The two of you': 9, 'Progress': 9, 'The story': 8, 'Maps': 8, 'Catalogue': 7, 'Villagers': 5, 'Quest lines': 4, 'Through the year': 4, 'Shops and money': 4, 'Levels': 3, 'Events': 0 };
  var index = null, coming = {};
  function makeIndex() {
    index = Object.keys(W.pages).filter(function (r) { return r !== 'home'; }).map(function (r) {
      var p = W.pages[r], g = W.groups[p[G]];
      return { r: r, p: p, t: plain(p[T]), s: plain(p[S]), k: plain(p[K] + ' ' + g), a: plain(p[K]), g: g in RANK ? RANK[g] : 1, b: null };
    });
  }
  // (on the web the list to search is only fetched once somebody searches)
  function fetched(file, then) {
    var c = coming[file];
    if (c) { if (c.done) then(); else c.push(then); return; }
    c = coming[file] = [then];
    var tag = document.createElement('script');
    tag.src = ROOT + file;
    tag.onload = function () { c.done = true; c.forEach(function (f) { f(); }); };
    tag.onerror = function () { coming[file] = null; };
    document.head.appendChild(tag);
  }
  function ready(then) {
    if (index) then();
    else if (!WEB) { makeIndex(); then(); }
    else fetched('search.js', function () { W = window.WIKI; if (!index) makeIndex(); then(); });
  }
  function body(x) { if (x.b === null) x.b = plain((WEB ? window.WIKI_TEXT[x.r] || '' : x.p[H]).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')); return x.b; }
  function search(text, deep) {
    var words = plain(text).replace(/[?!.,"“”]/g, ' ').split(/\s+/).filter(Boolean), found = [];
    var said = words.filter(function (w) { return !SMALL[w]; });   // (a question: what it's about)
    if (said.length) words = said;
    var all = words.join(' ');
    if (!words.length) return found;
    index.forEach(function (x) {
      var score = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i], at = x.t.indexOf(w), n = 0;
        if ((' ' + x.t.replace(/[^a-z0-9]+/g, ' ') + ' ').indexOf(' ' + w + ' ') >= 0) n = 42;
        else if (at >= 0) n = at === 0 || x.t[at - 1] === ' ' ? 30 : 12;
        
        else if (x.k.indexOf(w) >= 0) n = 8;
        if ((' ' + x.a + ' ').indexOf(' ' + w + ' ') >= 0) n = 70;
        else if (x.s.indexOf(w) >= 0) n = 6;
        else if (deep && body(x).indexOf(w) >= 0) n = 1;
        if (!n) return;
        score += n;
      }
      if (x.t === all) score += 100; else if (x.t.indexOf(all) === 0) score += 25;
      found.push([score + x.g - x.t.length / 100, x]);
    });
    return found.sort(function (a, b) { return b[0] - a[0]; }).map(function (f) { return f[1]; });
  }
  function hit(x) { return img(x.p[I], 'hi') + '<span><b>' + esc(x.p[T]) + '</b><small>' + esc(W.groups[x.p[G]]) + (x.p[S] ? ': ' + esc(x.p[S]) : '') + '</small></span>'; }
  var picked = -1;
  function suggest() {
    var text = q.value.trim();
    if (text.length < 2) { hits.hidden = true; return; }
    if (!index) { ready(function () { if (document.activeElement === q) suggest(); }); return; }
    hits.innerHTML = search(text, false).slice(0, 8).map(function (x) { return '<a role="option" href="' + to(x.r) + '">' + hit(x) + '</a>'; }).join('')
      + '<a class="all" href="' + (WEB ? ROOT + 'search/?q=' : '#/search/') + encodeURIComponent(text) + '">Search every page for “' + esc(text) + '”</a>';
    hits.hidden = false; picked = -1;
  }
  q.addEventListener('input', suggest);
  q.addEventListener('focus', function () { ready(suggest); });
  q.addEventListener('keydown', function (e) {
    var l = $$('a', hits);
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && l.length) {
      e.preventDefault();
      picked = (picked + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length;
      l.forEach(function (a, n) { a.classList.toggle('on', n === picked); });
    } else if (e.key === 'Enter') {
      var a = l[picked < 0 ? 0 : picked];
      if (a) { location.href = a.href; hits.hidden = true; q.blur(); }
    } else if (e.key === 'Escape') { hits.hidden = true; q.blur(); }
  });
  hits.addEventListener('click', function () { hits.hidden = true; });
  document.addEventListener('click', function (e) { if (!e.target.closest('.find')) hits.hidden = true; });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); q.select(); }
  });
  function results(text) {
    if (!index) makeIndex();
    var f = search(text, true);
    return '<h1>“' + esc(text) + '”</h1><p>' + (f.length ? f.length + (f.length === 1 ? ' page' : ' pages') + ' found.' : 'Nothing matches that. Try one word, or part of one.') + '</p><div class="results">'
      + f.slice(0, 120).map(function (x) { return '<a href="' + to(x.r) + '">' + hit(x) + '</a>'; }).join('') + '</div>' + (f.length > 120 ? '<p>Only the closest 120 are shown.</p>' : '');
  }

  // ---------- filtering a list ----------
  var kept = {};
  function filters(box, route) {
    var list = document.getElementById(box.dataset.for), by = JSON.parse(box.dataset.by), keys = Object.keys(by);
    var rows = $$('[data-' + keys[0] + ']', list), key = route + '#' + box.dataset.for, state = kept[key] = kept[key] || { text: '' };
    var html = '<label>Name<input type="search" placeholder="Part of a name"></label>';
    keys.forEach(function (k) {
      var vals = [];
      rows.forEach(function (r) { (r.dataset[k] || '').split('|').forEach(function (v) { if (v && vals.indexOf(v) < 0) vals.push(v); }); });
      if (k === 'how' || k === 'who') vals.sort();
      if (vals.length > 1) html += '<label>' + esc(by[k]) + '<select data-k="' + k + '"><option value="">All</option>' + vals.map(function (v) { return '<option>' + esc(v) + '</option>'; }).join('') + '</select></label>';
    });
    box.innerHTML = html + '<output></output>';
    var text = $('input', box), out = $('output', box), menus = $$('select', box);
    var names = rows.map(function (r) { return plain((r.tagName === 'TR' ? r.cells[0] : r).textContent); });
    text.value = state.text;
    menus.forEach(function (s) { s.value = state[s.dataset.k] || ''; });
    function go() {
      var w = plain(text.value.trim()), n = 0;
      state.text = text.value;
      menus.forEach(function (s) { state[s.dataset.k] = s.value; });
      var on = menus.filter(function (s) { return s.value; });
      rows.forEach(function (r, i) {
        var ok = (!w || names[i].indexOf(w) >= 0) && on.every(function (s) { return (r.dataset[s.dataset.k] || '').split('|').indexOf(s.value) >= 0; });
        r.hidden = !ok;
        if (ok) n++;
      });
      out.textContent = n === rows.length ? n + ' in all' : n ? n + ' of ' + rows.length : 'Nothing matches. Try “All” in one of the menus.';
    }
    text.oninput = go;
    menus.forEach(function (s) { s.onchange = go; });
    go();
  }

  // ---------- sorting a long table by a tap on a heading ----------
  function worth(t) {
    var f = parseFloat(t.replace(/,/g, ''));
    if (isNaN(f) || !/^\d/.test(t)) return plain(t);
    if (/^\d+ h /.test(t)) return f * 60 + parseFloat(t.split('h ')[1]);
    return /^[\d.]+ hour/.test(t) ? f * 60 : /^[\d.]+ day/.test(t) ? f * 1440 : f;
  }
  function sortable(table) {
    var rows = table.tBodies[0];
    if (!rows || rows.rows.length < 12) return;
    $$('thead th', table).forEach(function (th, n) {
      if (!th.textContent) return;
      th.innerHTML = '<button>' + th.innerHTML + '</button>';
      th.firstChild.onclick = function () {
        var up = th.getAttribute('aria-sort') !== 'ascending';
        $$('thead th', table).forEach(function (x) { x.removeAttribute('aria-sort'); });
        th.setAttribute('aria-sort', up ? 'ascending' : 'descending');
        Array.prototype.slice.call(rows.rows).map(function (r) { return [worth(r.cells[n].textContent.trim()), r]; }).sort(function (a, b) {
          var x = a[0], y = b[0], c = typeof x === typeof y ? (x < y ? -1 : x > y ? 1 : 0) : typeof x === 'number' ? -1 : 1;
          return up ? c : -c;
        }).forEach(function (r) { rows.appendChild(r[1]); });
      };
    });
  }

  // ---------- what's on today ----------
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function clock(h) { return h === 0 || h === 24 ? 'midnight' : h === 12 ? 'noon' : h < 12 ? h + ' am' : (h - 12) + ' pm'; }
  function thing(route, im, name, c) { return '<a class="it" href="' + to(route) + '">' + img(im, c) + esc(name) + '</a>'; }
  function doing(place, what) { return !what ? place : !place || what.indexOf(place) >= 0 || what.indexOf('at home') >= 0 ? what : place + ', ' + what; }
  function today(box) {
    var d = new Date(), m = d.getMonth() + 1, day = d.getDate(), h = d.getHours(), wd = d.getDay(), t = WEB ? window.WIKI_TODAY : W.today, md = m * 100 + day;
    var season = m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
    function within(a, b) { return a <= b ? md >= a && md <= b : md >= a || md <= b; }
    function bites(w) { return w === 'any' || w === 'day' && h >= 7 && h < 19 || w === 'night' && (h >= 19 || h < 7) || w === 'dawn' && h >= 5 && h < 9 || w === 'dusk' && h >= 17 && h < 21; }
    var now = t.festivals.filter(function (f) { return within(f[2] * 100 + f[3], f[4] * 100 + f[5]); });
    var midnight = new Date(d.getFullYear(), m - 1, day);
    var next = t.festivals.map(function (f) {
      var s = new Date(d.getFullYear(), f[2] - 1, f[3]);
      if (s <= midnight) s = new Date(d.getFullYear() + 1, f[2] - 1, f[3]);
      return [Math.round((s - midnight) / 864e5), f];
    }).sort(function (a, b) { return a[0] - b[0]; })[0];
    var fish = t.fish.filter(function (f) { return bites(f[3]) && (!f[4].length || f[4].indexOf(season) >= 0); });
    var special = fish.filter(function (f) { return f[3] !== 'any' || f[4].length; });
    var crops = t.crops.filter(function (c) { return c[3].indexOf(season) >= 0; });
    var who = Object.keys(t.days).map(function (v) {
      var s = t.days[v][(wd + 6) % 7].filter(function (s) { return h >= s[0] && h < s[1]; })[0];
      return '<li>' + thing('villager/' + v, 'villagers/' + v + '_face0.png', t.people[v], 'ic face') + ' <small>' + (s ? esc(doing(s[2] || '', s[3] || '')) : 'at home, asleep') + '</small></li>';
    });
    var on = now.map(function (f) { return '<li>' + thing('festival/' + f[0], f[7], f[1]) + ' is on until ' + f[5] + ' ' + MONTHS[f[4] - 1] + '. ' + esc(f[6]) + '</li>'; });
    on.push('<li>Next festival: <a href="' + to('festival/' + next[1][0]) + '">' + esc(next[1][1]) + '</a>, ' + (next[0] === 1 ? 'tomorrow' : 'in ' + next[0] + ' days') + '.</li>');
    if (wd === 6) on.push('<li><a href="' + to('page/market') + '">The market</a> is in the village square today' + (h < 8 ? ', from 8 am.' : h < 18 ? ' until 6 pm.' : '. It packed up at 6 pm.') + '</li>');
    else on.push('<li>The next <a href="' + to('page/market') + '">market</a> is ' + (wd === 5 ? 'tomorrow' : 'on Saturday') + ', 8 am to 6 pm.</li>');
    if (wd === 0) on.push('<li>The band plays at the bandstand today, 5 pm to 8 pm.</li>');
    box.innerHTML = '<section class="now"><h2>Today on the island</h2><p class="date">' + DAYS[wd] + ' ' + day + ' ' + MONTHS[m - 1] + ', <a href="' + to('season/' + season) + '">' + season + '</a></p><div class="cols"><div><h3>What’s on</h3><ul>' + on.join('') + '</ul>'
      + '<h3>Growing fastest</h3><p>' + crops.map(function (c) { return thing('item/' + c[0], c[2], c[1]); }).join(' ') + '</p>'
      + '<h3>Biting now</h3><p>' + fish.length + ' kinds of fish, if the weather suits them.' + (special.length ? ' These only come at this time of day or year:' : '') + '</p><p>' + special.slice(0, 14).map(function (f) { return thing('item/' + f[0], f[2], f[1]); }).join(' ') + '</p></div>'
      + '<div><h3>Who’s where at ' + clock(h) + '</h3><ul class="who">' + who.join('') + '</ul></div></div><p class="note">By the clock on this device. An event, a festival or a quest line can call anyone away.</p></section>';
  }

  // ---------- what's on the page ----------
  function contents() {
    var hs = $$('h2', main);
    if (hs.length < 4 || main.className === 'on-home') return;
    var t = document.createElement('div');
    t.className = 'toc';
    t.innerHTML = '<b>On this page</b> ' + hs.map(function (h, n) { return '<button data-n="' + n + '">' + esc(h.textContent) + '</button>'; }).join('');
    t.onclick = function (e) {
      var b = e.target.closest('button');
      if (b) hs[b.dataset.n].scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    $('h1', main).after(t);
  }

  // ---------- moving about a map ----------
  function drag(m) {
    var from = null, moved = false;
    m.scrollLeft = (m.scrollWidth - m.clientWidth) / 2;
    m.scrollTop = (m.scrollHeight - m.clientHeight) / 2;
    m.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button === 0) { from = [e.clientX + m.scrollLeft, e.clientY + m.scrollTop, e.clientX, e.clientY]; moved = false; }
    });
    m.addEventListener('pointermove', function (e) {
      if (!from || !(e.buttons & 1)) { from = null; return; }
      if (Math.abs(e.clientX - from[2]) + Math.abs(e.clientY - from[3]) > 5) moved = true;
      if (moved) { m.scrollLeft = from[0] - e.clientX; m.scrollTop = from[1] - e.clientY; }
    });
    m.addEventListener('dragstart', function (e) { e.preventDefault(); });
    m.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  }

  // ---------- turning to a page ----------
  var places = {}, last = null, back = false;
  window.addEventListener('popstate', function () { back = true; });
  document.addEventListener('click', function (e) { if (e.target.closest('a')) back = false; }, true);
  window.addEventListener('scroll', function () { if (last !== null) places[last] = window.scrollY; }, { passive: true });
  function route() { try { return decodeURIComponent(location.hash.replace(/^#\/?/, '')) || 'home'; } catch (e) { return 'home'; } }
  function dress(r) {
    $$('.filters', main).forEach(function (f) { filters(f, r); });
    $$('table', main).forEach(sortable);
    if ($('#today')) today($('#today'));
  }
  // (on the web the page is already there: only what moves is added)
  function settle() {
    var r = document.documentElement.getAttribute('data-route'), on = $('a.on', menu);
    if (r === 'search') {
      var text = new URLSearchParams(location.search).get('q') || '';
      q.value = text;
      if (text) ready(function () { fetched('text.js', function () { main.innerHTML = results(text); document.title = '“' + text + '” | The OURS Wiki'; }); });
      else main.innerHTML = '<h1>Search</h1><p>Type what you’re looking for in the box at the top.</p>';
    }
    dress(r);
    if (on) menu.scrollTop = on.offsetTop - menu.clientHeight / 2;
    contents();
    $$('.map', main).forEach(drag);
  }
  function show() {
    var r = route(), p = W.pages[r], title, html, returning = back && places[r];
    last = null;
    if (r.indexOf('search/') === 0) { title = 'Search'; html = results(r.slice(7)); }
    else if (!p) { title = 'No such page'; html = '<h1>There’s no page called that</h1><p>Try the search at the top, or go back to <a href="#/home">the front page</a>.</p>'; }
    else { title = p[T]; html = r === 'home' ? p[H] : '<p class="crumb">' + esc(W.groups[p[G]]) + '</p><h1>' + esc(p[T]) + '</h1>' + p[H]; }
    main.className = 'on-' + r.split('/')[0];
    main.innerHTML = html;
    document.title = (r === 'home' ? '' : title + ', in ') + 'The OURS Wiki';
    dress(r);
    $$('a', menu).forEach(function (a) {
      var on = a.getAttribute('href') === '#/' + r;
      a.classList.toggle('on', on);
      if (on) { a.setAttribute('aria-current', 'page'); a.closest('details').open = true; a.scrollIntoView({ block: 'nearest' }); } else a.removeAttribute('aria-current');
    });
    if (r === 'home' && !$('details[open]', menu)) $('details', menu).open = true;
    contents();
    $$('.map', main).forEach(drag);
    drawer(false);
    q.value = r.indexOf('search/') === 0 ? r.slice(7) : '';
    window.scrollTo(0, returning || 0);
    main.focus({ preventScroll: true });
    last = r;
  }
  if (WEB) { settle(); return; }
  window.addEventListener('hashchange', show);
  show();
})();
