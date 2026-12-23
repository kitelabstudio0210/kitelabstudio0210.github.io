/* Runs the home page: the drive, the passengers, the map, money and stars, menus, and the frames games open in.
   A game's page sends { klgGame: 'ready' | 'start' | 'over', score, best } and { klgExit: true }; this page sends { klgGame: 'play' }.
   Everything won is kept in this browser's localStorage and nowhere else. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), body = document.body, HERE = new URL(document.currentScript.src), BASE = new URL('.', HERE).href, STAMP = HERE.search;   // tools/stamp.py puts the same code on every file
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const json = (k, d) => { try { return JSON.parse(load(k, '')) || d; } catch (e) { return d; } }, rupees = n => '₹' + n.toLocaleString('en-IN'), wait = ms => new Promise(r => setTimeout(r, ms));
  const canvas = $('city'), title = document.title, sound = window.Sound ? Sound.create() : null;

  /* ---------- games, stars and money ---------- */
  const GAMES = {
    'last-fare': { name: 'Last Fare', key: 'last-fare_best', at: [500, 2500, 8000], say: n => rupees(n), src: 'games/last-fare/play.html?attract=1' },
    'arrow-bay': { name: 'Arrow Bay', key: 'kl-piers', at: [2, 4, 6], say: n => n + ' of 6 piers', src: 'games/arrow-bay/play.html' },
    'hue-drift': { name: 'Hue Drift', key: 'hd_best', at: [10, 25, 50], say: n => n + (n === 1 ? ' catch' : ' catches'), src: 'games/hue-drift/play.html?stage=1' },
    'kites': { name: 'Bhokatta!', key: 'kl-kites', at: [15, 35, 60], say: n => n + ' points', src: 'games/kites/play.html' }
  };
  const POWER = [[3, 'paper lanterns rise over the Maidan'], [6, 'lit kites fly over the streets'], [12, 'fireworks fill the sky']], HUE = { 'hue-drift': '#ff4d7d', 'arrow-bay': '#3fa9ff', kites: '#ff6a3a', 'last-fare': '#ffc21a', studio: '#ffc21a' };
  const best = id => Math.max(0, +load(GAMES[id].key, 0) || 0), starsOf = id => GAMES[id].at.filter(n => best(id) >= n).length, total = () => Object.keys(GAMES).reduce((n, id) => n + starsOf(id), 0);
  const row = n => [0, 1, 2].map(i => '<i class="st' + (i < n ? '' : ' no') + '" aria-hidden="true"></i>').join('');
  const now = new Date(), today = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
  const WHEN = Date.parse(new URLSearchParams(location.search).get('day') || '') || Date.now(), PARTY = Plan.season(WHEN);   // Christmas and New Year on Park Street. Add ?day=2027-03-01 to see any other day
  let cash = Math.max(0, +load('kl-cash', 0) || 0), day = json('kl-coins8', {}), own = json('kl-garage', { own: {}, on: {} }), mode = 'title', open = null;
  let P, S, W, V, live = false, still = false, wanted = false;
  if (day.d !== today) day = { d: today, got: [] }; if (!own.own) own = { own: {}, on: {} };
  const play = (n, d) => { if (sound) sound.play(n, d); };

  function money(n) { cash += n; save('kl-cash', cash); const c = $('cash'); c.textContent = rupees(cash); if (n > 0) { c.classList.remove('up'); void c.offsetWidth; c.classList.add('up'); } shop(); }
  function shop() {
    document.querySelectorAll('[data-cash]').forEach(e => { e.textContent = rupees(cash); });
    document.querySelectorAll('[data-buy]').forEach(b => { const k = b.dataset.buy, p = +b.dataset.price, has = own.own[k]; b.querySelector('span').textContent = has ? (own.on[k] ? 'On. Tap to take off' : 'Yours. Tap to put on') : rupees(p) + (cash < p ? !cash ? '' : ', ' + rupees(p - cash) + ' to go' : '. Tap to buy'); b.classList.toggle('poor', !has && cash < p); b.setAttribute('aria-pressed', !!(has && own.on[k])); });
    if (V) V.wear = own.on;
  }
  document.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.buy, p = +b.dataset.price; if (own.own[k]) own.on[k] = !own.on[k]; else if (cash >= p) { own.own[k] = own.on[k] = true; money(-p); play('paid'); } else { play('no'); return; } save('kl-garage', JSON.stringify(own)); shop(); }));
  function board() {   // scores and stars wherever they show
    const n = total(); $('starcount').textContent = n; if (V) V.stars = n;
    document.querySelectorAll('[data-game]').forEach(a => { const id = a.dataset.game, b = best(id); a.querySelector('[data-got]').innerHTML = row(starsOf(id)) + '<span class="sr">' + starsOf(id) + ' of 3 stars. </span>' + (b ? '<em>' + GAMES[id].say(b) + '</em>' : ''); });
    signs.forEach(s => { if (GAMES[s.key]) s.row.innerHTML = row(starsOf(s.key)); });
    const p = POWER.find(p => p[0] > n); $('nextup').textContent = p ? (p[0] - n) + ' more star' + (p[0] - n > 1 ? 's' : '') + ' and ' + p[1] + '.' : 'All 12 stars. The city is yours.';
    $('share').hidden = !n && !Object.keys(GAMES).some(best);
    const paid = +load('kl-stars-paid', 0) || 0;
    if (n > paid) { save('kl-stars-paid', n); money((n - paid) * 100); const lit = POWER.filter(p => p[0] > paid && p[0] <= n).pop(); return (n - paid) + (n - paid > 1 ? ' new stars' : ' new star') + ', +' + rupees((n - paid) * 100) + (lit ? '. Look up: ' + lit[1] + '!' : ''); }
    return '';
  }
  let toastT = 0; function toast(s, ms) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 2600); }
  $('share').addEventListener('click', async () => {
    const lines = Object.keys(GAMES).filter(best).map(id => GAMES[id].name + ' ' + GAMES[id].say(best(id))), text = total() + ' of 12 stars on Kite Lab Games. ' + lines.join(', ') + '. Beat that:', url = 'https://kitelabgames.com/';
    try { if (navigator.share && touch) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(text + ' ' + url); $('share').textContent = 'Copied. Paste it anywhere'; } } catch (e) { if (e.name !== 'AbortError') $('share').textContent = 'Could not copy here'; }
  });

  /* ---------- sound ---------- */
  let loud = load('kl-sound', '1') !== '0';
  const mark = () => $('sound').setAttribute('aria-pressed', loud), wake = () => { if (sound && sound.wake()) sound.on(loud); };
  $('sound').addEventListener('click', () => { loud = !loud; save('kl-sound', loud ? '1' : '0'); wake(); if (sound) sound.on(loud); mark(); }); mark();
  // Where a sound comes from, heard from behind the taxi.
  function heard(x, z, v, reach) { const dx = x - V.cam.x, dz = z - V.cam.z, d = Math.hypot(dx, dz), s = Math.sin(V.cam.yaw), c = Math.cos(V.cam.yaw); return [(dx * c - dz * s) / Math.max(8, d) * .8, v * Math.pow(Math.max(0, 1 - d / reach), 2)]; }

  /* ---------- getting the street ready ---------- */
  const ART = [['sheet', 'uSheet', { mip: 8 }], ['rooms', 'uRooms', { mip: 1 }], ['paint', 'uPaint', { mip: 4 }], ['mask', 'uMask', { mip: 4 }], ['panels', 'uPanels', { near: 1 }]];
  let done = 0, need = 110, part = 0;   // pieces of the city, and how much of the shader work is over
  const crowd = () => Object.keys(Movers.LIST).filter(k => !Movers.LATER.includes(k)), fill = () => { if (wanted && !live) $('drive').style.setProperty('--done', Math.min(97, Math.round(done / need * 76 + part * 21)) + '%'); };
  function step() { done++; fill(); }
  async function picture(n) { const i = new Image(); i.decoding = 'async'; i.src = BASE + 'city/' + n + '.webp' + STAMP; await i.decode(); try { return await createImageBitmap(i, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { return i; } }
  async function inTurn(jobs, each) { let t = performance.now(); for (const j of jobs) { each(j()); step(); if (performance.now() - t > 14) { await wait(0); t = performance.now(); } } }
  function street() {   // built away from the page if the browser lets us, otherwise here, a little at a time
    const here = async () => { for (const f of ['houses', 'street', 'marks', 'build']) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'city/' + f + '.js' + STAMP; s.onload = ok; s.onerror = no; document.head.append(s); }); await inTurn(Build.jobs(P), r => S.add(r)); };
    return new Promise((ok, no) => {
      let w, got = 0; try { w = new Worker(BASE + 'city/build.js' + STAMP); } catch (e) { here().then(ok, no); return; }
      const fail = e => { if (e && e.preventDefault) e.preventDefault(); w.terminate(); if (got) no(new Error('The builder stopped')); else here().then(ok, no); };
      w.onerror = fail; w.onmessage = e => { const r = e.data; if (r.error) { console.warn(r.error); fail(); return; } got++; need = r.of + ART.length + crowd().length; S.add(r); step(); if (r.done === r.of) { w.terminate(); ok(); } }; w.postMessage(PARTY);
    });
  }
  async function boot() {
    P = Plan.make(PARTY); S = Stage.create(canvas, { plan: P, touch }); if (!S || S.soft && load('kl-soft') !== '1') throw new Error('No fast WebGL 2 here');
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); save('kl-level', Math.min(3, level + 1)); flat(); }); canvas.addEventListener('webglcontextrestored', () => { back = true; again(); });
    if (load('kl-level') === undefined) level = guess(S.chip);
    await Promise.all([...ART.map(([n, u, o]) => picture(n).then(i => { S.picture(u, i, o); step(); })), street(), inTurn(crowd().map(k => () => Movers.make(k)), r => S.add(r))]);
    S.gates(Panels); while (!S.ready()) { part = S.ready.part; fill(); await wait(24); } if (still) return;
    W = Sim.create(P, { on: happen, calm, met: [...load('kl-met', '')].map(Number).filter(i => i < 5) }); V = View.create(S, P, W, { calm }); V.eve = Plan.eve(WHEN); V.bang = () => play('rocket', { v: .12 }); W.coins.forEach(c => { if (day.got.includes(c.i)) c.got = -9; });
    size(); V.setup(vw / vh); V.settle(); W.waiting.length = 0; W.call(true); shop(); placards(); board(); live = true; window.__hub = { W, V, S, enter, leave, get mode() { return mode; }, pace };
    V.title = 1; if (!busy()) run(true); $('poster').classList.add('gone'); lit = calm ? -1 : 0; if (seat) { fit().then(ok => { if (ok && seat) V.sit(true); }); } else setTimeout(fit, 2500); inTurn(Movers.LATER.map(k => () => Movers.make(k)), r => { if (!still) S.add(r); }); if (wanted) { $('drive').removeAttribute('aria-busy'); begin(true); }
  }
  // Phones take the graphics chip away from pages in the background. Once it is given back the street starts afresh, but never twice in a minute.
  let back = false; function again() { if (!back || open || document.hidden) return; try { const t = Date.now(); if (t - (+sessionStorage.getItem('kl-again') || 0) < 6e4) return; sessionStorage.setItem('kl-again', t); } catch (e) { return; } location.reload(); }
  // No WebGL: the street stays a picture and every game is still a tap away.
  function flat(e) { if (e && e.message) console.info(e.message); still = true; live = false; run(false); mode = body.dataset.mode = 'title'; $('poster').classList.remove('gone'); const b = $('drive'); b.removeAttribute('aria-busy'); b.textContent = 'Play Last Fare'; document.documentElement.classList.add('still'); document.querySelector('.lead').textContent = 'Four free games from a small studio in Kolkata.'; if (wanted) { wanted = false; show('menu'); } }

  /* ---------- picture quality ---------- */
  // px: drawn pixels per screen pixel, never under 1.5 on a phone. most: millions of pixels at most. The last pass then enlarges the picture to every pixel the screen has, up to `out` millions.
  const LV = touch ? [
    { px: 2.5, msaa: 4, mir: .36, near: 78, far: 330, rain: .8, most: 3.2 }, { px: 2.1, msaa: 4, mir: .33, near: 64, far: 280, rain: .7, most: 2.6 }, { px: 1.75, msaa: 2, mir: .30, near: 52, far: 230, rain: .5, most: 2.2 }, { px: 1.5, msaa: 2, mir: .26, near: 40, far: 185, rain: .3, most: 2 }, { px: 1.5, msaa: 0, mir: .20, near: 30, far: 150, rain: .15, most: 1.8 }
  ] : Stage_levels(); function Stage_levels() { const m = [6, 4, 2.8, 1.9, 1.1]; return window.Stage ? Stage.LEVELS.map((l, i) => Object.assign({ most: m[i] }, l)) : []; }
  let vw = innerWidth, vh = innerHeight, level = Math.min(4, Math.max(0, +load('kl-level', 1) || 0)), work = 1;
  function size() { vw = innerWidth; vh = innerHeight; if (!S) return; const q = LV[level], k = Math.min(q.px, Math.max(1, devicePixelRatio || 1) * (q.px < 1 ? q.px : 1), Math.sqrt(q.most * 1e6 / (vw * vh))), w = Math.max(2, Math.round(vw * k)), h = Math.max(2, Math.round(vh * k)), full = Math.max(k, Math.min(3, devicePixelRatio || 1, Math.sqrt((touch ? 3.8 : 6.2) * 1e6 / (vw * vh)))), cw = Math.round(vw * full), ch = Math.round(vh * full); if (canvas.width !== cw || canvas.height !== ch || size.w !== w || size.h !== h || size.q !== q) { canvas.width = cw; canvas.height = ch; S.resize(w, h, q); size.w = w; size.h = h; size.q = q; } work = w * h * (1 + q.mir + q.msaa * .1) * (.6 + q.far / 700); signs.forEach(s => { s.w = s.h = 0; }); }
  // Where to begin on a first visit, going by the name of the graphics chip. The watch below puts right any wrong guess.
  const guess = n => /apple/i.test(n) ? (touch || /m\d+ (pro|max|ultra)/i.test(n) ? 0 : 1) : /nvidia|geforce|quadro|radeon (rx|pro)|arc\(tm\) [ab]\d/i.test(n) ? 0 : /intel|adreno[^\d]*[2-5]\d\d|adreno[^\d]*6[01]\d|mali-(t|4|g[35])|powervr/i.test(n) ? 2 : 1;
  /* Watches how long frames take. While they run long it steps down a level at a time, or two if they are very long, and stays at the first that is fast enough.
     If none is, it goes back to the best level that was as fast as any. A phone saving power shows 30 frames whatever is drawn, so a steady 30
     is checked first with one quick look at the cheapest level: if that is no faster, the picture goes straight back and stays. */
  const pace = (() => {
    let age = 0, times = [], sum = 0, tried = [], settled = 0, sure = 0, from = -1;
    return { frame(ms) {
      age += ms; if (age < (from < 0 ? 1600 : 350) || ms > 300) return; times.push(ms); sum += ms; if (times.length < (from < 0 ? 60 : 18) && (sum < 1400 || times.length < 12)) return;
      const kept = times.sort((a, b) => a - b).slice(0, Math.floor(times.length * .9)), mean = kept.reduce((a, b) => a + b, 0) / kept.length; times = []; sum = 0;
      if (from >= 0) { const held = mean > 30; level = held ? from : from + 1; from = -1; if (held) { settled = mean; tried = []; } size(); return; }
      if (mean <= Math.max(21.5, settled * 1.25)) { tried = []; if (++sure === 4) save('kl-level', level); if (sure === 5 && mean < 9.5 && level > 0) { level--; sure = 0; size(); } return; }
      sure = -40; settled = 0; tried.push({ level, ms: mean, work }); if (tried.length === 1 && level < 3 && mean > 31.5 && mean < 35.5) { from = level; level = 4; age = 0; size(); return; } const was = level, quick = Math.min(...tried.map(t => t.ms)), top = tried.find(t => t.ms <= quick * 1.08);
      if (level < 4 && work > top.work * .34) level += mean > 55 && level < 3 ? 2 : 1; else { level = top.level; settled = top.ms; tried = []; } if (level !== was) { size(); save('kl-level', Math.min(level, 3)); }
    }, rest() { age = 0; times = []; sum = 0; }, get level() { return level; } };
  })();

  /* ---------- the loop ---------- */
  let raf = 0, last = 0, lit = -1, tick = 0; const busy = () => open || document.querySelector('dialog[open]:not(#studio)');
  let going = false; function run(on) { if (!on) { cancelAnimationFrame(raf); raf = 0; if (sound) sound.frame(.1, { drive: 0 }); return; } if (raf || !live) return; last = performance.now(); pace.rest(); raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = requestAnimationFrame(frame); const ms = Math.min(400, Math.max(1, t - last)), dt = Math.min(.066, ms / 1000); last = t; tick++;
    const I = read(dt); going = I.gas > 0; if (I.gas || I.brake || I.hand || Math.abs(I.turn) > .3) { rest = 0; V.film(0); if (W.fare && W.fare.state === 'board') paidDriver = false; } if (lit >= 0) power(ms / 1000); V.radio = loud && sound && sound.ready; W.step(dt, I); S.draw(V.frame(dt, vw / vh)); body.classList.toggle('film', V.filming()); if (mode === 'drive') hud(dt); else if (mode === 'map') place(); talk(dt);
    if (sound && sound.ready) { const T = W.taxi, w = P.wheel; sound.frame(dt, { v: T.v, gas: T.gas, slip: T.slip, rough: T.rough, drive: mode === 'drive' || mode === 'car', radio: mode === 'drive', cab: V.inside > .5, wipe: V.wipe, party: P.party, rain: P.party ? 0 : .8, city: mode !== 'map', fair: Math.hypot(T.x - w.x, T.z - w.z) - 8 }); }
    pace.frame(ms);
  }
  // As the street comes alive the bulbs of the name brighten once and settle.
  function power(dt) { lit += dt; V.surge = lit < .9 ? Math.sin(Math.min(1, lit / .9) * Math.PI) : 0; if (lit >= .9) lit = -1; }

  /* ---------- driving: keys, thumb, mouse, gamepad ---------- */
  const held = {}, KEYS = { ArrowUp: 'g', KeyW: 'g', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'h', ShiftLeft: 'n', ShiftRight: 'n' }, I = { gas: 0, brake: 0, turn: 0, hand: false, boost: false }; let finger = null, second = 0, padWas = {};
  function read() {
    const k = {}; for (const c in held) k[KEYS[c]] = 1; I.gas = k.g ? 1 : 0; I.brake = k.b ? 1 : 0; I.turn = (k.r ? 1 : 0) - (k.l ? 1 : 0); I.hand = !!k.h; I.boost = !!k.n;
    if (finger && finger.go) { const w = finger.mouse ? Math.min(420, vw * .3) : Math.min(120, vw * .22), x = Math.max(-1, Math.min(1, (finger.x - finger.x0) / w)); I.turn = Math.sign(x) * Math.pow(Math.abs(x), 1.25); if (finger.y - finger.y0 > 58) I.brake = 1; else I.gas = 1; I.boost = I.boost || second > 0; }
    const pad = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected); if (pad) { const b = i => pad.buttons[i] ? pad.buttons[i].value : 0, x = pad.axes[0] || 0, hit = i => { const d = b(i) > .5, r = d && !padWas[i]; padWas[i] = d; return r; }; if (Math.abs(x) > .14) I.turn = Math.sign(x) * Math.pow((Math.abs(x) - .14) / .86, 1.3); I.gas = Math.max(I.gas, b(7), b(0)); I.brake = Math.max(I.brake, b(6)); I.hand = I.hand || b(1) > .5; I.boost = I.boost || b(5) > .5; if (b(7) > .3 && mode === 'title') begin(); if (hit(2)) honk(); if (hit(3)) map(mode !== 'map'); if (hit(9)) show('menu'); if (hit(8) || hit(12)) arrive(); }
    if (mode !== 'drive') { I.gas = I.brake = I.turn = 0; I.hand = I.boost = false; } return I;
  }
  const drop = () => { for (const k in held) delete held[k]; finger = null; second = 0; $('thumb').classList.remove('on'); };
  let hornT = 0; function honk() { if (!live || mode !== 'drive') return; const t = performance.now(); if (t - hornT < 220) return; hornT = t; save('kl-horn', '1'); wake(); if (sound) sound.horn('me', 0, .5); W.folk.forEach(q => { if (!q.up && Math.hypot(q.x - W.taxi.x, q.z - W.taxi.z) < 9) q.up = .8; }); }
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (open) leave(); else if (mode === 'map') map(false); else if (mode === 'drive' && !document.querySelector('dialog[open]')) { e.preventDefault(); show('menu'); } return; }
    if (open || document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const onpage = e.target === body || e.target === canvas;
    if (KEYS[e.code] && (KEYS[e.code] !== 'h' || onpage)) { if (still) return; e.preventDefault(); if (mode === 'title' && 'hn'.indexOf(KEYS[e.code]) < 0) begin(); if (mode === 'map') return; held[e.code] = 1; }
    else if (e.key === 'Enter' && onpage) { e.preventDefault(); if (mode === 'title') begin(true); else if (mode === 'drive') arrive(); }
    else if (e.repeat) return; else if (e.code === 'KeyH') honk(); else if (e.code === 'KeyM' && (mode === 'drive' || mode === 'map')) map(mode !== 'map'); else if (e.code === 'KeyR' && mode === 'drive') reset(); else if (e.code === 'KeyT' && mode === 'drive') self(); else if (e.code === 'KeyP') postcard(); else if (e.code === 'KeyC' && mode === 'drive') sit(!seat);
  });
  addEventListener('keyup', e => { delete held[e.code]; }); addEventListener('blur', drop);
  function thumb() { const t = $('thumb'); if (!finger || finger.mouse || !finger.go) { t.classList.remove('on'); return; } const x = Math.max(-60, Math.min(60, (finger.x - finger.x0) * .6)), y = Math.max(-14, Math.min(58, finger.y - finger.y0)); t.classList.add('on'); t.classList.toggle('brake', finger.y - finger.y0 > 58); t.style.transform = 'translate(' + finger.x0 + 'px,' + finger.y0 + 'px)'; t.firstElementChild.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }
  canvas.addEventListener('pointerdown', e => {
    if (!live || e.button) return; wake(); if (mode === 'title') { begin(true); return; } if (mode === 'map') { finger = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; return; }
    if (finger) { second++; return; } const mouse = e.pointerType === 'mouse'; finger = { id: e.pointerId, mouse, x0: mouse ? vw / 2 : e.clientX, y0: mouse ? 1e4 : e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), go: true }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } thumb();
  });
  canvas.addEventListener('pointermove', e => { if (!finger || e.pointerId !== finger.id) return; finger.x = e.clientX; finger.y = e.clientY; if (!finger.mouse) { const w = Math.min(120, vw * .22), over = finger.x - finger.x0; if (Math.abs(over) > w) finger.x0 = finger.x - Math.sign(over) * w; if (finger.y < finger.y0 - 20) finger.y0 = finger.y + 20; if (finger.y > finger.y0 + 96) finger.y0 = finger.y - 96; } thumb(); });
  // Phones only let sound start as a finger lifts.
  function lift(e) { if (e.type === 'pointerup' && live && mode !== 'title') wake(); if (!finger || e.pointerId !== finger.id) { second = Math.max(0, second - 1); return; } const f = finger; finger = null; second = 0; thumb(); if (e.type !== 'pointerup') return; if (mode === 'map') { if (Math.hypot(e.clientX - f.x0, e.clientY - f.y0) < 14) { const g = S.pick(e.clientX / vw, e.clientY / vh); if (g && g[0] > -330 && g[0] < 176 && g[1] > -176 && g[1] < 166) { W.go(g[0], g[1], ''); map(false); } } } else if (f.map && performance.now() - f.t < 280 && Math.hypot(e.clientX - f.x0, e.clientY - f.y0) < 14) map(true); else if (!f.mouse && performance.now() - f.t < 170 && Math.hypot(e.clientX - f.x0, e.clientY - f.y0) < 12) honk(); }
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });   // no magnifier, no text picked out, no zoom while a finger steers

  function setMode(m) { mode = body.dataset.mode = m; seatMark(); $('hud').hidden = m === 'title'; $('talk').textContent = ''; bubble = null; }
  // off: the first passenger, who is standing by the taxi, gets in and it pulls away by itself until somebody steers. later: they wait until the studio is shut again.
  let waits = false;
  function begin(off, later) {
    if (still) { enter('last-fare'); return; } wake(); if (load('kl-sound') == null) save('kl-sound', '1');
    if (!live) { if (!wanted) { wanted = true; const b = $('drive'); b.setAttribute('aria-busy', 'true'); b.textContent = 'Warming up'; fill(); } return; } if (mode !== 'title') return;
    lit = -1; V.title = 1; V.surge = 0; W.quiet(); setMode('drive'); V.look('drive', 1.5); canvas.focus({ preventScroll: true }); const m = board(); if (m) toast(m, 4200); $('drive').textContent = 'Start the taxi'; rest = 0; if (W.fare) return; paidDriver = !!off && !calm; W.stop(); waits = !!later; if (!later) W.come(true);
  }
  $('drive').addEventListener('click', () => begin(true));
  function reset() { const T = W.taxi, l = W.route(T.x, T.z, T.x + Math.sin(T.h) * 30, T.z + Math.cos(T.h) * 30, T.h), a = l[0], b = l[Math.min(2, l.length - 1)]; W.put(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])); V.settle(); if (W.fare && W.fare.line) W.fare.line = W.route(T.x, T.z, W.fare.spot.x, W.fare.spot.z, T.h), W.fare.k = 0; }

  /* ---------- the driver's seat ----------
     The inside of the cab is fetched once the street is up, so nobody waits for it. */
  let seat = load('kl-seat') === '1', cabin = null;
  const fit = () => cabin = cabin || (async () => { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'city/cab.js' + STAMP; s.onload = ok; s.onerror = no; document.head.append(s); }); const i = await picture('dash'); S.picture('uDash', i, { mip: 4 }); await wait(0); S.cabin(Cab.build()); while (!S.seated()) await wait(40); return true; })().catch(() => { cabin = null; return false; });
  function seatMark() { const b = $('seat'); b.lastChild.textContent = seat ? 'Get out' : 'Get in'; b.setAttribute('aria-label', seat ? 'Get out, and drive from behind the taxi' : 'Get in the driver’s seat'); $('indoors').textContent = seat ? 'Drive from outside' : 'Drive from inside'; body.classList.toggle('inside', seat && mode === 'drive'); body.classList.toggle('fresh', rides < 3); $('hint').textContent = $('hint').last = ''; }
  async function sit(on) { if (!live || mode !== 'drive') return; seat = on; save('kl-seat', on ? '1' : '0'); save('kl-sat', '1'); seatMark(); if (on && !await fit()) { seat = false; seatMark(); toast('The driver’s seat would not load'); return; } if (seat === on) V.sit(on); }
  $('seat').addEventListener('click', () => { wake(); sit(!seat); });
  $('indoors').addEventListener('click', () => { seat = !seat; save('kl-seat', seat ? '1' : '0'); save('kl-sat', '1'); seatMark(); if (V) { if (seat) fit().then(ok => { if (ok && seat) V.sit(true); }); else V.sit(false); } begin(true); });

  /* ---------- a postcard ---------- */
  // The street as you see it, drawn again at postcard size, with a street sign for the place and the site's name on a number plate.
  const STREETS = { park: 'Park Street', chow: 'Chowringhee', lindsay: 'Lindsay Street', mg: 'M.G. Road', college: 'College Street', strand: 'Strand Road', free: 'Free School Street', loudon: 'Loudon Street', south: 'A.J.C. Bose Road', lane: 'College Street' };
  const SIGHTS = { 'hue-drift': 'The Maidan', 'arrow-bay': 'The Hooghly', memorial: 'The Victoria Memorial', market: 'New Market', monument: 'The Monument', studio: 'Kite Lab Games' }; let shot = null;
  function whereabouts() {
    const { x, z } = W.taxi; if (x < -292) return 'Howrah Station'; if (x < -146) return 'Howrah Bridge'; if (Math.abs(x + 61) < 15 && z < -36 && z > -112) return 'The Victoria Memorial'; const s = Object.keys(SIGHTS).find(k => Math.hypot(W.SPOTS[k].x - x, W.SPOTS[k].z - z) < 17); if (s) return SIGHTS[s];
    let best = 7, name = 'The Maidan'; P.roads.forEach(r => { const u = r.v ? z : x, d = Math.abs((r.v ? x : z) - r.at) - r.hw; if (u > r.from - 12 && u < r.to + 12 && d < best) { best = d; name = STREETS[r.id]; } }); return name;
  }
  function postcard() {
    if (!live || mode !== 'drive' || open || document.querySelector('dialog[open]')) return; drop(); wake(); play('snap'); const wide = vw > vh, w = wide ? 1620 : 1080, h = wide ? 1080 : 1350, name = whereabouts();
    canvas.width = w; canvas.height = h; S.resize(w, h, LV[Math.min(level, 1)]); S.draw(V.frame(0, w / h)); const c = document.createElement('canvas'), g = c.getContext('2d'), font = (px, wt) => { g.font = wt + ' ' + px + 'px Anek, sans-serif'; }; c.width = w; c.height = h; g.drawImage(canvas, 0, 0); size.q = null; size(); S.draw(V.frame(0, vw / vh));
    const hail = { christmas: 'Merry Christmas from', newyear: 'Happy New Year from' }[P.party] || 'Greetings from', big = name + ', Kolkata', site = 'kitelabgames.com', m = 40; g.textBaseline = 'alphabetic';
    const board = (x, y, bw, bh, face, line) => { g.fillStyle = face; g.beginPath(); g.roundRect(x, y, bw, bh, 9); g.fill(); g.strokeStyle = line; g.lineWidth = 4; g.beginPath(); g.roundRect(x + 8, y + 8, bw - 16, bh - 16, 4); g.stroke(); };
    font(50, 800); const wb = g.measureText(big).width; font(29, 600); const ws = Math.max(wb, g.measureText(hail).width) + 64; font(40, 800); const wp = g.measureText(site).width + 58;
    board(m, h - m - 134, ws, 134, '#1238a8', '#fff'); g.fillStyle = '#fff'; font(29, 600); g.fillText(hail, m + 32, h - m - 84); font(50, 800); g.fillText(big, m + 32, h - m - 32);
    const px = w - m - wp, py = ws + wp + m * 3 > w ? m : h - m - 78; board(px, py, wp, 78, '#ffc21a', '#17120a'); g.fillStyle = '#17120a'; font(40, 800); g.fillText(site, px + 29, py + 53);
    c.toBlob(b => {
      if (!b) return; if (shot) URL.revokeObjectURL(shot.url); shot = { url: URL.createObjectURL(b), file: new File([b], 'kite-lab-postcard.jpg', { type: 'image/jpeg' }), name }; const i = $('shot'); i.src = shot.url; i.width = w; i.height = h; i.alt = 'Your taxi. ' + hail + ' ' + big + '.'; $('keep').href = shot.url;
      $('send').hidden = !(navigator.canShare && navigator.canShare({ files: [shot.file] })); $('keep').className = $('send').hidden ? 'plate big' : 'plain'; show('card');
    }, 'image/jpeg', .9);
  }
  $('snap').addEventListener('click', postcard);
  $('send').addEventListener('click', async () => { try { await navigator.share({ files: [shot.file], text: 'I drove a taxi through Kolkata at night. Your turn: https://kitelabgames.com/' }); } catch (e) { if (e.name !== 'AbortError') { $('send').hidden = true; $('keep').className = 'plate big'; } } });

  /* ---------- what happens on the street ---------- */
  const SHOUTS = ['Arre dada!', 'Dheere!', 'Baap re!', 'Dekhe chalao!', 'Ei je!', 'Ki holo?', 'Uff!']; let bubble = null, spoke = 0, said = 0, bye = 0, wasFare = null;
  function happen(what, d) {
    if (what === 'coin') { d.got = W.t; day.got.push(d.i); save('kl-coins8', JSON.stringify(day)); money(5); play('coin'); if (day.got.length === 5) { aside = '₹5 a coin. Find all ' + W.coins.length + ' today for ₹500 more'; asideT = 4; } else if (W.coins.length - day.got.length < 4 && day.got.length < W.coins.length) toast((W.coins.length - day.got.length) + ' to go today'); V.burst(d.x, .8, d.z, [1, .72, .2], 9, 2.4, .05); if (day.got.length === W.coins.length) { money(500); toast('Every coin today! +₹500. New ones tomorrow.', 4200); } return; }
    if (what === 'horn') { if (mode === 'map') return; const h = heard(d.x, d.z, d.kind === 'me' ? 1 : .34, 70); if (sound && h[1] > .008) sound.horn(d.kind, h[0], h[1]); }
    else if (what === 'bump') { play('bump', d); V.burst(d.x, .55, d.z, d.what === 'stall' ? [[1, .5, .1], [.3, .8, .3], [1, .85, .3]] : [1, .8, .5], Math.min(22, 4 + d.force * 2 | 0), 2 + d.force * .25, .045); if (touch && navigator.vibrate) try { navigator.vibrate(Math.min(40, 8 + d.force * 3)); } catch (e) { /* not allowed */ } }
    else if (what === 'dodge') { const t = performance.now(); if (d.kind !== 'dog' && t - said > 2600 && Math.random() < .55) { said = t; const b = document.createElement('b'); b.textContent = SHOUTS[spoke++ % SHOUTS.length]; $('talk').replaceChildren(b); bubble = { b, x: d.x, z: d.z, t: 0 }; } }
    else if (what === 'kick') play('kick');
    else if (what === 'goal') { play('goal'); play('rocket', { v: .3 }); money(50); toast(d.n > 1 ? 'Goal! ' + d.n + ' tonight. +₹50' : 'Goal! +₹50'); if (!calm) for (let i = 0; i < 3; i++) setTimeout(() => V && V.rocket(d.x + (i - 1) * 16, d.z + 6), i * 330); }
    else if (what === 'stop') { play('near'); since = 0; } else if (what === 'latch') play('latch'); else if (what === 'slam') play('door'); else if (what === 'stuck') { since = 0; aside = touch ? 'Pull your thumb down to reverse' : 'Down arrow or S to reverse'; asideT = 4; }
    else if (what === 'ride') { said = performance.now(); bye = since = rest = 0; rides++; seatMark(); if (paidDriver) { W.stop(); self(); if (rides === 1 && !W.story && !calm && !seat && Math.abs(W.taxi.z - P.title.z) < 6 && W.taxi.x < P.title.x) V.film(.9, 2.7); } }
    else if (what === 'mine') paidDriver = false;
    else if (what === 'says') { if (!calm && $('says').animate) $('says').animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    // The taxi is driving itself past something worth a picture: one look from low down in the road.
    else if (what === 'sight') { if (mode === 'drive' && paidDriver && !calm && !seat && !document.hidden) V.film(.01, 2.6, d[3]); }
    else if (what === 'paid') { play('paid'); money(d.pay + d.tip); wasFare = d; V.lastFare = d.pay; bye = 6; rest = 0; if (d.story) save('kl-met', W.met.join('')); toast('+' + rupees(d.pay) + (d.tip ? ' and ' + rupees(d.tip) + ' tip' : ''), 2200); }
    else if (what === 'near') { near(d); if (d && mode === 'drive') play('near'); }
  }
  function near(p) { const g = $('go'); if (!p) { $('here').hidden = true; return; } rest = 0; const G = GAMES[p.key]; g.innerHTML = G ? 'Play ' + G.name + (best(p.key) ? '<small>Best: ' + G.say(best(p.key)) + '</small>' : touch ? '' : '<small>or press Enter</small>') : 'Go in<small>The studio<br>and garage</small>'; onword(); }
  // Who gets in if you carry on instead.
  function onword() { const q = W.next(), b = $('on'); b.hidden = !q || !!W.fare; if (q && b.who !== q.who) { b.who = q.who; b.innerHTML = '<u>Drive on</u><small>' + q.who + ' wants ' + (GAMES[q.to] ? GAMES[q.to].name : short(q.to === 'studio' ? 'The studio' : W.SPOTS[q.to].name)) + '</small>'; } }
  // Nobody is ever left parked: the next passenger comes over, gets in, and the taxi sets off by itself.
  function onward(close) { rest = 0; if (!live || mode !== 'drive') return; paidDriver = !calm; const f = W.fare; if (f && f.state === 'ride') { if (!W.auto && !calm) { paidDriver = false; self(); paidDriver = true; } return; } W.stop(); W.come(close); $('here').hidden = true; }
  $('on').addEventListener('click', () => { wake(); play('near'); onward(); canvas.focus({ preventScroll: true }); });
  function arrive() { const p = W && W.near; if (!p || mode !== 'drive') return; if (GAMES[p.key]) enter(p.key); else show('studio'); }
  $('go').addEventListener('click', arrive);
  function talk(dt) { if (!bubble) return; bubble.t += dt; const p = S.project(bubble.x, 2.25, bubble.z); if (bubble.t > 1.7 || !p) { bubble.b.remove(); bubble = null; return; } bubble.w = bubble.w || bubble.b.offsetWidth; bubble.b.style.transform = 'translate(' + Math.round(Math.max(6, Math.min(vw - bubble.w - 6, p[0] * vw - bubble.w / 2))) + 'px,' + Math.round(p[1] * vh - 34 - bubble.t * 8) + 'px)'; }

  /* ---------- who is in the taxi, and what to do next ---------- */
  const put = (id, s) => { const e = $(id); if (e.last !== s) e.textContent = e.last = s; }, tell = s => { words = s; }; let words = '', learned = +load('kl-learned', 0) || 0, since = 0, solo = 0, paidDriver = false, rest = 0, rides = 0, aside = '', asideT = 0;   // paidDriver: the taxi drives until somebody steers. rest: how long it has stood with nobody touching it
  function self() { const f = W.fare; paidDriver = !W.auto; if (W.auto) W.stop(); else if (f && f.state === 'ride') W.go(f.spot.x, f.spot.z, f.spot.name, f.to); else { const q = W.waiting.find(q => q.story) || W.waiting[0]; if (q) { const s = Math.sin(q.h), c = Math.cos(q.h); W.go(q.x + s * 2.2, q.z + c * 2.2, q.who, 'fare'); } } }
  $('auto').addEventListener('click', () => { self(); canvas.focus({ preventScroll: true }); });
  const TAKE = touch ? 'Hold anywhere to drive it yourself' : 'Press an arrow key to drive', where = to => GAMES[to] ? GAMES[to].name : to === 'studio' ? 'The studio' : W.SPOTS[to].name.replace(/^the /, 'The '), once = {};
  // Something worth knowing, said one time for a few seconds.
  const tip = (k, s, ok) => { if (!ok || once[k] > 6 || asideT > 0) return false; once[k] = (once[k] || 0) + .1; tell(s); return true; };
  function hud(dt) {
    const T = W.taxi, f = W.fare, r = $('rider'), stood = Math.abs(T.v) < .4; bye = Math.max(0, bye - dt); asideT = Math.max(0, asideT - dt);
    if (!stood || W.auto || W.hold || f && f.state === 'board') rest = 0; else if ((rest += dt) > (f ? 13 : W.near ? 11 : 7)) { rest = 0; if (!f || !calm) onward(); }
    if (tick % 3 === 0) mini(); if (tick % 6) return; since += dt * 6;
    const riding = f && f.state === 'ride', here = !!W.near && (!f || f.state === 'off' || riding && !W.auto && Math.abs(T.v) < 5); if ($('here').hidden === here) { $('here').hidden = !here; if (here) rest = 0; } if (here) onword();
    if (f && (riding || f.state === 'board')) { r.hidden = false; put('who', f.who); put('where', where(f.to) + (riding ? ', ' + Math.max(10, Math.round((f.left === undefined ? f.far : f.left) / 10) * 10) + ' m' : '')); put('says', riding ? f.now : f.ask); put('fare', rupees(riding ? f.meter : 30)); r.style.setProperty('--hue', HUE[f.to] || '#ff8f1f'); put('auto', W.auto ? 'I’ll drive' : 'Drive for me'); $('auto').hidden = !riding || touch && !!W.auto; r.classList.toggle('told', riding && f.t > 6.5 && f.t - f.nowT > 5.5); r.classList.remove('bye'); }
    else if (bye > 0 && wasFare) { r.hidden = false; r.classList.remove('told'); r.classList.add('bye'); put('who', wasFare.who); put('where', ''); put('says', wasFare.bye); put('fare', rupees(wasFare.pay + wasFare.tip)); $('auto').hidden = true; } else r.hidden = true;
    advise(dt, T, f, riding, here);
    // In the driver's seat the dashboard is the picture, so what there is to say goes on the passenger's card.
    const card = !r.hidden && body.classList.contains('inside') && !r.classList.contains('bye'); put('hint', card ? '' : words); if (card && words && !(riding && f.said.length && f.t - f.nowT < 5)) { r.classList.remove('told'); put('says', words); }
  }
  // What to do next, each thing said once.
  function advise(dt, T, f, riding, here) {
    if (asideT > 0 && !here) { tell(aside); return; } const b = W.ball;
    if (W.auto) { if (!riding) tell((W.auto.name ? 'The taxi knows the way to ' + (W.auto.key === 'fare' ? W.auto.name : short(W.auto.name)) + '. ' : '') + TAKE); else if (tip('take', TAKE, learned < 1) || tip('seat', touch ? rides < 3 ? 'Tap Get in, top right, to sit at the wheel' : 'Tap the steering wheel, top right, to sit inside' : 'Press C to sit in the driver’s seat', rides > 1 && !load('kl-sat')) || tip('ball', 'That football on the Maidan pays ₹50 a goal', Math.hypot(b.x - T.x, b.z - T.z) < 40)) return; else tell(''); return; }
    if (riding && W.kerbed) { tell('Stop on the road and ' + f.who + ' gets out'); return; }
    if (here || f && !riding) { tell(''); return; }
    const q = W.waiting.find(q => q.story), d = q ? Math.hypot(q.x - T.x, q.z - T.z) : 999; if (learned === 0) { if (T.v > 4 && (solo += dt * 6) > 2.5) { learned = 1; since = 0; } tell(touch ? going || finger ? 'Slide to steer, pull down to brake' : 'Hold anywhere to go' : going ? 'Left and right arrows steer, down brakes' : 'Hold the up arrow to go'); return; }
    const sn = Math.sin(T.h), cs = Math.cos(T.h); if (learned > 1 && tip('horn', touch ? 'A quick tap sounds the horn' : 'H sounds the horn', T.v > 2 && !load('kl-horn') && W.cars.some(c => { const x = c.x - T.x, z = c.z - T.z, k = x * sn + z * cs; return k > 3 && k < 17 && Math.abs(x * cs - z * sn) < 1.7; }))) return;
    if (!f) { if (W.hail && Math.abs(T.v) >= 1.4) tell('Stop here for ' + W.hail.who); else if (d < 85 && learned < 2) tell('Stop beside ' + q.who + ', under the gold kite'); else if (learned < 2 || since < 7) tell(q ? 'Look for the gold kite. ' + q.who + ' needs a taxi.' : 'Look for a kite. Somebody always needs a taxi.'); else if (!tip('ball', 'That football on the Maidan pays ₹50 a goal', Math.hypot(b.x - T.x, b.z - T.z) < 40)) tell(''); }
    else if (learned < 3) { if (learned < 2) { learned = 2; since = 0; } tell(since < 7 ? 'Follow the lights on the road' : ''); if (since > 7) { learned = 3; save('kl-learned', 3); } } else if (!tip('seat', touch ? rides < 3 ? 'Tap Get in, top right, to sit at the wheel' : 'Tap the steering wheel, top right, to sit inside' : 'Press C to sit in the driver’s seat', rides > 1 && !load('kl-sat'))) tell('');
  }
  const short = n => n.replace(/^The /, 'the ');

  /* ---------- the small map ---------- */
  let plan = null; const mx = $('mini'), m2 = mx.getContext('2d'), K = 2, OX = -350, OZ = 186;   // two dots a metre, north up
  function draft() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 560 * K; c.height = 380 * K; const X = x => (x - OX) * K, Y = z => (OZ - z) * K, box = (x0, z0, x1, z1) => g.fillRect(X(x0), Y(z1), (x1 - x0) * K, (z1 - z0) * K);
    g.fillStyle = '#1b1230'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#10204a'; box(P.river.x0, -200, P.river.x1, 200); g.fillStyle = '#17381f'; box(P.maidan.x0, P.maidan.z0, P.maidan.x1, P.maidan.z1); g.fillStyle = '#6a5a8c'; P.roads.forEach(q => { const w = q.hw; if (q.v) box(q.at - w, q.from - 8, q.at + w, q.to + 8); else box(q.from - 8, q.at - w, q.to + 8, q.at + w); }); g.fillStyle = '#8f7bff'; box(P.bridge.x0, P.bridge.z - 8, P.bridge.x1, P.bridge.z + 8); g.fillStyle = '#6a5a8c'; box(P.bridge.x0 - 40, P.bridge.z - 30, P.bridge.x0, P.bridge.z + 30); box(P.pier.x - 30, P.pier.z - 4, P.pier.x, P.pier.z + 4); g.fillStyle = '#8b3a2b'; box(-56, -56, 1, -34);
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.strokeRect(X(P.pitch.x - 22), Y(P.pitch.z + 15), 88, 60); g.fillStyle = '#e9e3d6'; box(-90, -139, -32, -109); return c;
  }
  function mini() {
    plan = plan || draft(); const T = W.taxi, g = m2, n = mx.width, k = n / 150 / K, far = 68, s = Math.sin(V.cam.yaw), c = Math.cos(V.cam.yaw), at = (x, z) => { const a = x - T.x, b = z - T.z; return [(a * c - b * s) * n / 150, (-(a * s + b * c)) * n / 150, Math.hypot(a, b)]; };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1b1230'; g.fillRect(0, 0, n, n); g.translate(n / 2, n * .6); g.save(); g.rotate(-V.cam.yaw); g.scale(k, k); g.drawImage(plan, -(T.x - OX) * K, -(OZ - T.z) * K); g.restore();
    const f = W.fare && W.fare.state === 'ride' ? W.fare : W.auto; if (f && f.line) { g.strokeStyle = HUE[f.to || f.key] || '#ff8f1f'; g.lineWidth = n / 26; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); for (let i = f.k + 1; i < f.line.length && i < f.k + 60; i++) { const p = at(f.line[i][0], f.line[i][1]); g.lineTo(p[0], p[1]); } g.stroke(); }
    const kite = (x, z, hue, r, edge) => { let [a, b, d] = at(x, z); if (d > far && !edge) return; const m = n * .43, y0 = -n * .52, y1 = n * .32, e = Math.max(Math.abs(a) / m, b < 0 ? b / y0 : b / y1, 1); a /= e; b /= e; g.fillStyle = '#0b0714'; g.beginPath(); g.moveTo(a, b - r * 1.5); g.lineTo(a + r * 1.25, b); g.lineTo(a, b + r * 1.5); g.lineTo(a - r * 1.25, b); g.fill(); g.fillStyle = hue; r *= .74; g.beginPath(); g.moveTo(a, b - r * 1.4); g.lineTo(a + r * 1.15, b); g.lineTo(a, b + r * 1.4); g.lineTo(a - r * 1.15, b); g.fill(); };
    W.PLACES.forEach(p => kite(p.at[0], p.at[1], HUE[p.key], n / 22)); if (!W.fare) W.waiting.forEach(q => kite(q.x, q.z, q.story ? '#ffc21a' : '#ffffff', n / (q.story ? 17 : 26), q.story)); if (f && (f.spot || f.x)) kite(f.spot ? f.spot.x : f.x, f.spot ? f.spot.z : f.z, HUE[f.to || f.key] || '#ff8f1f', n / 15, true);
    g.rotate(T.h - V.cam.yaw); g.fillStyle = '#0b0714'; g.beginPath(); g.moveTo(0, -n / 13); g.lineTo(n / 18, n / 15); g.lineTo(-n / 18, n / 15); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -n / 17); g.lineTo(n / 25, n / 20); g.lineTo(-n / 25, n / 20); g.fill();
  }

  /* ---------- the map from above ---------- */
  let signs = [], you = null;
  function placards() {
    signs = W.PLACES.map(p => { const e = document.createElement('button'), G = GAMES[p.key]; e.type = 'button'; e.className = 'sign'; e.innerHTML = (G ? G.name : p.name) + ' <small>' + (G ? p.spot : 'and garage') + '</small><span class="row"></span>'; e.setAttribute('aria-label', (G ? G.name + ' ' + p.spot : p.name + ' and garage') + ', drive there'); e.addEventListener('click', () => { W.go(p.at[0], p.at[1], p.spot, p.key); map(false); }); $('signs').append(e); return { key: p.key, e, x: p.sign[0], z: p.sign[2], y: 12, row: e.querySelector('.row') }; });
    you = document.createElement('span'); you.className = 'sign you'; you.textContent = 'You'; $('signs').append(you); signs.push({ key: '', e: you, y: 3, row: you, me: true });
  }
  // Each sign stands on a pole over its place, once the camera is above the roofs. Where two would overlap, the one further back gets a longer pole.
  function place() {
    $('signs').classList.toggle('up', !!V.above); const up = []; signs.forEach(s => { if (s.me) { s.x = W.taxi.x; s.z = W.taxi.z; } const p = S.project(s.x, s.y, s.z); if (!p) return; s.w = s.w || s.e.offsetWidth; s.h = s.h || s.e.offsetHeight; s.px = Math.max(s.w / 2 + 8, Math.min(vw - s.w / 2 - 8, p[0] * vw)); s.py = Math.max(s.h + 78, Math.min(vh - 96, p[1] * vh)); up.push(s); });
    up.sort((a, b) => b.py - a.py + (a.me ? -1e3 : 0) - (b.me ? -1e3 : 0)).forEach((s, i) => { let y = s.py - 20; for (let n = 0; n < 6; n++) { const o = up.slice(0, i).find(o => Math.abs(o.px - s.px) < (o.w + s.w) / 2 + 8 && y > o.top - 10 && y - s.h < o.top + o.h + 6); if (!o) break; y = o.top - 16; } s.top = y - s.h; const stem = Math.round(s.py - y - 5); if (stem !== s.stem) { s.stem = stem; s.e.style.setProperty('--stem', stem + 'px'); } s.e.style.zIndex = 20 - i; s.e.style.transform = 'translate(' + Math.round(s.px - s.w / 2) + 'px,' + Math.round(s.top) + 'px)'; });
  }
  function map(on) { if (!live || on === (mode === 'map') || mode === 'title') return; drop(); setMode(on ? 'map' : 'drive'); V.look(on ? 'map' : 'drive', on ? 1.5 : 1.35); board(); if (!on) { near(W.near); canvas.focus({ preventScroll: true }); } }
  $('mapbtn').addEventListener('click', e => { if (e.detail === 0 || !touch) map(true); });
  if (touch) { $('mapbtn').addEventListener('pointerdown', e => { if (finger) return; canvas.dispatchEvent(new PointerEvent('pointerdown', e)); if (finger) finger.map = true; }); $('mapbtn').addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); }
  $('back').addEventListener('click', () => map(false));

  /* ---------- menus ---------- */
  function show(id) {
    document.querySelectorAll('dialog[open]').forEach(d => d.close()); drop(); board(); shop(); $(id).showModal(); $(id).scrollTop = 0; if (!live) return;
    if (id === 'studio') { if (mode === 'title') begin(false, true); if (mode === 'map') setMode('drive'); body.dataset.mode = mode = 'car'; $('hud').hidden = true; V.look('car', 1.1); V.slide = vw > 760 ? [-Math.min(480, vw) / vw, 0] : [0, .62]; run(true); } else run(false);
  }
  document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => show(b.dataset.open)));
  document.querySelectorAll('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-shut]')) d.close(); }); d.addEventListener('close', () => { if (!live || open || document.querySelector('dialog[open]')) return; V.slide = [0, 0]; if (mode === 'car') { setMode('drive'); V.look('drive', 1); near(W.near); if (waits) { waits = false; onward(true); } } run(true); canvas.focus({ preventScroll: true }); }); });
  document.querySelectorAll('[data-game]').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); enter(a.dataset.game); }));

  /* ---------- a game, full screen ---------- */
  const HOME = new URL('..', BASE).href; let started = false;
  function enter(id, quiet) {
    if (open) return; const G = GAMES[id]; if (!G) return; open = id; started = false; document.querySelectorAll('dialog[open]').forEach(d => d.close()); drop(); run(false); if (sound) sound.hush(true);
    const f = document.createElement('iframe'); f.title = G.name; f.src = HOME + G.src; f.allow = 'autoplay; fullscreen'; $('wait').textContent = G.name; $('frame').hidden = false; $('frame').prepend(f); document.title = G.name + ' · Kite Lab Games';
    f.addEventListener('load', () => { if (open === id && !started) go(); });
    if (!quiet) try { history.pushState({ klg: id }, '', '#' + id); } catch (e) { /* sandboxed */ }
  }
  const go = () => { const f = $('frame').querySelector('iframe'); if (!f) return; started = true; f.contentWindow.postMessage({ klgGame: 'play' }, '*'); f.focus(); };
  function leave(popped) {
    if (!open) return; const id = open; open = null; $('frame').querySelector('iframe').remove(); $('frame').hidden = true; document.title = title; if (sound) sound.hush(false);
    if (!popped) try { if (history.state && history.state.klg) history.back(); else history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sandboxed */ }
    const won = board(); if (!live) { again(); show('menu'); return; }
    carry(W.PLACES.find(p => p.key === id)); if (won) { toast(won, 4600); play('star'); }
  }
  // After a game the taxi is back in its lane, nose towards the next ride, and whoever is next is already at the door.
  function carry(p) { const f = W.fare && W.fare.state === 'ride' ? W.fare : null, first = mode === 'title'; if (!f) W.clear(); const q = f || W.next(); W.quiet(); W.face(p.at[0], p.at[1], W.SPOTS[q ? q.to : 'studio']); if (first) begin(true); V.settle(); run(true); near(W.near); if (!first) onward(true); $('here').hidden = true; canvas.focus({ preventScroll: true }); }
  $('leave').addEventListener('click', () => leave());
  addEventListener('popstate', () => { if (open) leave(true); else route(); });
  addEventListener('message', e => { const f = $('frame').querySelector('iframe'); if (!f || e.source !== f.contentWindow || !e.data) return; if (e.data.klgExit) leave(); else if (e.data.klgGame === 'ready' && open && !started) go(); else if (e.data.klgGame === 'failed') { $('wait').textContent = 'This game needs a newer browser'; f.style.visibility = 'hidden'; } });
  function route() { const h = location.hash.slice(1); if (GAMES[h]) enter(h, true); else if (h === 'studio' || h === 'contact') show('studio'); else if (h === 'games' || h === 'menu') show('menu'); }

  /* ---------- start ---------- */
  document.addEventListener('visibilitychange', () => { if (document.hidden) { drop(); run(false); if (sound) sound.hush(true); } else { if (sound && !open) sound.hush(false); if (!busy()) run(true); again(); } });
  addEventListener('resize', size);
  money(0); board(); seatMark(); route();
  requestAnimationFrame(() => setTimeout(() => boot().catch(flat), 30));
})();
