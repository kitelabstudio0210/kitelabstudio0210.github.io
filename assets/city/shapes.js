/* Turns the plan into triangles. Buildings, shop fronts, ironwork, lamps,
   stalls and landmarks are all written straight into vertex buffers here, with
   the light that falls on every corner worked out as they are made. No page
   and no WebGL needed, so it runs in a worker. */
(function (root) {
  'use strict';
  var Plan = root.Plan || (typeof require !== 'undefined' ? require('./plan.js') : null), SHEET = Plan.SHEET;

  /* ---------- a growing vertex buffer ----------
     36 bytes a corner: place (3 floats), picture place (2 floats), normal and
     shade (4 bytes), colour and material (4), light (4, shared exponent style),
     extras (4). Everything is made of four-cornered faces, so every mesh can
     share one list of indices. Shapes are drawn in a local frame: x along the
     wall to the right as you face it, y up, z out towards you. */
  var STRIDE = 36, RANGE = 8;
  function Mesh(cap) { this.n = 0; this.cap = cap || 512; this.grow(this.cap); this.at(0, 0, 0, 1, 0); this.c = [200, 200, 200]; this.m = 0; this.e = [0, 0, 0, 0]; }
  Mesh.prototype = {
    grow: function (cap) { var b = new ArrayBuffer(cap * STRIDE), u = new Uint8Array(b); if (this.u) u.set(this.u.subarray(0, this.n * STRIDE)); this.cap = cap; this.buf = b; this.u = u; this.i = new Int8Array(b); this.f = new Float32Array(b); },
    // Move the frame: origin, and which way the wall runs.
    at: function (x, y, z, tx, tz) { this.ox = x; this.oy = y; this.oz = z; this.tx = tx; this.tz = tz; this.nx = tz; this.nz = -tx; return this; },
    // Colour is given as light it sends back, 0 to 1; stored as its square root so dark tones keep their steps.
    col: function (c, k, mat) { k = k === undefined ? 1 : k; this.c = [Math.min(255, Math.sqrt(c[0] * k) * 255), Math.min(255, Math.sqrt(c[1] * k) * 255), Math.min(255, Math.sqrt(c[2] * k) * 255)]; if (mat !== undefined) this.m = mat; return this; },
    mat: function (m) { this.m = m; return this; },
    ext: function (a, b, c, d) { this.e[0] = a * 255; this.e[1] = (b || 0) * 255; this.e[2] = (c || 0) * 255; this.e[3] = (d || 0) * 255; return this; },
    v: function (x, y, z, nx, ny, nz, u, v, ao) {
      if (this.n === this.cap) this.grow(this.cap * 2);
      var k = this.n++, q = k * 9, o = k * STRIDE, f = this.f, b = this.u, s = this.i, c = this.c, e = this.e;
      f[q] = this.ox + x * this.tx + z * this.nx; f[q + 1] = this.oy + y; f[q + 2] = this.oz + x * this.tz + z * this.nz; f[q + 3] = u; f[q + 4] = v;
      s[o + 20] = (nx * this.tx + nz * this.nx) * 127; s[o + 21] = ny * 127; s[o + 22] = (nx * this.tz + nz * this.nz) * 127; s[o + 23] = (ao === undefined ? 1 : ao) * 127;
      b[o + 24] = c[0]; b[o + 25] = c[1]; b[o + 26] = c[2]; b[o + 27] = this.m; b[o + 32] = e[0]; b[o + 33] = e[1]; b[o + 34] = e[2]; b[o + 35] = e[3];
    },
    // Four corners in order round the face; uv as [u0, v0, u1, v1]; shade bottom and top.
    quad: function (a, b, c, d, n, uv, s0, s1) {
      var u0 = 0, v0 = 0, u1 = 1, v1 = 1; if (uv) { u0 = uv[0]; v0 = uv[1]; u1 = uv[2]; v1 = uv[3]; } if (s0 === undefined) s0 = 1; if (s1 === undefined) s1 = s0;
      this.v(a[0], a[1], a[2], n[0], n[1], n[2], u0, v0, s0); this.v(b[0], b[1], b[2], n[0], n[1], n[2], u1, v0, s0); this.v(c[0], c[1], c[2], n[0], n[1], n[2], u1, v1, s1); this.v(d[0], d[1], d[2], n[0], n[1], n[2], u0, v1, s1);
    },
    // A flat piece of wall facing you, measured in metres so its texture lines up with its neighbours.
    face: function (x0, x1, y0, y1, z, s0, s1) { this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], [x0, y0, x1, y1], s0, s1); },
    // A picture from the sheet.
    pic: function (name, x0, x1, y0, y1, z) { this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], sheet(name)); },
    // skip: letters of the sides nobody sees: l r (ends), b (bottom), t (top), k (back), f (front).
    box: function (x0, x1, y0, y1, z0, z1, skip, s0) {
      skip = skip || ''; s0 = s0 === undefined ? .8 : s0;
      if (skip.indexOf('f') < 0) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [x0, y0, x1, y1], s0, 1);
      if (skip.indexOf('k') < 0) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [x0, y0, x1, y1], s0, 1);
      if (skip.indexOf('l') < 0) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [z0, y0, z1, y1], s0, 1);
      if (skip.indexOf('r') < 0) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [z0, y0, z1, y1], s0, 1);
      if (skip.indexOf('t') < 0) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [x0, z0, x1, z1], 1, 1);
      if (skip.indexOf('b') < 0) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], [x0, z0, x1, z1], s0 * .8, s0 * .8);
    },
    // A square rod from a to b, t thick either side; e: how thick at b, if it tapers.
    rod: function (a, b, t, s, e) {
      var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, up = Math.abs(d[1]) > .9 * l ? [1, 0, 0] : [0, 1, 0], p = unit(cross(d, up)), q = unit(cross(p, d)), c = [[1, 1], [1, -1], [-1, -1], [-1, 1]], thin = e === undefined ? 1 : e / t, less = function (v) { return thin === 1 ? v : [v[0] * thin, v[1] * thin, v[2] * thin]; };
      for (var i = 0; i < 4; i++) { var h = c[i], g = c[(i + 1) % 4], A = [0, 1, 2].map(function (k) { return (p[k] * h[0] + q[k] * h[1]) * t; }), B = [0, 1, 2].map(function (k) { return (p[k] * g[0] + q[k] * g[1]) * t; }), n = unit([A[0] + B[0], A[1] + B[1], A[2] + B[2]]); this.quad(add(a, A), add(a, B), add(b, less(B)), add(b, less(A)), n, [0, 0, t * 2, l], s); }
    },
    // A round shape about an upright axis. prof: [radius, height] from the bottom up.
    lathe: function (x, z, prof, seg, s0, squash) {
      squash = squash || 1; for (var i = 0; i + 1 < prof.length; i++) {
        var p = prof[i], q = prof[i + 1], ny = p[0] - q[0], nr = q[1] - p[1], l = Math.hypot(ny, nr) || 1; ny /= l; nr /= l;
        for (var j = 0; j < seg; j++) {
          var a = j / seg * 6.28319, b = (j + 1) / seg * 6.28319, ca = Math.cos(a), sa = Math.sin(a) * squash, cb = Math.cos(b), sb = Math.sin(b) * squash, o = s0 === undefined ? 1 : s0 + (1 - s0) * i / (prof.length - 1);
          this.v(x + ca * p[0], p[1], z + sa * p[0], ca * nr, ny, sa * nr, j / seg, i, o); this.v(x + cb * p[0], p[1], z + sb * p[0], cb * nr, ny, sb * nr, (j + 1) / seg, i, o); this.v(x + cb * q[0], q[1], z + sb * q[0], cb * nr, ny, sb * nr, (j + 1) / seg, i + 1, 1); this.v(x + ca * q[0], q[1], z + sa * q[0], ca * nr, ny, sa * nr, j / seg, i + 1, 1);
        }
      }
    },
    tri: function (a, b, c, n, s) { this.quad(a, b, c, c, n, null, s); }
  };
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function unit(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sheet(name) { var r = SHEET.at[name], e = 1.5, S = SHEET.size; return [(r[0] + e) / S, (r[1] + r[3] - e) / S, (r[0] + r[2] - e) / S, (r[1] + e) / S]; }

  /* ---------- a piece of the city ----------
     wall: plaster and brick; glass: windows and shop fronts with rooms behind;
     sheet: pictures; thing: everything plain; leaf; glow: points of light.
     The ones ending in F are fine work, skipped far away and in reflections. */
  var KINDS = ['wall', 'glass', 'sheet', 'thing', 'leaf', 'sheetF', 'thingF'];
  function Piece() { var q = this; KINDS.forEach(function (k) { q[k] = new Mesh(k === 'wall' || k === 'thingF' ? 4096 : 1024); }); this.glow = []; this.glowF = []; }
  Piece.prototype = {
    at: function (x, y, z, tx, tz) { var q = this; KINDS.forEach(function (k) { q[k].at(x, y, z, tx, tz); }); this.ox = x; this.oy = y; this.oz = z; this.tx = tx; this.tz = tz; return this; },
    // A light you can see: where, how big, colour, how strong, twinkle (0 steady), fine or not.
    bulb: function (x, y, z, r, c, k, tw, fine) { var w = this.ox + x * this.tx + z * this.tz, d = this.oz + x * this.tz - z * this.tx; (fine ? this.glowF : this.glow).push(w, this.oy + y, d, r, c[0] * k, c[1] * k, c[2] * k, tw || 0); }
  };

  /* ---------- walls with windows ---------- */
  var WHITE = [1, 1, 1], IRON = [.045, .075, .07], DARK = [.03, .03, .035], STONE = [.62, .58, .50];
  // Wall between x0..x1, y0..y1 with an opening; the opening's top can be an arch.
  function holed(q, x0, x1, y0, y1, a, b, c, d, deep, arch, s) {
    var W = q.wall; s = s || 1; if (a > x0 + .01) W.face(x0, a, y0, y1, 0, s, 1); if (b < x1 - .01) W.face(b, x1, y0, y1, 0, s, 1); if (c > y0 + .01) W.face(a, b, y0, c, 0, s, s);
    var N = arch ? 6 : 1, mid = (a + b) / 2, hw = (b - a) / 2, spring = arch ? d - hw * arch : d, top = [], i;
    for (i = 0; i <= N; i++) { var t = i / N * Math.PI; top.push(arch ? [mid - Math.cos(t) * hw, spring + Math.sin(t) * hw * arch] : [i ? b : a, d]); }
    for (i = 0; i < N; i++) { var p = top[i], r = top[i + 1]; if (y1 > d + .01 || arch) { W.v(p[0], p[1], 0, 0, 0, 1, p[0], p[1], 1); W.v(r[0], r[1], 0, 0, 0, 1, r[0], r[1], 1); W.v(r[0], y1, 0, 0, 0, 1, r[0], y1, 1); W.v(p[0], y1, 0, 0, 0, 1, p[0], y1, 1); } var n = arch ? unit([mid - (p[0] + r[0]) / 2, spring - (p[1] + r[1]) / 2, 0]) : [0, -1, 0]; W.quad([p[0], p[1], 0], [r[0], r[1], 0], [r[0], r[1], -deep], [p[0], p[1], -deep], n, [p[0], p[1], r[0], r[1] + deep], .75, .35); }
    W.quad([a, c, 0], [a, spring, 0], [a, spring, -deep], [a, c, -deep], [1, 0, 0], [0, c, spring - c, c + deep], .8, .4); W.quad([b, spring, 0], [b, c, 0], [b, c, -deep], [b, spring, -deep], [-1, 0, 0], [0, c, spring - c, c + deep], .8, .4); W.quad([a, c, -deep], [b, c, -deep], [b, c, 0], [a, c, 0], [0, 1, 0], [a, c, b, c + deep], .5, .9);
    return top;
  }
  // The glass itself. kind: 0 home, 1 shop, 2 office, 3 dark. Room size travels in the extras.
  function pane(q, a, b, c, d, z, kind, seed, arch, more) {
    var G = q.glass; G.ext(seed, Math.min(1, (b - a) / 12), Math.min(1, (d - c) / 12), more || 0).mat(kind);
    if (!arch) { G.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], [0, 0, 1], [0, 0, b - a, d - c]); return; }
    var mid = (a + b) / 2, hw = (b - a) / 2, sp = d - hw * arch, N = 6; G.quad([a, c, z], [b, c, z], [b, sp, z], [a, sp, z], [0, 0, 1], [0, 0, b - a, sp - c]);
    for (var i = 0; i < N; i++) { var t = i / N * Math.PI, u = (i + 1) / N * Math.PI, p = [mid - Math.cos(t) * hw, sp + Math.sin(t) * hw * arch], r = [mid - Math.cos(u) * hw, sp + Math.sin(u) * hw * arch]; [[p[0], sp], [r[0], sp], r, p].forEach(function (k) { G.v(k[0], k[1], z, 0, 0, 1, k[0] - a, k[1] - c, 1); }); }
  }

  /* ---------- clay ----------
     Hands, heads and clothes are described by distance: f(x, y, z) is how far a spot is from the skin, below zero inside it.
     The skin is found on a grid and then pulled tight, which joins one round piece to the next the way flesh does.
     Gives back corners, the way each one faces, how open it lies, and the four-cornered faces between them. */
  function clay(f, lo, hi, step) {
    var nx = Math.ceil((hi[0] - lo[0]) / step) + 1, ny = Math.ceil((hi[1] - lo[1]) / step) + 1, nz = Math.ceil((hi[2] - lo[2]) / step) + 1, sx = nx, sy = nx * ny, d = new Float32Array(sy * nz), id = new Int32Array(sy * nz).fill(-1), P = [], N = [], A = [], Q = [], i, j, k, o, c, e = step * .35;
    for (k = 0, o = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) d[o++] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
    var CO = [0, 1, sx, sx + 1, sy, sy + 1, sy + sx, sy + sx + 1], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      o = i + j * sx + k * sy; var m = 0; for (c = 0; c < 8; c++) if (d[o + CO[c]] < 0) m++; if (!m || m === 8) continue;
      var x = 0, y = 0, z = 0, n = 0; for (c = 0; c < 12; c++) { var a = ED[c][0], b = ED[c][1], da = d[o + CO[a]], db = d[o + CO[b]]; if (da < 0 === db < 0) continue; var t = da / (da - db); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
      x = lo[0] + (i + x / n) * step; y = lo[1] + (j + y / n) * step; z = lo[2] + (k + z / n) * step; var g;
      for (c = 0; c < 3; c++) { g = unit([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]); if (c === 2) break; var v = Math.max(-step * .6, Math.min(step * .6, f(x, y, z))); x -= g[0] * v; y -= g[1] * v; z -= g[2] * v; }
      id[o] = P.length; P.push([x, y, z]); N.push(g); var h = step * 3; A.push(Math.max(.28, Math.min(1, .30 + .75 * f(x + g[0] * h, y + g[1] * h, z + g[2] * h) / h)));
    }
    function face(a, b, c, d) { if (id[a] >= 0 && id[b] >= 0 && id[c] >= 0 && id[d] >= 0) Q.push([id[a], id[b], id[c], id[d]]); }
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      o = i + j * sx + k * sy; var s = d[o] < 0; if (j && k && s !== d[o + 1] < 0) face(o - sx - sy, o - sy, o, o - sx); if (i && k && s !== d[o + sx] < 0) face(o - 1 - sy, o - sy, o, o - 1); if (i && j && s !== d[o + sy] < 0) face(o - 1 - sx, o - sx, o, o - 1);
    }
    return { p: P, n: N, a: A, q: Q };
  }
  // Two distances joined with a soft seam k wide, and how far a spot is from a limb that runs from a to b and changes thickness on the way.
  function melt(a, b, k) { var h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }
  function limb(x, y, z, a, b, r, s) { var bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz); h = h < 0 ? 0 : h > 1 ? 1 : h; px -= bx * h; py -= by * h; pz -= bz * h; return Math.sqrt(px * px + py * py + pz * pz) - r - (s - r) * h; }
  function egg(x, y, z, c, r) { x = (x - c[0]) / r[0]; y = (y - c[1]) / r[1]; z = (z - c[2]) / r[2]; var k = Math.sqrt(x * x + y * y + z * z), g = Math.sqrt(x * x / (r[0] * r[0]) + y * y / (r[1] * r[1]) + z * z / (r[2] * r[2])); return g < 1e-6 ? -Math.min(r[0], r[1], r[2]) : k * (k - 1) / g; }

  root.Shapes = { Mesh: Mesh, clay: clay, melt: melt, limb: limb, egg: egg, Piece: Piece, KINDS: KINDS, STRIDE: STRIDE, RANGE: RANGE, holed: holed, pane: pane, cross: cross, unit: unit, add: add, sheet: sheet, WHITE: WHITE, IRON: IRON, DARK: DARK, STONE: STONE };
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Shapes;
