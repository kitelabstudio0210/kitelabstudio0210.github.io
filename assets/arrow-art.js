/* Arrow Bay's artwork: crates, pier and barge, drawn on any 2D canvas. The game
   (src/game.js) and the covers (art/cover.html) both draw from here, so store
   art always matches the game. No state, no DOM. */
(function (root) {
  const PAINT = [
    { base: '#e5402f', dark: '#a3231a', light: '#f7705c' },
    { base: '#f6b626', dark: '#b87708', light: '#ffd566' },
    { base: '#2b78dc', dark: '#174b94', light: '#5f9ff2' },
    { base: '#27a862', dark: '#13693b', light: '#54cb88' },
    { base: '#8653d3', dark: '#54309a', light: '#a981ea' },
    { base: '#ec5fa6', dark: '#a8306b', light: '#ff8fc6' }
  ];
  const INK = '#2b1a0c', CREAM = '#fffaf0', ORANGE = '#ff5a36';

  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function arrow(g, h) {
    g.beginPath();
    g.moveTo(0, -h * 0.66); g.lineTo(h * 0.5, -h * 0.1); g.lineTo(h * 0.17, -h * 0.1);
    g.lineTo(h * 0.17, h * 0.56); g.lineTo(-h * 0.17, h * 0.56); g.lineTo(-h * 0.17, -h * 0.1);
    g.lineTo(-h * 0.5, -h * 0.1); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = Math.max(1.5, h * 0.09);
    g.strokeStyle = 'rgba(40,18,4,0.42)'; g.stroke(); g.fillStyle = CREAM; g.fill();
  }

  // Each colour also has a shape, so the game works without colour vision.
  function symbol(g, k, x, y, r) {
    g.save(); g.translate(x, y); g.beginPath();
    if (k === 0) g.arc(0, 0, r, 0, Math.PI * 2);
    else if (k === 1) g.rect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64);
    else if (k === 2) { g.moveTo(0, -r); g.lineTo(r * 0.95, r * 0.75); g.lineTo(-r * 0.95, r * 0.75); g.closePath(); }
    else if (k === 3) { g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); }
    else if (k === 4) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); }
    else { const w = r * 0.36; g.moveTo(-w, -r); [[w, -r], [w, -w], [r, -w], [r, w], [w, w], [w, r], [-w, r], [-w, w], [-r, w], [-r, -w], [-w, -w]].forEach(p => g.lineTo(p[0], p[1])); g.closePath(); }
    g.lineJoin = 'round'; g.lineWidth = Math.max(1, r * 0.25); g.strokeStyle = 'rgba(40,18,4,0.42)'; g.stroke();
    g.fillStyle = CREAM; g.fill(); g.restore();
  }

  // A painted timber crate seen from just in front: a lid of three slats held by
  // two battens, and the front side below it. s is the cell it stands in.
  function crate(g, x, y, s, k, d, o) {
    o = o || {};
    const p = PAINT[k], a = o.alpha == null ? 1 : o.alpha, h = s * 0.44 * (o.scale || 1), c = h * 0.13, side = h * 0.24, lid = 2 * h - side;
    g.save(); g.globalAlpha = a; g.translate(x, y); if (o.rot) g.rotate(o.rot);
    g.fillStyle = 'rgba(20,14,10,0.34)'; rr(g, -h + s * 0.05, -h + s * 0.1, 2 * h, 2 * h, c); g.fill();
    g.fillStyle = p.dark; rr(g, -h, -h, 2 * h, 2 * h, c); g.fill();
    g.fillStyle = p.base; rr(g, -h, -h, 2 * h, lid, c); g.fill();
    const y0 = -h, bat = h * 0.3;
    g.fillStyle = p.light; [-h + h * 0.09, h - h * 0.09 - bat].forEach(bx => { rr(g, bx, y0 + h * 0.08, bat, lid - h * 0.16, h * 0.05); g.fill(); });
    g.strokeStyle = p.dark; g.globalAlpha = a * 0.55; g.lineWidth = Math.max(1, h * 0.05); g.beginPath();
    [1, 2].forEach(i => { const ly = y0 + lid * i / 3; g.moveTo(-h + h * 0.09 + bat, ly); g.lineTo(h - h * 0.09 - bat, ly); });
    [-0.34, 0.34].forEach(f => { g.moveTo(h * f, h - side + h * 0.04); g.lineTo(h * f, h - h * 0.05); }); g.stroke();
    if (h > 14) { g.fillStyle = p.dark; g.globalAlpha = a * 0.7; [-1, 1].forEach(sx => [0.17, 0.83].forEach(f => { g.beginPath(); g.arc(sx * (h - h * 0.09 - bat / 2), y0 + lid * f, h * 0.045, 0, 7); g.fill(); })); }
    g.globalAlpha = a;
    if (o.flash) { g.strokeStyle = 'rgba(255,90,54,' + o.flash + ')'; g.lineWidth = 4; rr(g, -h - 4, -h - 4, 2 * h + 8, 2 * h + 8, c + 4); g.stroke(); }
    g.translate(0, -side / 2);
    if (o.arrow === false) symbol(g, k, 0, 0, h * 0.5);
    else { symbol(g, k, h * 0.66, h * 0.6, h * 0.2); g.rotate(d * Math.PI / 2); arrow(g, h * 0.98); }
    g.restore();
  }

  // The pier: long boards laid away from the river, bolted at their ends, on
  // posts. Corner ticks chalk out where each crate stands. (bx, by) is the first
  // cell's corner, m the walkway round the cells.
  const TONES = ['#bd7d45', '#b57239', '#c4864e', '#b0703a', '#ba783f'];
  function pier(g, bx, by, cell, cols, rows, m, o) {
    o = o || {};
    const x = bx - m, y = by - m, w = cell * cols + 2 * m, h = cell * rows + 2 * m, lip = Math.max(5, m * 0.6), n = Math.round(w / (cell * 0.5)), pw = w / n;
    g.fillStyle = 'rgba(2,20,28,0.36)'; g.fillRect(x + m * 0.7, y + m * 1.2, w, h + lip);
    if (o.posts !== false) for (let i = 0, c = Math.max(3, Math.round(w / 90)); i < c; i++) {
      const px = x + w * (i + 0.5) / c - 7 * m / 12, ph = m * 1.75, py = y + h + lip - 2;
      g.fillStyle = 'rgba(214,240,244,0.2)'; g.beginPath(); g.ellipse(px + 7 * m / 12, py + ph, m * 1.1, m * 0.3, 0, 0, 7); g.fill();
      g.fillStyle = '#4b2a11'; g.fillRect(px, py, 14 * m / 12, ph);
    }
    g.fillStyle = '#6d3e19'; g.fillRect(x, y + h - 1, w, lip + 1);
    for (let i = 0; i < n; i++) {
      const px = x + i * pw; g.fillStyle = TONES[(i * 7 + 2) % 5]; g.fillRect(px, y, pw + 0.5, h);
      g.fillStyle = 'rgba(78,39,12,0.62)'; g.fillRect(px, y, Math.max(1, pw * 0.05), h + lip);
      // One joint per board, staggered, with a bolt on each side of it.
      const jy = y + h * (0.22 + ((i * 37) % 11) / 11 * 0.58); g.fillRect(px, jy, pw, Math.max(1, pw * 0.05));
      g.fillStyle = 'rgba(66,32,10,0.6)'; [y + m * 0.5, jy - m * 0.45, jy + m * 0.55, y + h - m * 0.45].forEach(by2 => { g.beginPath(); g.arc(px + pw * 0.52, by2, Math.max(1, pw * 0.055), 0, 7); g.fill(); });
    }
    g.fillStyle = 'rgba(255,236,208,0.3)'; g.fillRect(x, y, w, Math.max(1.5, m * 0.16));
    g.strokeStyle = 'rgba(255,246,228,0.42)'; g.lineWidth = Math.max(1, cell * 0.026); g.beginPath();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const cx = bx + (c + 0.5) * cell, cy = by + (r + 0.5) * cell, e = cell * 0.4, t = cell * 0.11;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { g.moveTo(cx + sx * e, cy + sy * (e - t)); g.lineTo(cx + sx * e, cy + sy * e); g.lineTo(cx + sx * (e - t), cy + sy * e); });
    }
    g.stroke();
  }

  // A river barge from above: square stern on the left, rounded bow on the right,
  // tyre fenders on the near side, and a hold of seven bays. aboard is how many
  // are taken: from five on, the empty ones turn orange.
  function barge(g, x, y, w, h, slotX, slot, aboard) {
    const k = h / 76, bow = 22 * k, right = x + w + 5 * k;
    const hull = (i) => {
      const l = x + 5 * k + i, r = right - i, t = y + i, b = y + h - i, c = 8 * k;
      g.beginPath(); g.moveTo(l + c, t); g.lineTo(r - bow, t); g.bezierCurveTo(r - bow * 0.35, t, r, t + h * 0.2, r, y + h / 2);
      g.bezierCurveTo(r, b - h * 0.2, r - bow * 0.35, b, r - bow, b); g.lineTo(l + c, b); g.quadraticCurveTo(l, b, l, b - c); g.lineTo(l, t + c); g.quadraticCurveTo(l, t, l + c, t); g.closePath();
    };
    g.save(); g.translate(5 * k, 9 * k); g.fillStyle = 'rgba(2,20,28,0.36)'; hull(0); g.fill(); g.restore();
    g.save(); g.translate(0, 5 * k); g.fillStyle = '#c9401f'; hull(0); g.fill(); g.restore();
    for (let i = 0; i < 6; i++) { const tx = x + w * (0.1 + i * 0.152); g.fillStyle = '#10181d'; g.beginPath(); g.arc(tx, y + h + 3 * k, 7.5 * k, 0, 7); g.fill(); g.fillStyle = '#4e5d66'; g.beginPath(); g.arc(tx, y + h + 3 * k, 3 * k, 0, 7); g.fill(); }
    g.fillStyle = '#22313b'; hull(0); g.fill();
    g.strokeStyle = '#f1e6d2'; g.lineWidth = 1.8 * k; hull(3.6 * k); g.stroke();
    for (let i = 0; i < 7; i++) {
      const cx = slotX(i), sx = cx - slot / 2, sy = y + h / 2 - slot / 2, warn = aboard >= 5 && i >= aboard;
      g.fillStyle = warn ? '#5b2a1f' : '#131d24'; rr(g, sx, sy, slot, slot, slot * 0.1); g.fill();
      g.strokeStyle = warn ? ORANGE : '#4a6170'; g.lineWidth = Math.max(1.2, slot * (warn ? 0.05 : 0.03)); g.stroke();
    }
  }

  root.ABArt = { PAINT, INK, CREAM, ORANGE, rr, crate, pier, barge };
})(typeof window !== 'undefined' ? window : globalThis);
