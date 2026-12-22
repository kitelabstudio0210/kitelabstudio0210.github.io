/* Paper fighter kites, the kind Kolkata flies on Vishwakarma Puja. Each section marked data-kites gets its own sky.
   data-kites="x0 y0 x1 y1" is the part of the section they fly in, as fractions; data-kites-phone replaces it on narrow screens.
   Their tails feed the colour in ink.js. Cutting them is a twenty-second game: [data-fly] starts it, [data-tally] shows the count. */
(function () {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = matchMedia('(max-width: 860px)');
  // Paper colours: field, second paper. Order matches the hues in ink.js: red, yellow, green, blue.
  const PAPER = [['#f0344f', '#ffd9c2'], ['#ffb81f', '#d92b3c'], ['#17b978', '#f4f1dc'], ['#2f6bff', '#ffc53d']];
  const SIZE = [1, 0.66, 0.5, 0.8], SPOT = [[0.7, 0.55], [0.18, 0.3], [0.47, 0.1], [0.32, 0.86]];

  function outline(g) {
    g.beginPath(); g.moveTo(0, -1);
    g.quadraticCurveTo(0.42, -0.5, 0.96, -0.1); g.quadraticCurveTo(0.42, 0.44, 0, 0.94);
    g.quadraticCurveTo(-0.42, 0.44, -0.96, -0.1); g.quadraticCurveTo(-0.42, -0.5, 0, -1); g.closePath();
  }
  function paint(g, i) {
    const [a, b] = PAPER[i];
    g.fillStyle = b; g.beginPath(); g.moveTo(0, 0.78); g.lineTo(0.25, 1.2); g.lineTo(-0.25, 1.2); g.closePath(); g.fill();
    g.save(); outline(g); g.clip();
    g.fillStyle = a; g.fillRect(-1, -1, 2, 2); g.fillStyle = b;
    if (i === 0) { g.beginPath(); g.arc(0, -0.2, 0.31, 0, 7); g.fill(); }
    if (i === 1) { g.beginPath(); g.moveTo(-1, -0.1); g.lineTo(1, -0.1); g.lineTo(0, 0.32); g.closePath(); g.fill(); }
    if (i === 2) g.fillRect(-1, -1, 1, 2);
    if (i === 3) g.fillRect(-1, -1, 2, 0.6);
    // Thin paper: one side catches less light, and the sticks show through.
    g.fillStyle = 'rgba(7,7,12,.16)'; g.fillRect(0, -1, 1, 2);
    g.restore();
    g.strokeStyle = 'rgba(7,7,12,.55)'; g.lineWidth = 0.028; g.beginPath(); g.moveTo(0, -1); g.lineTo(0, 0.94);
    g.moveTo(-0.96, -0.1); g.quadraticCurveTo(0, -0.86, 0.96, -0.1); g.stroke();
  }

  function sky(host) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.className = 'kites'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
    let W, H, S, zone, seen = false, t = 40, wind = 0, words = [], left = 0, cuts = 0, best = 0;
    const fly = host.querySelector('[data-fly]'), tally = host.querySelector('[data-tally]');
    const kites = PAPER.map((_, i) => ({ i, x: 0, y: 0, vx: 0, vy: 0, turn: 0, spin: 0, cut: 0, wait: 0 }));
    const goal = k => {
      const [x0, y0, x1, y1] = zone, s = SPOT[k.i], q = t * (left ? 1.15 : 0.42) + k.i * 2.3, far = left ? 2.1 : 1;
      return [W * (x0 + (x1 - x0) * Math.max(0.04, Math.min(0.96, s[0] + far * (0.16 * Math.sin(q) + 0.05 * Math.sin(q * 2.7))))), H * (y0 + (y1 - y0) * Math.max(0, Math.min(1, s[1] + far * 0.13 * Math.sin(q * 1.6 + 1))))];
    };
    const anchor = k => [W * (zone[0] + (zone[2] - zone[0]) * (0.3 + k.i * 0.09)), H + 60];
    function size() {
      const d = Math.min(2, devicePixelRatio || 1); W = host.clientWidth; H = host.clientHeight;
      cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
      zone = ((narrow.matches && host.dataset.kitesPhone) || host.dataset.kites).split(' ').map(Number);
      S = Math.min(W * (zone[2] - zone[0]) * 0.2, H * (zone[3] - zone[1]) * 0.27);
    }
    function place() { for (const k of kites) { [k.x, k.y] = goal(k); k.vx = k.vy = 0; } }
    const lean = k => { const [ax, ay] = anchor(k); return Math.atan2(k.x - ax, ay - k.y) * 0.8 + Math.max(-0.5, Math.min(0.5, k.vx * 0.05)) + 0.07 * Math.sin(t * 1.7 + k.i); };

    function move() {
      t += 0.016; wind *= 0.96;
      if (left && !--left) finish(); else if (left && left % 6 === 0) tally.textContent = score();
      for (const k of kites) {
        const s = S * SIZE[k.i];
        if (k.wait) { if (!--k.wait) { [k.x] = goal(k); k.y = H + s * 2; k.vx = 0; k.vy = -6; k.cut = 0; } continue; }
        if (k.cut) {
          k.cut++; k.vx += 0.05; k.vy += 0.03 * Math.sin(k.cut * 0.06) - 0.006; k.x += k.vx; k.y += k.vy; k.turn += k.spin;
          if (k.cut > (left ? 45 : 190) || k.x > W + s * 2) { k.wait = left ? 8 : 70; continue; }
        } else {
          const [gx, gy] = goal(k), pull = left ? 0.006 : 0.0022;
          k.vx = (k.vx + (gx - k.x) * pull + wind * 0.05) * 0.95; k.vy = (k.vy + (gy - k.y) * pull) * 0.95;
          k.x += k.vx; k.y += k.vy; k.turn = lean(k);
        }
      }
    }
    function trail() {
      if (!window.klgTrail) return;
      const top = host.getBoundingClientRect().top;
      for (const k of kites) if (!k.wait) {
        const s = S * SIZE[k.i];
        klgTrail(k.x - Math.sin(k.turn) * s * 1.1, k.y + Math.cos(k.turn) * s * 1.1 + top, k.vx * 0.35 - Math.sin(k.turn) * 0.7 - 0.3, k.vy * 0.35 + 0.8, k.i, 0.1 + 0.12 * SIZE[k.i]);
      }
    }
    function draw() {
      g.clearRect(0, 0, W, H);
      for (const k of [...kites].sort((a, b) => SIZE[a.i] - SIZE[b.i])) {
        if (k.wait) continue;
        const s = S * SIZE[k.i], far = k.cut ? Math.max(0, 1 - k.cut / 190) : 1;
        if (!k.cut) {
          const [ax, ay] = anchor(k);
          g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = 1; g.beginPath(); g.moveTo(k.x, k.y);
          g.quadraticCurveTo((k.x + ax) / 2 + 18, (k.y + ay) / 2 + H * 0.07, ax, ay); g.stroke();
        }
        g.save(); g.globalAlpha = Math.min(1, far * 2.5); g.translate(k.x, k.y); g.rotate(k.turn); const z = s * (0.35 + 0.65 * far); g.scale(z, z); paint(g, k.i); g.restore();
      }
      words = words.filter(w => w.n < 50);
      for (const w of words) {
        w.n++; g.globalAlpha = Math.min(1, (50 - w.n) / 20); g.fillStyle = '#fff'; g.textAlign = 'center';
        g.font = '700 ' + Math.round(Math.max(24, S * 0.42)) + 'px "Radio Canada Big",sans-serif'; g.fillText('Bhokatta!', Math.max(S * 1.1 + 20, Math.min(W - S * 1.1 - 20, w.x)), w.y - w.n * 0.5); g.globalAlpha = 1;
      }
    }
    function loose(k, say) {
      if (!k || k.cut || k.wait) return;
      k.cut = 1; k.vx = 1.5; k.vy = -1.6; k.spin = k.i % 2 ? 0.035 : -0.03;
      if (left) { cuts++; tally.textContent = score(); }
      if (say) words.push({ x: k.x, y: k.y - S * 0.2, n: 0 });
      dispatchEvent(new CustomEvent('klg-ink', { detail: { x: k.x, y: k.y + host.getBoundingClientRect().top, hue: k.i, force: 1.6 } }));
    }
    const score = () => cuts + ' cut, ' + Math.ceil(left / 62) + ' s left';
    function start() {
      cuts = 0; left = 1240; host.classList.add('on'); fly.textContent = 'Cut!'; tally.textContent = score();
      cv.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    function finish() {
      left = 0; host.classList.remove('on'); const record = cuts > best; best = Math.max(best, cuts);
      try { localStorage.setItem('kl-kites', best); } catch (e) { /* private mode */ }
      fly.textContent = 'Go again'; tally.textContent = cuts + ' cut. ' + (record ? 'Your best yet.' : 'Your best is ' + best + '.');
    }
    const under = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return kites.find(k => !k.cut && !k.wait && Math.hypot(k.x - x, k.y - y) < Math.max(34, S * SIZE[k.i])); };
    if (calm && fly) fly.hidden = true;
    if (!calm) {
      host.addEventListener('pointerdown', e => { if (!e.target.closest('a,button')) loose(under(e), true); });
      host.addEventListener('pointermove', e => { wind = Math.max(-6, Math.min(6, wind + e.movementX * 0.05)); host.style.cursor = !e.target.closest('a,button') && under(e) ? 'pointer' : ''; }, { passive: true });
      try { best = +localStorage.getItem('kl-kites') || 0; } catch (e) { /* private mode */ }
      // On a keyboard the same button cuts the highest kite.
      if (fly) fly.addEventListener('click', e => { if (!left) start(); else if (!e.detail) loose(kites.filter(k => !k.cut && !k.wait).sort((a, b) => a.y - b.y)[0], true); });
    }
    let last = 0;
    function frame(now) {
      if (!seen) return;
      requestAnimationFrame(frame);
      if (now - last < 12) return;
      const steps = Math.min(4, Math.max(1, Math.round((now - last) / 16.7))); last = now;
      for (let i = 0; i < steps; i++) move();
      trail(); draw();
    }
    size(); place(); for (const k of kites) k.turn = lean(k); draw();
    new ResizeObserver(() => { if (host.clientWidth !== W || host.clientHeight !== H) { size(); place(); draw(); } }).observe(host);
    if (!calm) new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (on && !seen) { seen = true; last = performance.now(); requestAnimationFrame(frame); } else seen = on; }).observe(host);
  }
  document.querySelectorAll('[data-kites]').forEach(sky);
})();
