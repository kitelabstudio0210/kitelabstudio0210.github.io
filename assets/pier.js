/* Six Arrow Bay piers the site plays in games/arrow-bay/play.html.
   Drawn the way the game draws its pier, crates and barge. No dependencies. */
(function () {
  'use strict';
  const root = document.querySelector('[data-pier]');
  if (!root) return;
  const cv = root.querySelector('canvas');
  const ctx = cv.getContext('2d');
  const sign = root.querySelector('[data-sign]');
  const again = root.querySelector('[data-again]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const soundBtn = document.querySelector('[data-sound]');

  // Sound: the same synthesised effects as the game, off until asked for.
  let soundOn = false, actx = null;
  try { soundOn = localStorage.getItem('kl-sound') === '1'; } catch (e) { /* private mode */ }
  function showSound() {
    if (!soundBtn) return;
    soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    soundBtn.querySelector('span').textContent = soundOn ? 'Sound on' : 'Sound off';
  }
  function audio() {
    if (!soundOn) return null;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state !== 'running') actx.resume();
    } catch (e) { actx = null; }
    return actx;
  }
  function tone(f, dur, type, vol, f2, delay) {
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  }
  const sfx = {
    push: () => tone(380, 0.13, 'triangle', 0.09, 720),
    land: () => tone(210, 0.09, 'sine', 0.09, 160),
    bump: () => tone(120, 0.18, 'square', 0.05, 70),
    match: () => { tone(660, 0.1, 'triangle', 0.08); tone(880, 0.1, 'triangle', 0.08, 0, 0.07); tone(1320, 0.18, 'triangle', 0.07, 0, 0.14); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.08, 0, i * 0.09)),
    lose: () => tone(330, 0.35, 'sawtooth', 0.04, 130)
  };
  if (soundBtn) {
    showSound();
    soundBtn.addEventListener('click', () => {
      soundOn = !soundOn; showSound();
      try { localStorage.setItem('kl-sound', soundOn ? '1' : '0'); } catch (e) { /* private mode */ }
      if (soundOn) sfx.land();
    });
  }

  const Art = window.ABArt, PAINT = Art.PAINT;   // arrow-art.js is the game's own file
  const COLS = 5, ROWS = 4, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  // Colour then direction for each cell; '..' is an empty plank. All solvable; random pushing clears the first one time in four and the last one time in thirty.
  const LEVELS = [
    '.. .. 12 03 30 .. 12 .. 30 .. .. 32 .. .. 13 23 02 03 23 22',
    '22 10 .. 03 20 23 .. 12 .. 00 22 .. .. 33 31 23 23 13 33 02',
    '20 30 13 03 11 11 30 01 .. 10 .. 00 13 .. 22 30 23 .. 13 ..',
    '.. 00 30 12 .. 01 01 21 32 30 01 21 11 02 10 13 22 10 11 00',
    '03 33 22 13 12 00 00 12 30 03 00 .. 23 32 22 10 13 11 02 ..',
    '02 02 21 12 32 02 22 .. 22 .. 13 12 23 23 23 33 33 22 22 22'
  ];
  let level = 0, cleared = 0;
  try { cleared = Math.min(LEVELS.length, +localStorage.getItem('kl-piers') || 0); level = cleared % LEVELS.length; } catch (e) { /* private mode */ }

  let grid, bay, items, parts, busy, over, pushes, idle, hint, W, H, dpr, L, last = 0, sinkT = 0, cur = -1;

  function reset() {
    grid = LEVELS[level].split(' ').map((s, i) => s === '..' ? null : { id: i, k: +s[0], d: +s[1] });
    bay = []; items = []; parts = []; busy = 0; over = null; pushes = 0; idle = 0; hint = null; sinkT = 0;
    setSign('Pier ' + (level + 1) + ' of ' + LEVELS.length + '. ' + count() + ' crates to clear.');
    again.hidden = true;
  }
  const count = () => grid.filter(Boolean).length;
  function setSign(t) { sign.textContent = t; }

  function canGo(g, i) {
    const c = g[i]; let x = i % COLS, y = (i / COLS) | 0;
    for (;;) {
      x += DX[c.d]; y += DY[c.d];
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return -1;
      if (g[y * COLS + x]) return y * COLS + x;
    }
  }
  // Tiny solver, used only to point the idle hint at a crate that keeps the level winnable.
  function solvable(g, b, memo) {
    if (!g.some(Boolean)) return true;
    const key = g.map(c => c ? c.k + '' + c.d : '.').join('') + b.slice().sort().join('');
    if (key in memo) return memo[key];
    let ok = false;
    for (let i = 0; i < g.length && !ok; i++) if (g[i] && canGo(g, i) < 0) {
      const g2 = g.slice(); g2[i] = null; let b2 = b.concat(g[i].k);
      if (b2.filter(z => z === g[i].k).length === 3) b2 = b2.filter(z => z !== g[i].k);
      if (b2.length < 7 && solvable(g2, b2, memo)) ok = true;
    }
    return (memo[key] = ok);
  }
  function safeMove() {
    const b = bay.map(c => c.k);
    for (let i = 0; i < grid.length; i++) if (grid[i] && canGo(grid, i) < 0) {
      const g2 = grid.slice(); g2[i] = null; let b2 = b.concat(grid[i].k);
      if (b2.filter(z => z === grid[i].k).length === 3) b2 = b2.filter(z => z !== grid[i].k);
      if (b2.length < 7 && solvable(g2, b2, {})) return i;
    }
    return -1;
  }

  function layout() {
    const r = cv.getBoundingClientRect();
    if (!r.width) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width;
    const cell = Math.min(96, W / (COLS + 0.55));
    const slot = Math.min(cell * 0.86, (W - 56) / 7.3);
    const bw = cell * COLS, bh = cell * ROWS;
    const bx = (W - bw) / 2, by = 16;
    const bayW = slot * 7 + 6 * 6, bayX = (W - bayW) / 2, bayY = by + bh + 26 + 14 + slot / 2;
    H = bayY + slot / 2 + 34;
    cv.style.height = H + 'px';
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    L = { cell, slot, bw, bh, bx, by, bayX, bayY, bayW };
  }
  const cellC = i => ({ x: L.bx + (i % COLS + 0.5) * L.cell, y: L.by + (((i / COLS) | 0) + 0.5) * L.cell });
  const slotC = i => ({ x: L.bayX + slot0() + i * (L.slot + 6), y: L.bayY + sinkOffset() });
  const slot0 = () => L.slot / 2;
  const sinkOffset = () => over === 'sunk' ? Math.min(1, sinkT / 1.2) * L.slot * 0.9 : 0;

  function drawBarge() {
    const sk = sinkOffset(), x0 = L.bayX - 16, w = L.bayW + 32, y0 = L.bayY - L.slot / 2 - 11 + sk;
    ctx.save(); if (over === 'sunk') ctx.globalAlpha = Math.max(0.25, 1 - sinkT / 1.6);
    Art.barge(ctx, x0, y0, w, L.slot + 22, i => slotC(i).x, L.slot, bay.length); ctx.restore();
  }
  function crate(x, y, s, k, d, o) {
    Art.crate(ctx, x, y, s, k, d, o);
    if (o.ring) { const h = s * 0.44; ctx.strokeStyle = 'rgba(255,250,240,' + o.ring + ')'; ctx.lineWidth = 3; Art.rr(ctx, -h - 5 + x, -h - 5 + y, 2 * h + 10, 2 * h + 10, h * 0.3); ctx.stroke(); }
  }

  const ease = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const T = reduced ? 0.4 : 1;

  function tap(px, py) {
    if (over || busy) return;
    const cx = Math.floor((px - L.bx) / L.cell), cy = Math.floor((py - L.by) / L.cell);
    if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return;
    const i = cy * COLS + cx, c = grid[i];
    if (!c) return;
    idle = 0; hint = null;
    const block = canGo(grid, i);
    if (block >= 0) { items.push({ c, i, kind: 'bump', t: 0, dur: 0.32 * T }); sfx.bump(); return; }
    grid[i] = null; pushes++;
    const from = cellC(i);
    const edge = { x: from.x + DX[c.d] * L.cell * 0.9, y: from.y + DY[c.d] * L.cell * 0.9 };
    let ex = from.x, ey = from.y;
    if (c.d === 0) ey = L.by - L.cell * 0.55; else if (c.d === 2) ey = L.by + L.bh + L.cell * 0.2;
    else if (c.d === 1) ex = L.bx + L.bw + L.cell * 0.55; else ex = L.bx - L.cell * 0.55;
    const dist = Math.hypot(ex - from.x, ey - from.y) / L.cell;
    items.push({ c, kind: 'fly', t: 0, slide: (0.1 + dist * 0.07) * T, fly: 0.42 * T, from, out: { x: ex, y: ey }, slot: bay.length });
    void edge;
    bay.push(c); busy++; sfx.push();
    setSign(count() ? count() + (count() === 1 ? ' crate' : ' crates') + ' on the pier.' : 'Last one…');
  }

  function land() {
    busy--;
    const k = bay[bay.length - 1].k, same = bay.filter(b => b.k === k);
    if (same.length < 3 && bay.length < 7) sfx.land();
    if (same.length === 3) {
      const at = same.map(b => bay.indexOf(b));
      at.forEach(j => burst(slotC(j).x, slotC(j).y, k, 10));
      bay = bay.filter(b => b.k !== k);
      if (!count() && !bay.length) win();
      else { sfx.match(); setSign(['Three reds sail away.', 'Three yellows sail away.', 'Three blues sail away.', 'Three greens sail away.'][k] + ' ' + count() + ' left.'); }
    } else if (bay.length >= 7) {
      over = 'sunk'; sinkT = 0; sfx.lose();
      setSign('Seven aboard. She sank. Try another order.');
      again.hidden = false; again.textContent = 'Try again';
    }
  }
  function win() {
    over = 'won'; sfx.win();
    const end = level === LEVELS.length - 1;
    cleared = Math.max(cleared, level + 1); level = (level + 1) % LEVELS.length;
    try { localStorage.setItem('kl-piers', cleared); } catch (e) { /* private mode */ }
    dispatchEvent(new CustomEvent('klg-best', { detail: cleared }));
    setSign(end ? 'All six cleared. The full game has hundreds more.' : 'Pier cleared in ' + pushes + ' pushes.');
    again.hidden = false; again.textContent = end ? 'Start over' : 'Next pier';
    for (let n = 0; n < 5; n++) burst(L.bx + Math.random() * L.bw, L.by + Math.random() * L.bh, n % 4, 16);
  }
  function burst(x, y, k, n) {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 220;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, life: 0.6 + Math.random() * 0.3, r: 2 + Math.random() * 3, c: PAINT[k].base });
    }
  }

  function frame(now) {
    if (!L || !cv.offsetParent && !cv.getClientRects().length) { last = now; requestAnimationFrame(frame); return; }
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    idle += dt; if (over === 'sunk') sinkT += dt;
    if (!over && !busy && idle > 4.5 && hint == null) hint = safeMove();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    Art.pier(ctx, L.bx, L.by, L.cell, COLS, ROWS, 12); drawBarge();
    const moving = new Set(items.map(m => m.c));
    grid.forEach((c, i) => {
      if (!c || moving.has(c)) return;
      const p = cellC(i), o = {};
      if (i === hint && !reduced) o.ring = 0.6 + 0.4 * Math.sin(idle * 5);
      else if (i === hint) o.ring = 0.8;
      crate(p.x, p.y, L.cell, c.k, c.d, o);
    });
    if (cur >= 0 && !over && document.activeElement === cv) {
      const p = cellC(cur), h = L.cell * 0.5;
      ctx.save(); ctx.setLineDash([7, 5]); ctx.lineDashOffset = -idle * 18; ctx.lineWidth = 3; ctx.strokeStyle = '#fffaf0';
      Art.rr(ctx, p.x - h + 2, p.y - h + 2, 2 * h - 4, 2 * h - 4, L.cell * 0.2); ctx.stroke(); ctx.restore();
    }
    bay.forEach((c, j) => { if (!moving.has(c)) { const p = slotC(j); crate(p.x, p.y, L.slot, c.k, 0, { arrow: false }); } });
    items = items.filter(m => {
      m.t += dt;
      if (m.kind === 'bump') {
        const u = m.t / m.dur, p = cellC(m.i), s = Math.sin(u * Math.PI) * L.cell * 0.12;
        crate(p.x + DX[m.c.d] * s, p.y + DY[m.c.d] * s, L.cell, m.c.k, m.c.d, { flash: 1 - u });
        return u < 1;
      }
      if (m.t < m.slide) {
        const u = ease(m.t / m.slide);
        crate(m.from.x + (m.out.x - m.from.x) * u, m.from.y + (m.out.y - m.from.y) * u, L.cell, m.c.k, m.c.d, {});
        return true;
      }
      const u = Math.min(1, (m.t - m.slide) / m.fly), e = ease(u), to = slotC(m.slot);
      const x = m.out.x + (to.x - m.out.x) * e, y = m.out.y + (to.y - m.out.y) * e - Math.sin(u * Math.PI) * L.cell * 0.6;
      crate(x, y, L.cell + (L.slot - L.cell) * e, m.c.k, m.c.d, { arrow: u < 0.5 });
      if (u >= 1) { land(); return false; }
      return true;
    });
    parts = parts.filter(p => {
      p.t += dt; p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      return p.t < p.life;
    });
    requestAnimationFrame(frame);
  }

  cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); });
  again.addEventListener('click', () => { reset(); cv.focus({ preventScroll: true }); });
  cv.addEventListener('keydown', e => {
    const k = e.key;
    if (cur < 0) cur = grid.findIndex(Boolean);
    let x = cur % COLS, y = (cur / COLS) | 0;
    if (k === 'ArrowLeft') x = Math.max(0, x - 1); else if (k === 'ArrowRight') x = Math.min(COLS - 1, x + 1);
    else if (k === 'ArrowUp') y = Math.max(0, y - 1); else if (k === 'ArrowDown') y = Math.min(ROWS - 1, y + 1);
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (over) { reset(); return; } const p = cellC(cur); tap(p.x, p.y); return; }
    else return;
    e.preventDefault(); cur = y * COLS + x; idle = 0;
  });
  cv.addEventListener('focus', () => { if (cur < 0) cur = grid.findIndex(Boolean); });
  addEventListener('resize', layout); addEventListener('klg-layout', layout);
  window.__pier = { tap: (i) => { const p = cellC(i); tap(p.x, p.y); }, state: () => ({ grid: grid.map(c => c && c.k + '' + c.d), bay: bay.map(c => c.k), over, busy }) };
  reset(); layout(); requestAnimationFrame(frame);
})();
