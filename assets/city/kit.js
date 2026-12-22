/* Shapes shared with Last Fare: vehicles, their paint, shop signs, the Victoria Memorial.
   Taken from games/last-fare/src/art.js in kite-lab-games. Redraw them there, then copy here. */
window.KLKit = (function () {
  'use strict';
  var RED = [1, .30, .40], YEL = [1, .72, .18], GRN = [.16, .86, .55], BLU = [.32, .58, 1];
  var HUES = [RED, YEL, GRN, BLU];

  /* ---------- meshes ---------- */
  function Mesh() { this.v = []; this.glow = []; }
  Mesh.prototype = {
    vert: function (p, u, n, c, m, seed) { this.v.push(p[0], p[1], p[2], u[0], u[1], n[0], n[1], n[2], seed || 0, c[0], c[1], c[2], m); },
    tri: function (a, b, c, ua, ub, uc, na, nb, nc, col, m, seed) { this.vert(a, ua, na, col, m, seed); this.vert(b, ub, nb, col, m, seed); this.vert(c, uc, nc, col, m, seed); },
    // Corners in order around the quad.
    quad: function (a, b, c, d, n, col, m, uv, seed) {
      uv = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
      this.tri(a, b, c, uv[0], uv[1], uv[2], n, n, n, col, m, seed); this.tri(a, c, d, uv[0], uv[2], uv[3], n, n, n, col, m, seed);
    },
    box: function (x0, x1, y0, y1, z0, z1, col, m, seed) {
      m = m || 0;
      this.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], col, m, null, seed);
      this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col, m, null, seed);
      this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col, m, null, seed);
      this.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], col, m, null, seed);
      this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], col, m, null, seed);
      this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col, m, null, seed);
    },
    // A square bar between two points.
    bar: function (a, b, t, col, m, seed) {
      var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); d = [d[0] / l, d[1] / l, d[2] / l];
      var u = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = cross(d, u), sl = Math.hypot(s[0], s[1], s[2]); s = [s[0] / sl, s[1] / sl, s[2] / sl]; u = cross(s, d);
      var c = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (k) { return [s[0] * k[0] * t + u[0] * k[1] * t, s[1] * k[0] * t + u[1] * k[1] * t, s[2] * k[0] * t + u[2] * k[1] * t]; });
      for (var i = 0; i < 4; i++) {
        var p = c[i], q = c[(i + 1) % 4], n = [(p[0] + q[0]) / 2 / t, (p[1] + q[1]) / 2 / t, (p[2] + q[2]) / 2 / t];
        this.quad(add(a, p), add(a, q), add(b, q), add(b, p), n, col, m || 0, null, seed);
      }
    },
    // Surface of revolution around a vertical axis. prof: [radius, y] pairs.
    lathe: function (x, z, prof, seg, col, m, seed) {
      for (var i = 0; i < prof.length - 1; i++) for (var j = 0; j < seg; j++) {
        var a = j / seg * 6.2832, b = (j + 1) / seg * 6.2832, p = prof[i], q = prof[i + 1], ny = p[0] - q[0], nr = q[1] - p[1], l = Math.hypot(ny, nr) || 1;
        var na = [Math.cos(a) * nr / l, ny / l, Math.sin(a) * nr / l], nb = [Math.cos(b) * nr / l, ny / l, Math.sin(b) * nr / l];
        var A = [x + Math.cos(a) * p[0], p[1], z + Math.sin(a) * p[0]], B = [x + Math.cos(b) * p[0], p[1], z + Math.sin(b) * p[0]], C = [x + Math.cos(b) * q[0], q[1], z + Math.sin(b) * q[0]], D = [x + Math.cos(a) * q[0], q[1], z + Math.sin(a) * q[0]], o = [0, 0];
        this.tri(A, B, C, o, o, o, na, nb, nb, col, m, seed); this.tri(A, C, D, o, o, o, na, nb, na, col, m, seed);
      }
    },
    bulb: function (x, y, z, r, c, k, tw) { this.glow.push(x, y, z, r, c[0] * k, c[1] * k, c[2] * k, tw || 0); }
  };
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }

  /* ---------- vehicles ----------
     Bodies are lofted: a rounded cross-section swept from tail to nose. Livery,
     windows and lamps are painted flat (paintCars) and projected from the side,
     the back or the front, whichever way a face points. */
  var CARS = {
    amby: { w: 1.72, h: 1.66, l: 4.3, side: [0, 0, 1024, 400], back: [1024, 0, 512, 512], front: [1536, 0, 512, 512] },
    hatch: { w: 1.62, h: 1.5, l: 3.7 }, auto: { w: 1.3, h: 1.75, l: 2.7 }, bus: { w: 2.4, h: 3.1, l: 8.6 }, mini: { w: 2.2, h: 2.75, l: 6.6 }, tram: { w: 2.3, h: 3.4, l: 13.5 }
  };
  ['hatch', 'auto', 'bus', 'mini', 'tram'].forEach(function (k, i) { CARS[k].side = [i * 409, 516, 405, 248]; CARS[k].back = [i * 204, 770, 200, 250]; CARS[k].front = [1024 + i * 204, 770, 200, 250]; });
  var TW = 2048, TH = 1024;
  function cellUV(r, u, v) { return [(r[0] + 2 + u * (r[2] - 4)) / TW, (r[1] + 2 + (1 - v) * (r[3] - 4)) / TH]; }

  function carMesh(kind) {
    var K = CARS[kind], m = new Mesh(), W = K.w, H = K.h, L = K.l, white = [1, 1, 1];
    var plain = cellUV(K.side, .5, .02);          // the flat paint swatch under the sills
    function uvFor(p, n) {
      if (Math.abs(n[2]) > .42 && Math.abs(n[2]) >= Math.abs(n[0]) * .8) return n[2] < 0 ? cellUV(K.back, cl(p[0] / W + .5), cl(p[1] / H)) : cellUV(K.front, cl(.5 - p[0] / W), cl(p[1] / H));
      if (Math.abs(n[0]) > .38) return cellUV(K.side, cl(p[2] / L + .5), cl(p[1] / H));
      return null;
    }
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    // st: [z, halfWidth, y0, y1, exponent, xOffset]; half: only the top of the section (cabins).
    function loft(st, seg, half) {
      var rings = st.map(function (s) {
        var r = [];
        for (var i = 0; i <= seg; i++) {
          var a = half ? Math.PI * i / seg : Math.PI * 2 * i / seg, e = 2 / (s[4] || 4), c = Math.cos(a), t = Math.sin(a), x = Math.sign(c) * Math.pow(Math.abs(c), e), y = Math.sign(t) * Math.pow(Math.abs(t), e);
          r.push([(s[5] || 0) + x * s[1], half ? s[2] + y * (s[3] - s[2]) : (s[2] + s[3]) / 2 + y * (s[3] - s[2]) / 2, s[0]]);
        }
        return r;
      });
      var nor = rings.map(function (r, i) {
        return r.map(function (p, j) {
          var a = rings[Math.max(0, i - 1)][j], b = rings[Math.min(rings.length - 1, i + 1)][j], c = r[half ? Math.max(0, j - 1) : (j + seg - 1) % seg], d = r[half ? Math.min(seg, j + 1) : (j + 1) % seg];
          var n = cross([d[0] - c[0], d[1] - c[1], d[2] - c[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]]), l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l];
          var out = [p[0] - (st[i][5] || 0), p[1] - (st[i][2] + st[i][3]) / 2, 0]; if (n[0] * out[0] + n[1] * out[1] < 0) n = [-n[0], -n[1], -n[2]];
          return n;
        });
      });
      function face(a, b, c, na, nb, nc) {
        var g = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]), l = Math.hypot(g[0], g[1], g[2]); if (l < 1e-7) return; g = [g[0] / l, g[1] / l, g[2] / l]; if (g[0] * na[0] + g[1] * na[1] + g[2] * na[2] < 0) g = [-g[0], -g[1], -g[2]];
        var t = uvFor(a, g); m.tri(a, b, c, t ? t : plain, t ? uvAs(b, g) : plain, t ? uvAs(c, g) : plain, na, nb, nc, white, 1);
      }
      function uvAs(p, g) { return uvFor(p, g); }
      for (var i = 0; i < rings.length - 1; i++) for (var j = 0; j < seg; j++) {
        var A = rings[i][j], B = rings[i][j + 1], C = rings[i + 1][j + 1], D = rings[i + 1][j], n = nor;
        face(A, B, C, n[i][j], n[i][j + 1], n[i + 1][j + 1]); face(A, C, D, n[i][j], n[i + 1][j + 1], n[i + 1][j]);
      }
      if (!half) [0, rings.length - 1].forEach(function (e) {
        var r = rings[e], z = e ? 1 : -1, c = [(st[e][5] || 0), (st[e][2] + st[e][3]) / 2, st[e][0]];
        for (var j = 0; j < seg; j++) face(c, r[j], r[j + 1], [0, 0, z], [0, 0, z], [0, 0, z]);
      });
    }
    function wheel(x, z, r, w) {
      var seg = 14, rub = [.13, .13, .14];
      for (var j = 0; j < seg; j++) {
        var a = j / seg * 6.2832, b = (j + 1) / seg * 6.2832, A = [Math.cos(a) * r, Math.sin(a) * r], B = [Math.cos(b) * r, Math.sin(b) * r];
        m.quad([x - w, r + A[1], z + A[0]], [x + w, r + A[1], z + A[0]], [x + w, r + B[1], z + B[0]], [x - w, r + B[1], z + B[0]], [0, Math.sin((a + b) / 2), Math.cos((a + b) / 2)], rub, 0);
        [-1, 1].forEach(function (s) {
          var X = x + s * w; m.tri([X, r, z], [X, r + A[1], z + A[0]], [X, r + B[1], z + B[0]], [0, 0], [0, 0], [0, 0], [s, 0, 0], [s, 0, 0], [s, 0, 0], rub, 0);
          var k = .58; X += s * .012; m.tri([X, r, z], [X, r + A[1] * k, z + A[0] * k], [X, r + B[1] * k, z + B[0] * k], [0, 0], [0, 0], [0, 0], [s, 0, 0], [s * .7, .5 * Math.sin(a), .5 * Math.cos(a)], [s * .7, .5 * Math.sin(b), .5 * Math.cos(b)], [.8, .8, .82], 5);
        });
      }
    }
    var chrome = [.92, .92, .95];
    if (kind === 'amby') {
      loft([[-2.12, .50, .46, .74, 3], [-2.06, .68, .36, .84, 3.4], [-1.9, .75, .31, .93, 3.8], [-1.5, .79, .29, 1.0, 4.4], [-1.0, .81, .28, 1.03, 5], [0, .82, .28, 1.03, 5], [.8, .81, .28, 1.04, 5], [1.1, .74, .28, 1.05, 4], [1.6, .62, .3, 1.02, 3], [1.95, .50, .34, .95, 2.8], [2.08, .38, .42, .84, 2.6]], 28);
      // The wings that make it an Ambassador.
      [-1, 1].forEach(function (s) {
        loft([[.55, .10, .5, .80, 2.4, s * .74], [.95, .20, .36, .95, 2.6, s * .68], [1.4, .235, .30, .98, 2.7, s * .645], [1.85, .225, .34, .95, 2.6, s * .635], [2.08, .175, .44, .86, 2.3, s * .63], [2.15, .09, .55, .75, 2.1, s * .63]], 16);
        loft([[-2.16, .08, .52, .78, 2.1, s * .66], [-2.09, .15, .42, .87, 2.4, s * .665], [-1.85, .185, .33, .92, 2.6, s * .675], [-1.35, .195, .32, .92, 2.6, s * .675], [-.85, .13, .4, .84, 2.5, s * .73], [-.55, .06, .5, .72, 2.2, s * .78]], 16);
        wheel(s * .68, 1.28, .33, .10); wheel(s * .68, -1.22, .33, .10);
      });
      loft([[-1.62, .56, .95, .99, 3], [-1.42, .665, .96, 1.17, 3], [-1.15, .705, .97, 1.40, 3.1], [-.8, .725, .98, 1.545, 3.2], [-.35, .735, .98, 1.60, 3.2], [.12, .735, .98, 1.585, 3.2], [.42, .72, .98, 1.48, 3.1], [.68, .70, .98, 1.27, 3], [.95, .66, .98, 1.03, 3]], 24, true);
      m.box(-.76, .76, .40, .50, -2.25, -2.13, chrome, 5); m.box(-.76, .76, .40, .50, 2.13, 2.25, chrome, 5);
      [-.42, .42].forEach(function (x) { m.box(x - .045, x + .045, .36, .60, -2.29, -2.14, chrome, 5); m.box(x - .045, x + .045, .36, .60, 2.14, 2.29, chrome, 5); });
      // Roof carrier and the lit sign.
      [-1, 1].forEach(function (s) { m.bar([s * .52, 1.70, -.85], [s * .52, 1.70, .02], .016, chrome, 5); [-.8, -.4, 0].forEach(function (z) { m.bar([s * .52, 1.55, z], [s * .52, 1.70, z], .013, chrome, 5); }); });
      [-.85, -.56, -.27, .02].forEach(function (z) { m.bar([-.52, 1.70, z], [.52, 1.70, z], .013, chrome, 5); });
      var t = [0, 404, 256, 104], q = function (u, v) { return cellUV(t, u, v); };
      m.quad([-.30, 1.60, .10], [.30, 1.60, .10], [.27, 1.80, .13], [-.27, 1.80, .13], [0, .1, -1], white, 1, [q(0, 0), q(1, 0), q(1, 1), q(0, 1)]);
      m.quad([.30, 1.60, .30], [-.30, 1.60, .30], [-.27, 1.80, .27], [.27, 1.80, .27], [0, .1, 1], white, 1, [q(0, 0), q(1, 0), q(1, 1), q(0, 1)]);
      m.quad([-.27, 1.80, .13], [.27, 1.80, .13], [.27, 1.80, .27], [-.27, 1.80, .27], [0, 1, 0], [.9, .75, .3], 0);
      [-1, 1].forEach(function (s) { m.quad([s * .30, 1.60, .10], [s * .30, 1.60, .30], [s * .27, 1.80, .27], [s * .27, 1.80, .13], [s, 0, 0], [.9, .75, .3], 0); m.box(s * .86 - .06, s * .86 + .06, 1.02, 1.13, .62, .68, chrome, 5); });
    } else if (kind === 'hatch') {
      loft([[-1.85, .60, .36, .82, 3.5], [-1.78, .74, .28, .95, 4.5], [-1.3, .79, .25, .98, 5], [.6, .79, .25, .96, 5], [1.3, .77, .26, .84, 4.5], [1.75, .68, .30, .72, 3.6], [1.85, .52, .36, .62, 3]], 24);
      loft([[-1.80, .64, .92, 1.0, 3.4], [-1.62, .68, .92, 1.34, 3.4], [-1.2, .70, .92, 1.47, 3.6], [-.2, .70, .92, 1.50, 3.6], [.35, .68, .92, 1.38, 3.4], [1.1, .64, .9, .93, 3.2]], 20, true);
      [-1, 1].forEach(function (s) { wheel(s * .68, 1.15, .29, .09); wheel(s * .68, -1.2, .29, .09); });
    } else if (kind === 'auto') {
      loft([[-1.3, .55, .35, 1.0, 4], [-1.2, .63, .28, 1.05, 5], [0, .64, .28, .9, 5], [.6, .5, .3, .92, 4], [1.05, .34, .4, .95, 3.4], [1.2, .2, .5, .85, 3]], 20);
      loft([[-1.3, .54, .95, 1.55, 4], [-1.15, .61, .9, 1.72, 4.5], [.1, .61, .9, 1.74, 4.5], [.55, .53, .9, 1.6, 4], [.85, .42, .9, 1.05, 3.6]], 20, true);
      [-1, 1].forEach(function (s) { wheel(s * .54, -.85, .22, .06); }); wheel(0, 1.0, .22, .05);
    } else {
      var w = W / 2, h = H, l = L / 2, y0 = kind === 'tram' ? .42 : .38;
      loft([[-l, w * .90, y0 + .1, h * .95, 9], [-l + .12, w * .985, y0, h * .985, 12], [-l + .5, w, y0, h, 14], [0, w, y0, h, 14], [l - .6, w, y0, h, 14], [l - .12, w * .97, y0, h * .97, 11], [l, w * .86, y0 + .1, h * .90, 8]], 32);
      if (kind === 'tram') { m.box(-w * .7, w * .7, h, h + .16, -l * .8, l * .8, [.55, .56, .6], 0); m.bar([0, h + .1, -1], [0, 6.05, -3.4], .03, [.35, .35, .38], 0); }
      else {
        [-1, 1].forEach(function (s) { wheel(s * (w - .13), l - 1.6, .45, .13); wheel(s * (w - .13), -l + 1.9, .45, .13); });
        // Luggage on the roof, tied down.
        [[-.5, -l * .3, .8, .35, '#a33'], [.35, -l * .45, .6, .5, '#355'], [.1, l * .1, .9, .3, '#764']].forEach(function (b) { m.box(b[0] - b[2] / 2, b[0] + b[2] / 2, h, h + b[3], b[1], b[1] + .9, b[4] === '#a33' ? [.55, .2, .2] : b[4] === '#355' ? [.2, .33, .35] : [.45, .38, .22], 0); });
      }
    }
    return m;
  }

  function paintCars(make) {
    var A = make(TW, TH), M = make(TW, TH), a = A.getContext('2d'), k = M.getContext('2d');
    a.fillStyle = '#fff'; a.fillRect(0, 0, TW, TH); k.fillStyle = '#000'; k.fillRect(0, 0, TW, TH);
    // Work in metres inside a cell: x from the cell's left, y up from the ground.
    function cell(r, w, h, fn) {
      [a, k].forEach(function (c) { c.save(); c.beginPath(); c.rect(r[0], r[1], r[2], r[3]); c.clip(); c.translate(r[0] + 2, r[1] + r[3] - 2); c.scale((r[2] - 4) / w, -(r[3] - 4) / h); });
      fn(); a.restore(); k.restore();
    }
    var MASK = { p: '#000', g: '#f00', l: '#0f0', c: '#00f' };   // paint, glass, light, chrome
    function shape(col, mask, path) { a.fillStyle = col; k.fillStyle = MASK[mask || 'p']; [a, k].forEach(function (c) { c.beginPath(); path(c); c.fill(); }); }
    function rr(x, y, w, h, r, col, mask) { shape(col, mask, function (c) { c.roundRect(x, y, w, h, r); }); }
    function disc(x, y, r, col, mask) { shape(col, mask, function (c) { c.arc(x, y, r, 0, 7); }); }
    function line(x0, y0, x1, y1, w, col) { a.strokeStyle = col; a.lineWidth = w; a.beginPath(); a.moveTo(x0, y0); a.lineTo(x1, y1); a.stroke(); }
    function text(s, x, y, size, col, max) { a.save(); a.translate(x, y); a.scale(1, -1); a.fillStyle = col; a.font = '800 100px "LF Text",sans-serif'; a.textAlign = 'center'; a.textBaseline = 'middle'; var z = size / 100, w = a.measureText(s).width * z; if (max && w > max) a.scale(max / w, 1); a.scale(z, z); a.fillText(s, 0, 6); a.restore(); }
    var GL = '#0b1016', TAIL = '#ff1a22', HEADL = '#fff2cf', AMB = '#ff8a14', CH = '#dfe3e8';

    var C = CARS.amby, Z = function (z) { return z + 2.15; };
    cell(C.side, 4.3, C.h, function () {
      rr(0, 0, 4.3, C.h, 0, '#fff');
      // The blue line down the side and the door shuts.
      shape('#1b4fa8', 'p', function (c) { c.rect(.25, .60, 3.75, .075); });
      [[.62], [-.18], [-.98]].forEach(function (d) { line(Z(d[0]), .36, Z(d[0]), 1.0, .014, 'rgba(40,20,0,.75)'); }); line(Z(-1), .37, Z(.62), .37, .02, 'rgba(40,20,0,.6)');
      [[.02], [-.78]].forEach(function (d) { rr(Z(d[0]) - .02, .83, .16, .035, .015, CH, 'c'); });
      // Wheel arches.
      [1.28, -1.22].forEach(function (z) { disc(Z(z), .33, .40, '#0a0908'); }); line(Z(-1), .985, Z(1), .985, .03, '#c9ccd0'); 
      // Windows: front quarter light, doors, rear quarter.
      shape(GL, 'g', function (c) { c.moveTo(Z(.60), 1.05); c.lineTo(Z(.02), 1.05); c.lineTo(Z(.02), 1.45); c.lineTo(Z(.22), 1.45); c.quadraticCurveTo(Z(.42), 1.33, Z(.60), 1.05); });
      rr(Z(-.68), 1.05, .62, .41, .07, GL, 'g'); shape(GL, 'g', function (c) { c.moveTo(Z(-.76), 1.05); c.lineTo(Z(-.76), 1.42); c.quadraticCurveTo(Z(-1.02), 1.34, Z(-1.12), 1.05); });
    });
    function plate(x, y, w, h, s) { rr(x - w / 2, y, w, h, .015, '#f2b705'); text(s, x, y + h / 2, h * .82, '#15110a', w * .9); }
    cell(C.back, C.w, C.h, function () {
      var c0 = C.w / 2; rr(0, 0, C.w, C.h, 0, '#fff');
      shape(GL, 'g', function (c) { c.moveTo(c0 - .50, 1.12); c.quadraticCurveTo(c0, 1.07, c0 + .50, 1.12); c.quadraticCurveTo(c0 + .50, 1.40, c0 + .38, 1.44); c.quadraticCurveTo(c0, 1.49, c0 - .38, 1.44); c.quadraticCurveTo(c0 - .50, 1.40, c0 - .50, 1.12); });
      a.strokeStyle = '#d5d8dc'; a.lineWidth = .02; a.stroke();
      // Boot lid, its handle, and the words every Calcutta taxi carries.
      a.strokeStyle = 'rgba(50,25,0,.8)'; a.lineWidth = .016; a.beginPath(); a.moveTo(c0 - .46, .55); a.quadraticCurveTo(c0 - .50, .92, c0 - .40, .99); a.lineTo(c0 + .40, .99); a.quadraticCurveTo(c0 + .50, .92, c0 + .46, .55); a.closePath(); a.stroke();
      text('NO REFUSAL', c0, .865, .125, '#1b3f94', .74); rr(c0 - .10, .755, .20, .035, .015, CH, 'c'); plate(c0, .565, .50, .125, 'WB 04 1962');
      [-1, 1].forEach(function (s) { var x = c0 + s * .665; rr(x - .062, .56, .124, .245, .055, CH, 'c'); rr(x - .046, .575, .092, .125, .03, TAIL, 'l'); rr(x - .046, .71, .092, .08, .03, AMB, 'l'); });
      shape('#1b4fa8', 'p', function (c) { c.rect(0, .60, .10, .075); c.rect(C.w - .10, .60, .10, .075); }); rr(0, 0, C.w, .33, 0, '#1c1712');
    });
    cell(C.front, C.w, C.h, function () {
      var c0 = C.w / 2; rr(0, 0, C.w, C.h, 0, '#fff');
      shape(GL, 'g', function (c) { c.moveTo(c0 - .60, 1.08); c.lineTo(c0 + .60, 1.08); c.quadraticCurveTo(c0 + .52, 1.44, c0 + .42, 1.47); c.quadraticCurveTo(c0, 1.52, c0 - .42, 1.47); c.quadraticCurveTo(c0 - .52, 1.44, c0 - .60, 1.08); });
      rr(c0 - .36, .50, .72, .27, .06, CH, 'c'); for (var i = 0; i < 9; i++) rr(c0 - .31 + i * .072, .53, .042, .21, .01, '#0b0b0d');
      [-1, 1].forEach(function (s) { disc(c0 + s * .63, .74, .125, CH, 'c'); disc(c0 + s * .63, .74, .10, HEADL, 'l'); disc(c0 + s * .63, .53, .045, AMB, 'l'); });
      plate(c0, .36, .46, .12, 'WB 04 1962'); rr(0, 0, C.w, .32, 0, '#1c1712');
    });
    cell([0, 404, 256, 104], 1, .4, function () { rr(0, 0, 1, .4, 0, '#b8862c', 'l'); text('TAXI', .5, .2, .36, '#1a0f05'); k.fillStyle = '#0f0'; });

    C = CARS.hatch; cell(C.side, C.l, C.h, function () {
      rr(0, 0, C.l, C.h, 0, '#fff'); [1.15, -1.2].forEach(function (z) { disc(z + 1.85, .29, .36, '#0a0908'); }); line(1.75, .3, 1.75, .95, .015, 'rgba(0,0,0,.6)'); line(.85, .3, .85, .95, .015, 'rgba(0,0,0,.6)'); line(2.65, .3, 2.65, .95, .015, 'rgba(0,0,0,.6)');
      rr(.42, .99, 1.28, .37, .07, GL, 'g'); shape(GL, 'g', function (c) { c.moveTo(1.8, .99); c.lineTo(2.75, .99); c.quadraticCurveTo(2.4, 1.32, 2.15, 1.36); c.lineTo(1.8, 1.36); });
    });
    cell(C.back, C.w, C.h, function () { rr(0, 0, C.w, C.h, 0, '#fff'); rr(.22, 1.0, 1.18, .36, .1, GL, 'g'); rr(.08, .66, .22, .28, .05, TAIL, 'l'); rr(1.32, .66, .22, .28, .05, TAIL, 'l'); rr(.5, .5, .62, .13, .01, '#f4f4f0'); text('WB 02', .81, .565, .11, '#111'); rr(0, 0, C.w, .40, 0, '#15151a'); });
    cell(C.front, C.w, C.h, function () { rr(0, 0, C.w, C.h, 0, '#fff'); rr(.16, .92, 1.3, .44, .12, GL, 'g'); rr(.10, .54, .32, .15, .05, HEADL, 'l'); rr(1.2, .54, .32, .15, .05, HEADL, 'l'); rr(.5, .46, .62, .12, .03, '#101014'); });

    C = CARS.auto; cell(C.side, C.l, C.h, function () { rr(0, 0, C.l, C.h, 0, '#0c7a45'); rr(0, .72, C.l, .20, 0, '#f3b515'); rr(0, 1.28, C.l, .6, 0, '#17171a'); rr(.9, .93, .95, .5, .06, '#08090b', 'g'); rr(.25, .98, .5, .32, .05, '#17171a'); rr(1.92, .95, .35, .35, .05, GL, 'g'); });
    cell(C.back, C.w, C.h, function () { rr(0, 0, C.w, C.h, 0, '#0c7a45'); rr(0, .95, C.w, 1, 0, '#17171a'); rr(.35, 1.1, .6, .28, .06, GL, 'g'); rr(.12, .62, .16, .16, .04, TAIL, 'l'); rr(1.02, .62, .16, .16, .04, TAIL, 'l'); rr(.38, .42, .54, .13, .01, '#f2b705'); text('WB 04', .65, .487, .11, '#111'); text('OK TATA', .65, .72, .17, '#ffe08a', .66); });
    cell(C.front, C.w, C.h, function () { rr(0, 0, C.w, C.h, 0, '#0c7a45'); rr(.2, 1.0, .9, .52, .1, GL, 'g'); disc(.65, .72, .13, HEADL, 'l'); rr(0, 1.56, C.w, .3, 0, '#17171a'); });

    // Buses: a lit saloon behind barred windows, and a painted tail.
    function saloon(C, base, band, glow, belt) {
      cell(C.side, C.l, C.h, function () {
        rr(0, 0, C.l, C.h, 0, base); rr(0, belt - .42, C.l, .26, 0, band); rr(0, 0, C.l, .5, 0, '#121216'); [C.l / 2 + C.l / 2 - 1.6, 1.9].forEach(function (z) { if (C !== CARS.tram) disc(z, .45, .56, '#08080a'); });
        for (var x = .35; x < C.l - .9; x += .88) { rr(x, belt, .74, C.h * .30, .05, glow, 'l'); a.fillStyle = 'rgba(30,12,8,.88)'; if ((x * 10 | 0) % 3) { a.beginPath(); a.arc(x + .3, belt + .2, .15, 0, 7); a.fill(); a.fillRect(x + .12, belt, .36, .14); } line(x, belt + .30, x + .74, belt + .30, .03, '#1a1410'); line(x, belt + .55, x + .74, belt + .55, .03, '#1a1410'); }
      });
    }
    saloon(CARS.bus, '#17489c', '#f3b515', '#7d5a30', 1.65); saloon(CARS.mini, '#7a1626', '#f0b429', '#80582c', 1.45); saloon(CARS.tram, '#e9e3d0', '#1b57ad', '#8a6433', 1.7);
    function tail(C, base, band, l1, l2) {
      cell(C.back, C.w, C.h, function () {
        var w = C.w, h = C.h, c0 = w / 2; rr(0, 0, w, h, 0, base); rr(w * .14, h * .56, w * .72, h * .27, .08, GL, 'g'); rr(0, h * .86, w, h * .1, 0, band); text(l1, c0, h * .91, h * .075, '#160d0a', w * .8);
        // Hand-painted panel: a border, two lotuses and the lettering.
        rr(w * .12, h * .27, w * .76, h * .24, .06, band); rr(w * .15, h * .285, w * .70, h * .21, .05, base === '#e9e3d0' ? '#1b57ad' : '#0c0f1d'); text(l2, c0, h * .39, h * .085, '#ffe9a8', w * .42);
        [-1, 1].forEach(function (s) { for (var i = 0; i < 5; i++) { var an = (i - 2) * .5; shape(i % 2 ? '#ff5d73' : '#ffd0c4', 'p', function (c) { c.ellipse(c0 + s * w * .27 + Math.sin(an) * .10, h * .365 + Math.cos(an) * .10, .045, .11, -an, 0, 7); }); } });
        rr(w * .05, h * .20, .20, .16, .03, TAIL, 'l'); rr(w * .95 - .20, h * .20, .20, .16, .03, TAIL, 'l'); rr(w * .30, h * .175, w * .40, .17, .01, '#f2b705'); text('WB 11 B', c0, h * .175 + .085, .14, '#111'); rr(0, 0, w, h * .15, 0, '#0d0d10');
      });
    }
    tail(CARS.bus, '#17489c', '#f3b515', 'KEEP DISTANCE', 'HORN PLEASE'); tail(CARS.mini, '#7a1626', '#f0b429', 'BLOW HORN', 'BYE BYE'); tail(CARS.tram, '#e9e3d0', '#f0b429', 'CTC 208', 'LAST TRAM');
    function nose(C, base, band, dest) {
      cell(C.front, C.w, C.h, function () {
        var w = C.w, h = C.h; rr(0, 0, w, h, 0, base); rr(w * .08, h * .50, w * .84, h * .30, .08, GL, 'g'); rr(w * .16, h * .83, w * .68, h * .11, .03, '#ffb52e', 'l'); text(dest, w / 2, h * .885, h * .085, '#1a0b00', w * .62); rr(0, h * .40, w, h * .06, 0, band);
        if (C === CARS.tram) disc(w / 2, h * .28, .17, HEADL, 'l'); else [-1, 1].forEach(function (s) { disc(w / 2 + s * w * .36, h * .26, .15, HEADL, 'l'); }); rr(0, 0, w, h * .13, 0, '#0d0d10');
      });
    }
    nose(CARS.bus, '#17489c', '#f3b515', 'HOWRAH STN'); nose(CARS.mini, '#7a1626', '#f0b429', 'BBD BAGH'); nose(CARS.tram, '#e9e3d0', '#1b57ad', 'SHYAMBAZAR');
    return [A, M];
  }

  var SV = 128 / 1024, SH = 384 / 1024;
  function signUV(i) {   // 0-7 upright, 8-13 boards, 14-17 squares
    var e = 3 / 1024, x, y, w, h;
    if (i < 8) { x = i * SV; y = 0; w = SV; h = SH; } else if (i < 14) { x = (i % 2) * .5; y = SH + ((i - 8) >> 1) * .125; w = .5; h = .125; } else { x = (i - 14) * .25; y = .75; w = .25; h = .25; }
    return [[x + e, y + h - e], [x + w - e, y + h - e], [x + w - e, y + e], [x + e, y + e]];
  }
  // Light each sign throws, for the halo sprite in front of it.
  var SIGNC = [RED, YEL, GRN, [.7, .9, 1], BLU, RED, YEL, BLU, [1, .8, .5], RED, GRN, BLU, YEL, [.7, .85, 1], RED, [.2, .7, .8], [1, .9, .7], GRN];


  // The Victoria Memorial, floodlit across the Maidan.
  function memorial() {
    var m = new Mesh(), w = [.93, .90, .84], d = [.30, .28, .27], i, j;
    m.box(-34, 34, 0, 13, -16, 16, w, 9); m.box(-36, 36, 0, 3, -18, 18, w, 9); m.box(-13, 13, 13, 19, -13, 13, w, 9); m.box(-9, 9, 0, 19, -19.5, -16, w, 9); m.box(-4, 4, 0, 13, -19.8, -19.4, d, 9);
    for (i = -31; i <= 31; i += 5.2) if (Math.abs(i) > 9.5) { m.box(i - 1.3, i + 1.3, 3.6, 10.5, -16.25, -16, d, 9); } for (j = -12; j <= 12; j += 6) [-1, 1].forEach(function (s) { m.box(s * 34 - .2, s * 34 + .2, 3.6, 10.5, j - 1.4, j + 1.4, d, 9); });
    var dome = [[10.5, 19], [10.5, 26], [11.3, 26], [11.3, 27], [10.2, 27.3]]; for (i = 1; i <= 10; i++) dome.push([10.2 * Math.cos(i / 10 * 1.45), 27.3 + 11.5 * Math.sin(i / 10 * 1.45)]); dome.push([1.9, 39], [1.9, 42.5], [2.4, 42.6], [0, 45.4]); m.lathe(0, 0, dome, 26, w, 9); for (i = 0; i < 14; i++) { var a = i / 14 * 6.283; m.box(Math.cos(a) * 10.6 - .7, Math.cos(a) * 10.6 + .7, 20.3, 24.8, Math.sin(a) * 10.6 - .7, Math.sin(a) * 10.6 + .7, d, 9); }
    [[-30, -12], [30, -12], [-30, 12], [30, 12]].forEach(function (p) { m.lathe(p[0], p[1], [[4.2, 13], [4.2, 18], [4.6, 18.2], [3.9, 19], [3.3, 21], [1.9, 23], [.4, 24], [.2, 26], [0, 26.2]], 16, w, 9); }); m.bulb(0, 46.4, 0, 2, [1, .95, .8], 1.5);
    for (i = -34; i <= 34; i += 8.5) m.bulb(i, 1.2, -20, 2.6, [1, .92, .75], .9); return m;
  }

  // Building fronts and the festival gate of lights, as GLSL. Need uNoise and uTime.
  var GLSL = [
    'float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}',
    'vec3 hue(float i){i=mod(floor(i),4.);return i<1.?vec3(1.,.20,.30):i<2.?vec3(1.,.62,.12):i<3.?vec3(.10,.90,.50):vec3(.22,.48,1.);}',
    'vec3 front(vec2 u,vec3 base,float seed,vec3 n,out vec3 em){em=vec3(0.);float fl=floor((u.y-4.2)/3.5),by=fract((u.y-4.2)/3.5),bx=fract(u.x/2.7),col=floor(u.x/2.7);',
    '  float fw=clamp(fwidth(u.x)*1.6,0.,1.);float grime=texture(uNoise,u*vec2(.031,.047)).r;vec3 a=base*(.62+.6*grime);',
    '  if(u.y<4.2){float shop=floor(u.x/5.4),sx=fract(u.x/5.4);float r=h1(vec2(shop+seed*91.,3.));float in_=step(.05,sx)*step(sx,.95)*step(.35,u.y)*step(u.y,3.2);',
    '    if(r>.46){vec3 w=r>.86?vec3(.62,.86,1.):r>.72?vec3(1.,.9,.7):vec3(1.,.66,.3);float t=texture(uNoise,vec2(u.x*.11+seed,u.y*.10)).g;',
    '      vec3 goods=mix(mix(hue(floor(u.x*3.4)+floor(u.y*1.7)*3.+seed*40.),vec3(1.,.8,.6),.45)*step(.14,fract(u.y*1.7)),vec3(.55,.42,.32),fw);float post=1.-.85*smoothstep(.035,.02,abs(abs(sx-.5)-.17))*(1.-fw);float lampy=exp(-pow((u.y-2.75)*1.5,2.));float who=step(length(vec2((fract(u.x/2.7+r*5.)-.5)*2.7,(u.y-1.55)*.9)),.24)+step(abs(fract(u.x/2.7+r*5.)-.5)*2.7,.30)*step(u.y,1.35);em=in_*w*post*mix(goods*(.10+.34*t),vec3(1.),.10+.62*lampy)*.62*(1.-.86*min(who,1.)*step(.78,fract(r*17.)));a*=1.-in_*.85;}',
    '    else{float rib=.6+.4*sin(u.y*42.);a=mix(a,mix(vec3(.12,.17,.2),hue(shop+seed*9.)*.22,.5)*mix(rib,.6,fw),in_);}',
    '    return a;}',
    '  float r=h1(vec2(col+floor(seed*255.)*7.,fl+11.));float top=.80-.16*pow(abs(bx-.5)*3.2,2.)*step(.5,fract(seed*13.));float win=smoothstep(.27,.29,bx)*smoothstep(.73,.71,bx)*smoothstep(.16,.18,by)*smoothstep(top,top-.02,by);',
    '  float fr=smoothstep(.22,.24,bx)*smoothstep(.78,.76,bx)*smoothstep(.12,.14,by)*smoothstep(top+.05,top+.03,by);float sh=smoothstep(.07,.09,bx)*smoothstep(.93,.91,bx)*smoothstep(.16,.18,by)*smoothstep(.79,.77,by);',
    '  vec3 shut=(fract(seed*7.)>.5?vec3(.05,.24,.17):vec3(.10,.17,.30))*(.7+.3*sin(by*150.)*(1.-fw));a=mix(a,shut,sh*(1.-fr)*step(.3,h1(vec2(col,fl+seed*50.))));a=mix(a,a*1.5+.02,fr);a=mix(a,vec3(.012,.016,.022),win);',
    '  if(r>.66){vec3 w=r>.93?vec3(.55,.85,1.):r>.89?vec3(.4,1.,.62):vec3(1.,.62,.26);float cur=.55+.45*texture(uNoise,vec2(bx*.6+r*9.,by*.2)).r;float bar=1.-.55*step(.47,bx)*step(bx,.53)*(1.-fw);em=win*w*cur*bar*(.18+.55*fract(r*31.));}',
    '  a*=1.-.35*smoothstep(.06,.0,abs(by-.02));return a;}',
    // The gate of lights at every stop, after Chandannagar's festival panels.
    'vec3 gate(vec2 u,out float keep){vec2 q=vec2(abs(u.x),u.y);float in_=length(vec2(q.x/8.1,max(q.y-3.6,0.)/5.0));float crown=11.6+2.6*exp(-q.x*q.x*.10)-q.x*q.x*.022+.35*abs(sin(q.x*1.57));keep=step(1.,in_)*step(q.y,crown)*step(q.x,10.4);if(q.y<3.6)keep=step(8.1,q.x)*step(q.x,10.4);',
    '  float px=fwidth(u.x),cell=.2;vec2 g=(floor(u/cell)+.5)*cell,d=(u-g)/cell;float bulb=smoothstep(.46,.18,length(d));float lod=smoothstep(.05,.14,px);bulb=mix(bulb,.36,lod);vec2 c=g-vec2(0.,8.9);c.x=abs(c.x);float r=length(c),an=atan(c.y,c.x);',
    '  float fan=floor(r*.62-uTime*1.3+.9*abs(sin(an*5.)));float edge=floor((g.y+abs(g.x))*.5-uTime*2.);float i=r<5.4&&u.y>4.2?fan:edge;float tw=.55+.45*sin(uTime*9.+dot(floor(g/cell),vec2(1.7,2.9)));',
    '  vec3 k=hue(i);k=k*k*(.75+.25*k);k*=(.55+.6*pow(.5+.5*cos(r*3.6-uTime*6.),2.))*(.6+.4*tw);if(r<1.25)k=vec3(1.,.86,.55)*(.8+.5*tw);return k*bulb*1.35+vec3(.006,.005,.01);}'].join('\n');

  return { GLSL: GLSL, Mesh: Mesh, CARS: CARS, carMesh: carMesh, paintCars: paintCars, signUV: signUV, SIGNC: SIGNC, memorial: memorial, HUES: HUES };
})();
