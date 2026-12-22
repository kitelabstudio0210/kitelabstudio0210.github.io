/* Drives the city page: signs, score, shop, menus, sound, and the frames games open in.
   A game's page sends { klgGame: 'ready' | 'start' | 'over', score, best } and { klgExit: true }; this page sends { klgGame: 'play' }.
   Everything won is kept in this browser's localStorage and nowhere else. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const json = (k, d) => { try { return JSON.parse(load(k, '')) || d; } catch (e) { return d; } };

  /* ---------- games, stars and money ---------- */
  const GAMES = {
    'last-fare': { name: 'Last Fare', key: 'last-fare_best', at: [500, 2500, 8000], say: n => '₹' + n.toLocaleString('en-IN'), src: '/games/last-fare/play.html?attract=1' },
    'arrow-bay': { name: 'Arrow Bay', key: 'kl-piers', at: [2, 4, 6], say: n => n + ' of 6 piers', src: '/games/arrow-bay/play.html' },
    'hue-drift': { name: 'Hue Drift', key: 'hd_best', at: [10, 25, 50], say: n => n + (n === 1 ? ' catch' : ' catches'), src: '/games/hue-drift/play.html?stage=1' },
    'kites': { name: 'Bhokatta!', key: 'kl-kites', at: [15, 35, 60], say: n => n + ' points', src: '/games/kites/play.html' }
  };
  const POWER = [[2, 'Howrah Bridge lights up'], [4, 'the Victoria Memorial lights up'], [8, 'festival lights go up in every street'], [12, 'fireworks over the city']];
  const best = id => Math.max(0, +load(GAMES[id].key, 0) || 0), starsOf = id => GAMES[id].at.filter(n => best(id) >= n).length, total = () => Object.keys(GAMES).reduce((n, id) => n + starsOf(id), 0);
  const row = n => [0, 1, 2].map(i => '<i class="st' + (i < n ? '' : ' no') + '" aria-hidden="true"></i>').join('');
  const now = new Date(), today = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
  let cash = Math.max(0, +load('kl-cash', 0) || 0), day = json('kl-coins', {}), own = json('kl-garage', { own: {}, on: {} }), mode = 'title', city = null, open = null, moved = 0;
  if (day.d !== today) day = { d: today, got: [] };
  if (!own.own) own = { own: {}, on: {} };

  function money(n) { cash += n; save('kl-cash', cash); const c = $('cash'); c.textContent = '₹' + cash.toLocaleString('en-IN'); if (n > 0) { c.classList.remove('up'); void c.offsetWidth; c.classList.add('up'); } shop(); }
  function shop() {
    document.querySelectorAll('[data-cash]').forEach(e => { e.textContent = '₹' + cash.toLocaleString('en-IN'); });
    document.querySelectorAll('[data-buy]').forEach(b => { const k = b.dataset.buy, p = +b.dataset.price, has = own.own[k]; b.querySelector('span').textContent = has ? (own.on[k] ? 'On. Tap to take off' : 'Yours. Tap to put on') : '₹' + p.toLocaleString('en-IN') + (cash < p ? !cash ? '' : ', ₹' + (p - cash).toLocaleString('en-IN') + ' to go' : '. Tap to buy'); b.classList.toggle('poor', !has && cash < p); b.setAttribute('aria-pressed', !!(has && own.on[k])); });
    if (city) city.wear(own.on);
  }
  document.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.buy, p = +b.dataset.price; if (own.own[k]) own.on[k] = !own.on[k]; else if (cash >= p) { own.own[k] = own.on[k] = true; money(-p); blip(660, 990); } else { blip(200, 160); return; } save('kl-garage', JSON.stringify(own)); shop(); }));
  function board() {   // scores and stars wherever they show
    const n = total(); $('starcount').textContent = n; if (city) city.stars(n);
    document.querySelectorAll('[data-game]').forEach(a => { const id = a.dataset.game, b = best(id); a.querySelector('[data-got]').innerHTML = row(starsOf(id)) + '<span class="sr">' + starsOf(id) + ' of 3 stars. </span>' + (b ? '<em>' + GAMES[id].say(b) + '</em>' : ''); });
    signs.forEach(s => { const g = GAMES[s.p.id]; if (g) s.row.innerHTML = row(starsOf(s.p.id)); });
    const p = POWER.find(p => p[0] > n); $('nextup').textContent = p ? (p[0] - n) + ' more star' + (p[0] - n > 1 ? 's' : '') + ' and ' + p[1] + '.' : 'All 12 stars. The city is yours.';
    $('share').hidden = !n && !Object.keys(GAMES).some(best);
    const paid = +load('kl-stars-paid', 0) || 0;
    if (n > paid) { save('kl-stars-paid', n); money((n - paid) * 100); const lit = POWER.filter(p => p[0] > paid && p[0] <= n).pop(); return (n - paid) + (n - paid > 1 ? ' new stars' : ' new star') + ', +₹' + (n - paid) * 100 + (lit ? '. Look: ' + lit[1] + '!' : ''); }
    return '';
  }
  let toastT = 0; function toast(s, ms) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 2600); }
  $('share').addEventListener('click', async () => {
    const lines = Object.keys(GAMES).filter(best).map(id => GAMES[id].name + ' ' + GAMES[id].say(best(id))), text = total() + ' of 12 stars on Kite Lab Games. ' + lines.join(', ') + '. Beat that:', url = 'https://kitelabgames.com/';
    try { if (navigator.share && touch) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(text + ' ' + url); $('share').textContent = 'Copied. Paste it anywhere'; } } catch (e) { if (e.name !== 'AbortError') $('share').textContent = 'Could not copy here'; }
  });

  /* ---------- sound ---------- */
  let ac = null, out, eng, on = load('kl-sound', '1') !== '0';
  function wake() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? 1 : 0; out.connect(ac.destination);
      const a = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.frequency.value = 240; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g); g.connect(out); a.start(); b.start(); eng = { a, b, f, g };
      // Rain on the roof
      const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const r = ac.createBufferSource(), h = ac.createBiquadFilter(), v = ac.createGain(); r.buffer = n; r.loop = true; h.type = 'highpass'; h.frequency.value = 2600; v.gain.value = .012; r.connect(h); h.connect(v); v.connect(out); r.start(); eng.rain = v;
    } catch (e) { ac = null; }
  }
  function blip(f, f2, d, type, v) { if (!ac || !on) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.setValueAtTime(f2, t + .07); g.gain.setValueAtTime(v || .12, t); g.gain.exponentialRampToValueAtTime(.0001, t + (d || .28)); o.connect(g); g.connect(out); o.start(t); o.stop(t + (d || .28)); }
  const horn = () => { wake(); blip(392, 0, .42, 'sawtooth', .07); blip(494, 0, .42, 'sawtooth', .06); };
  function engine() { if (!ac || !eng) return; const v = city && mode === 'drive' && !busy() ? city.taxi.v : -1, t = ac.currentTime; eng.g.gain.setTargetAtTime(v < 0 ? 0 : .035 + v * .0022, t, .1); eng.rain.gain.setTargetAtTime(v < 0 ? 0 : .012, t, .2); const f = 38 + Math.max(0, v) * 4.2; eng.a.frequency.setTargetAtTime(f, t, .06); eng.b.frequency.setTargetAtTime(f / 2, t, .06); eng.f.frequency.setTargetAtTime(200 + Math.max(0, v) * 26, t, .08); }
  $('horn').addEventListener('click', horn);
  const mark = () => $('sound').setAttribute('aria-pressed', on);
  $('sound').addEventListener('click', () => { on = !on; save('kl-sound', on ? '1' : '0'); wake(); if (ac) out.gain.value = on ? 1 : 0; mark(); }); mark();

  /* ---------- place signs ---------- */
  const signs = window.KLCity ? KLCity.PLACES.map(p => { const e = document.createElement('button'); e.type = 'button'; e.className = 'sign'; e.innerHTML = '<i class="way" aria-hidden="true"></i>' + p.name + '<span class="row"></span>'; const s = { p, e, row: e.querySelector('.row'), way: e.querySelector('.way') }; if (p.id === 'studio') s.row.textContent = 'and garage'; e.setAttribute('aria-label', 'Drive to ' + p.name); e.addEventListener('click', () => { begin(); e.blur(); city.drive(p.x, p.z); hint('On the way to ' + p.name.replace(/^The/, 'the')); setTimeout(() => hint(''), 2200); }); $('signs').append(e); return s; }) : [];
  function place() {
    const w = innerWidth, h = innerHeight, near = city.near, used = [];
    const few = w < 700 ? signs.map(s => Math.hypot(s.p.x - city.taxi.x, s.p.z - city.taxi.z)).sort((a, b) => a - b)[2] : 1e9;   // a phone has room for the three nearest
    for (const s of signs) {
      const c = city.at(...s.p.at), here = near === s.p && mode === 'drive'; let x = (c[0] + 1) / 2 * w, y = (1 - c[1]) / 2 * h, far = false; const b = s.w || (s.w = s.e.offsetWidth), k = s.h || (s.h = s.e.offsetHeight), top = mode === 'drive' ? 92 : 20;
      if (c[2] < 0) { x = w - x; y = h; }
      const cx = w / 2, cy = h / 2; if (x < b / 2 + 8 || x > w - b / 2 - 8 || y < top + k || y > h - 96) { far = x < 0 || x > w || y < 0 || y > h; s.a = Math.atan2(y - cy, x - cx); x = Math.max(b / 2 + 10, Math.min(w - b / 2 - 10, x)); y = Math.max(top + k, Math.min(h - 104, y)); }
      const skip = far && Math.hypot(s.p.x - city.taxi.x, s.p.z - city.taxi.z) > few + .1; if (skip !== s.skip) { s.skip = skip; s.e.hidden = skip; s.w = s.h = 0; } if (skip) continue;
      if (far !== s.far) { s.far = far; s.e.classList.toggle('far', far); s.w = s.h = 0; } if (far) s.way.style.transform = 'rotate(' + s.a.toFixed(2) + 'rad)';
      for (const u of used) if (Math.abs(u[0] - x) < (u[2] + b) / 2 + 6 && Math.abs(u[1] - y) < 54) y = u[1] + (u[1] > h * .7 ? -56 : 56);
      if (!here) used.push([x, y, b]);
      s.e.classList.toggle('here', here); s.e.style.transform = 'translate(' + Math.round(x - b / 2) + 'px,' + Math.round(y - k) + 'px)';
    }
  }

  /* ---------- the city ---------- */
  const canvas = $('city'), busy = () => open || document.querySelector('dialog[open]');
  const hint = s => { $('hint').textContent = $('go').hidden ? s : ''; };
  function happen(what, d) {
    if (what === 'frame') { if (mode === 'drive' && city.taxi.v > 3 && !moved) { moved = 1; setTimeout(() => { if (moved === 1) hint('Follow a blue sign to a game. Coins buy things for your taxi.'); setTimeout(() => { moved = 2; hint(''); }, 5000); }, 2500); } place(); engine(); }
    else if (what === 'coin') { day.got.push(d); save('kl-coins', JSON.stringify(day)); money(5); blip(988, 1319, .3); if (day.got.length === city.coins.length) { money(500); toast('Every coin today! +₹500. New ones tomorrow.', 4200); } }
    else if (what === 'bump') blip(90, 60, .2, 'square', .1);
    else if (what === 'near') { const g = $('go'); g.hidden = !d || mode !== 'drive'; if (d) { const G = GAMES[d.id]; g.innerHTML = G ? 'Play ' + G.name + (best(d.id) ? '<small>Best: ' + G.say(best(d.id)) + '</small>' : touch ? '' : '<small>or press Enter</small>') : 'Go in<small>The studio and garage</small>'; hint(''); if (mode === 'drive') blip(587, 784, .3); } }
    else if (what === 'lost') flat();
  }
  function flat() { city = null; canvas.replaceWith(Object.assign(document.createElement('div'), { id: 'city' })); $('signs').hidden = true; $('hud').hidden = true; body.dataset.mode = mode = 'title'; $('drive').textContent = 'Play Last Fare'; }
  function begin() {
    if (!city) return enter('last-fare'); if (mode === 'drive') return; mode = body.dataset.mode = 'drive'; $('hud').hidden = false; wake(); if (load('kl-sound') == null) save('kl-sound', '1'); city.mode('drive'); canvas.focus({ preventScroll: true });
    hint(touch ? 'Tap where you want to go, or hold to steer' : 'Drive with the arrow keys, or click where you want to go'); const m = board(); if (m) toast(m, 4200);
  }
  $('drive').addEventListener('click', begin);
  function arrive() { const p = city && city.near; if (!p) return; if (GAMES[p.id]) enter(p.id); else show('studio'); }
  $('go').addEventListener('click', arrive);

  const held = {}, KEY = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  function steer() { let x = 0, z = 0; for (const k in held) { x += KEY[k][0]; z += KEY[k][1]; } const l = Math.hypot(x, z) || 1; if (city) city.steer(x / l, z / l); }
  const drop = () => { for (const k in held) delete held[k]; steer(); if (city) city.aim(null); finger = null; };
  addEventListener('keydown', e => {
    if (busy() || !city || e.metaKey || e.ctrlKey || e.altKey) return;
    if (KEY[e.code]) { e.preventDefault(); begin(); held[e.code] = 1; steer(); }
    else if (e.key === 'Enter' && (e.target === body || e.target === canvas)) { e.preventDefault(); if (mode === 'title') begin(); else arrive(); }
    else if (e.code === 'KeyH' && !e.repeat) horn();
  });
  addEventListener('keyup', e => { delete held[e.code]; steer(); }); addEventListener('blur', drop);
  let finger = null;
  const point = e => { const g = city.pick(e.clientX, e.clientY); if (g) city.aim(g); };
  canvas.addEventListener('pointerdown', e => { if (!city || e.button) return; if (mode === 'title') { begin(); return; } finger = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, last: e, hold: false }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } finger.timer = setTimeout(() => { if (finger) { finger.hold = true; follow(); } }, 230); });
  function follow() { if (!finger || !finger.hold || !city) return; point(finger.last); requestAnimationFrame(follow); }   // the ground moves under a still finger
  canvas.addEventListener('pointermove', e => { if (!finger || e.pointerId !== finger.id) return; finger.last = e; if (!finger.hold && Math.hypot(e.clientX - finger.x, e.clientY - finger.y) > 14) { finger.hold = true; follow(); } });
  function lift(e) { if (!finger || e.pointerId !== finger.id) return; clearTimeout(finger.timer); const tap = !finger.hold; finger = null; if (!city) return; city.aim(null); if (tap && e.type === 'pointerup') { const g = city.pick(e.clientX, e.clientY); if (g) { city.drive(g[0], g[1]); if (moved < 2) hint(''); } } }
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- menus ---------- */
  function show(id) { document.querySelectorAll('dialog[open]').forEach(d => d.close()); drop(); board(); shop(); $(id).showModal(); $(id).scrollTop = 0; if (city) city.stop(); engine(); }
  document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => show(b.dataset.open)));
  document.querySelectorAll('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-shut]')) d.close(); }); d.addEventListener('close', () => { if (city && !open && !document.querySelector('dialog[open]')) { city.start(); canvas.focus({ preventScroll: true }); } }); });
  document.querySelectorAll('[data-game]').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); enter(a.dataset.game); }));

  /* ---------- a game, full screen ---------- */
  let started = false;
  function enter(id, quiet) {
    if (open) return; const G = GAMES[id]; if (!G) return; open = id; started = false; document.querySelectorAll('dialog[open]').forEach(d => d.close()); drop(); if (city) city.stop(); engine();
    const f = document.createElement('iframe'); f.title = G.name; f.src = G.src; f.allow = 'autoplay; fullscreen'; $('wait').textContent = G.name; $('frame').hidden = false; $('frame').prepend(f); document.title = G.name + ' · Kite Lab Games';
    f.addEventListener('load', () => { if (open === id && !started) go(); });
    if (!quiet) try { history.pushState({ klg: id }, '', '#' + id); } catch (e) { /* sandboxed */ }
  }
  const go = () => { const f = $('frame').querySelector('iframe'); if (!f) return; started = true; f.contentWindow.postMessage({ klgGame: 'play' }, '*'); f.focus(); };
  function leave(popped) {
    if (!open) return; const id = open; open = null; $('frame').querySelector('iframe').remove(); $('frame').hidden = true; document.title = title;
    if (!popped) try { if (history.state && history.state.klg) history.back(); else history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sandboxed */ }
    const won = board(); if (city) { if (mode === 'title') { const p = KLCity.PLACES.find(p => p.id === id); city.taxi.x = p.x; city.taxi.z = p.z; begin(); } city.start(); happen('near', city.near); canvas.focus({ preventScroll: true }); if (won) { toast(won, 4600); blip(784, 1175, .6); } } else show('menu');
  }
  const title = document.title;
  $('leave').addEventListener('click', () => leave());
  addEventListener('popstate', () => { if (open) leave(true); else route(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) leave(); });
  addEventListener('message', e => { const f = $('frame').querySelector('iframe'); if (!f || e.source !== f.contentWindow || !e.data) return; if (e.data.klgExit) leave(); else if (e.data.klgGame === 'ready' && open && !started) go(); else if (e.data.klgGame === 'failed') { $('wait').textContent = 'This game needs a newer browser'; f.style.visibility = 'hidden'; } });
  function route() { const h = location.hash.slice(1); if (GAMES[h]) enter(h, true); else if (h === 'studio' || h === 'contact') show('studio'); else if (h === 'games' || h === 'menu') show('menu'); }

  /* ---------- start ---------- */
  document.addEventListener('visibilitychange', () => { if (!city) return; if (document.hidden) { drop(); city.stop(); if (ac) ac.suspend(); } else { if (ac) ac.resume(); if (!busy()) city.start(); } });
  addEventListener('resize', () => signs.forEach(s => { s.w = s.h = 0; }));
  money(0); board(); route();
  const pic = new Image(); pic.onerror = flat; pic.onload = () => {
    try { city = window.KLCity && KLCity.create(canvas, pic, happen); } catch (e) { console.warn(e); } if (!city) return flat();
    city.coins.forEach(c => { if (day.got.includes(c.i)) c.got = true; }); board(); shop(); city.draw(); place(); if (!busy()) city.start(); window.__hub = { city, enter, leave };
  };
  pic.src = '/assets/city/signs.webp';
})();
