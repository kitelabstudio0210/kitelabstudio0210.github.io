/* Builds the city away from the page, nearest streets first, and works out how
   much light falls on every corner. Runs in a worker; if workers are not
   allowed, the page runs the same steps a little at a time. */
(function (root) {
  'use strict';
  var worker = typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope;
  if (worker) importScripts.apply(null, ['plan', 'shapes', 'houses', 'street', 'marks'].map(function (f) { return f + '.js' + root.location.search; }));
  var CELL = 60, X0 = -360, Z0 = -200, NX = 10, NZ = 7;

  /* ---------- light on corners ---------- */
  function Lamps(list) {   // lights sorted into 10 m squares so a corner only meets the ones near it
    this.list = list; this.map = {}; var self = this;
    list.forEach(function (l, i) { var r = l.r; for (var x = Math.floor((l.x - r) / 10); x <= Math.floor((l.x + r) / 10); x++) for (var z = Math.floor((l.z - r) / 10); z <= Math.floor((l.z + r) / 10); z++) { var dx = Math.max(x * 10 - l.x, 0, l.x - x * 10 - 10), dz = Math.max(z * 10 - l.z, 0, l.z - z * 10 - 10); if (dx * dx + dz * dz < r * r) { var k = x * 4096 + z; (self.map[k] || (self.map[k] = [])).push(i); } } });
    var n = list.length, a = this.a = new Float32Array(n * 10); list.forEach(function (l, i) { a.set([l.x, l.y, l.z, l.c[0] * l.k, l.c[1] * l.k, l.c[2] * l.k, l.r * l.r, l.r * .5, l.nx || 0, l.nz || 0], i * 10); });
  }
  Lamps.prototype.bake = function (m) {
    var f = m.f, b = m.u, s = m.i, a = this.a, none = [], last = NaN, near = none, R = root.Shapes.RANGE;
    for (var i = 0, n = m.n; i < n; i++) {
      var q = i * 9, o = i * 36, x = f[q], y = f[q + 1], z = f[q + 2], nx = s[o + 20] / 127, ny = s[o + 21] / 127, nz = s[o + 22] / 127, cr = 0, cg = 0, cb = 0, k = Math.floor(x / 10) * 4096 + Math.floor(z / 10); if (k !== last) { near = this.map[k] || none; last = k; }
      for (var j = 0, e = near.length; j < e; j++) {
        var p = near[j] * 10, dx = a[p] - x, dy = a[p + 1] - y, dz = a[p + 2] - z, d2 = dx * dx + dy * dy + dz * dz, r2 = a[p + 6]; if (d2 >= r2) continue; var d = Math.sqrt(d2) + 1e-4, l = (dx * nx + dy * ny + dz * nz) / d * .86 + .14; if (l <= 0) continue; var w = d2 / r2; w = 1 - w * w; l *= w * w / (d2 + a[p + 7]);
        if (a[p + 8] || a[p + 9]) { var h = -(dx * a[p + 8] + dz * a[p + 9]) / d; l *= Math.min(1, Math.max(0, h * 1.2 + .35)); } cr += a[p + 3] * l; cg += a[p + 4] * l; cb += a[p + 5] * l;
      }
      var top = Math.max(cr, cg, cb, .0004), g = Math.min(255, Math.ceil(Math.sqrt(top / R) * 255)), t = 255 / (g * g / 65025 * R); b[o + 28] = Math.min(255, cr * t); b[o + 29] = Math.min(255, cg * t); b[o + 30] = Math.min(255, cb * t); b[o + 31] = g;
    }
  };

  /* ---------- the jobs, cell by cell ---------- */
  function cellOf(x, z) { return Math.min(NX - 1, Math.max(0, Math.floor((x - X0) / CELL))) + NX * Math.min(NZ - 1, Math.max(0, Math.floor((z - Z0) / CELL))); }
  function jobs(P) {
    var S = root.Shapes, cells = [], out = [], lamps = new Lamps(P.lights), i; for (i = 0; i < NX * NZ; i++) cells.push([]);
    function put(x, z, fn) { cells[cellOf(x, z)].push(fn); }
    P.buildings.forEach(function (o) { put((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2, function (q) { root.Houses.build(q, o, P); if (o.special) root.Marks.extra(q, o, P); }); });
    P.lamps.forEach(function (l) { put(l.x, l.z, function (q) { root.Street.lamp(q, l); }); }); P.trees.forEach(function (l) { put(l.x, l.z, function (q) { root.Street.tree(q, l); }); }); P.props.forEach(function (l) { put(l.x, l.z, function (q) { root.Street.prop(q, l); }); });
    P.lines.forEach(function (l) { put(l.x, l.z, function (q) { root.Street.line(q, l); }); }); P.panels.forEach(function (l) { put(l.x, l.z, function (q) { root.Street.gate(q, l); }); }); P.strands.forEach(function (l) { put((l.x0 + l.x1) / 2, l.z, function (q) { root.Street.strand(q, l); }); }); root.Street.plates(P).forEach(function (l) { put(l.x, l.z, function (q) { root.Street.plate(q, l); }); });
    root.Marks.list(P).forEach(function (m) { put(m.x, m.z, m.make); });
    out.push(function () { var g = root.Street.ground(P); return { ground: 1, buf: g.buf.slice(0, g.n * S.STRIDE), n: g.n }; });
    cells.map(function (c, i) { var x = X0 + (i % NX + .5) * CELL, z = Z0 + (Math.floor(i / NX) + .5) * CELL; return { c: c, i: i, d: Math.hypot(x - 80, (z + 75) * 1.25) }; }).sort(function (a, b) { return a.d - b.d; }).forEach(function (e) {
      if (!e.c.length) return; out.push(function () {
        var q = new S.Piece(), r = { cell: e.i, kinds: {}, box: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }, bx = r.box; e.c.forEach(function (f) { f(q); });
        S.KINDS.forEach(function (k) { var m = q[k]; if (!m.n) return; lamps.bake(m); for (var j = 0, more = k === 'leaf' ? 1.6 : 0; j < m.n; j++) for (var a = 0; a < 3; a++) { var v = m.f[j * 9 + a]; if (v - more < bx[a]) bx[a] = v - more; if (v + more > bx[a + 3]) bx[a + 3] = v + more; } r.kinds[k] = { buf: m.buf.slice(0, m.n * S.STRIDE), n: m.n }; });
        r.glow = new Float32Array(q.glow); r.glowF = new Float32Array(q.glowF); return r;
      });
    });
    return out;
  }
  function loose(r) { var l = []; if (r.buf) l.push(r.buf); if (r.kinds) { Object.keys(r.kinds).forEach(function (k) { l.push(r.kinds[k].buf); }); l.push(r.glow.buffer, r.glowF.buffer); } return l; }

  if (worker) {
    onmessage = function (e) { try { var j = jobs(root.Plan.make(e.data)); j.forEach(function (f, i) { var r = f(); r.done = i + 1; r.of = j.length; postMessage(r, loose(r)); }); } catch (e) { postMessage({ error: String(e && e.stack || e) }); } };
  }
  root.Build = { jobs: jobs, Lamps: Lamps, cellOf: cellOf };
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Build;
