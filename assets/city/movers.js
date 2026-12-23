/* Everything that moves: the taxi, traffic, trams, people, dogs and kites.
   Bodies are lofted: a rounded section swept from tail to nose. Livery,
   windows and lamps are painted flat (_art/paint.html) and laid on from the
   side, the back or the front, whichever way a face points.
   Here x is to the right, y up and z forward. */
(function (root) {
  'use strict';
  var S = root.Shapes || (typeof require !== 'undefined' ? require('./shapes.js') : null), cross = S.cross, unit = S.unit, W1 = [1, 1, 1];
  var TAU = Math.PI * 2, CHROME = [.60, .60, .62], RUBBER = [.022, .022, .024], BLACK = [.012, .012, .014], SEAT = [.16, .035, .03], TRIM = [.10, .085, .065], SKIN = [.30, .15, .075], HAIR = [.012, .010, .010];

  // Where each livery sits on the paint sheet, 2048 x 2048: [x, y, w, h].
  var SIZE = 2048, CELLS = {
    amby: { w: 1.72, h: 1.66, l: 4.32, side: [0, 0, 1536, 594], back: [0, 598, 640, 618], front: [644, 598, 640, 618] },
    hatch: { w: 1.64, h: 1.5, l: 3.75, side: [1288, 598, 756, 306], back: [1536, 240, 252, 234], front: [1792, 240, 252, 234] },
    auto: { w: 1.3, h: 1.76, l: 2.7, side: [1288, 908, 440, 285], back: [1732, 908, 156, 210], front: [1890, 908, 156, 210] },
    bus: { w: 2.45, h: 3.15, l: 8.8, side: [0, 1220, 1024, 369], back: [1392, 1594, 230, 297], front: [1626, 1594, 230, 297] },
    mini: { w: 2.2, h: 2.8, l: 6.6, side: [1028, 1220, 888, 370], back: [0, 1825, 178, 222], front: [182, 1825, 178, 222] },
    tram: { w: 2.3, h: 3.4, l: 11.6, side: [0, 1594, 900, 227], back: [904, 1594, 240, 355], front: [1148, 1594, 240, 355] },
    sign: [1536, 0, 512, 160], plate: [1536, 164, 252, 72], nose: [1792, 164, 252, 72], kite: [364, 1825, 222, 222], gold: [1920, 1220, 60, 60],
    w1: [1536, 478, 250, 56], w2: [1790, 478, 250, 56], w3: [1536, 538, 56, 56], w4: [1392, 1895, 464, 46], w5: [1392, 1945, 464, 46], w6: [590, 1825, 310, 44], w7: [590, 1875, 155, 44], w8: [750, 1875, 74, 44]
  };
  function spot(r, u, v) { return [(r[0] + 2 + u * (r[2] - 4)) / SIZE, (r[1] + 2 + (1 - v) * (r[3] - 4)) / SIZE]; }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function mesh() { var m = new S.Mesh(2048); m.tx = 1; m.tz = 0; m.nx = 0; m.nz = 1; return m; }
  function put(m, p, n, t, ao) { m.v(p[0], p[1], p[2], n[0], n[1], n[2], t[0], t[1], ao); }

  /* ---------- lofting ----------
     A station is [z, half width, bottom, top, squareness, sideways]. */
  function smooth(st, k) {   // extra stations between the given ones, on a curve through them
    var out = []; for (var i = 0; i + 1 < st.length; i++) { var a = st[Math.max(0, i - 1)], b = st[i], c = st[i + 1], d = st[Math.min(st.length - 1, i + 2)]; for (var j = 0; j < k; j++) { var t = j / k; out.push([0, 1, 2, 3, 4, 5].map(function (q) { var A = a[q] || 0, B = b[q] || 0, C = c[q] || 0, D = d[q] || 0; if (q === 0) return B + (C - B) * t; var v = .5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t), lo = Math.min(B, C), hi = Math.max(B, C), e = (hi - lo) * .12; return Math.max(lo - e, Math.min(hi + e, v)); })); } } out.push(st[st.length - 1].concat([0]).slice(0, 6)); return out;
  }
  function loft(m, K, st, seg, half) {
    var plain = spot(K.side, .5, .05), rings = st.map(function (s) { var r = [], e = 2 / (s[4] || 4); for (var i = 0; i <= seg; i++) { var a = (half ? Math.PI : Math.PI * 2) * i / seg, c = Math.cos(a), t = Math.sin(a), x = Math.sign(c) * Math.pow(Math.abs(c), e), y = Math.sign(t) * Math.pow(Math.abs(t), e); r.push([(s[5] || 0) + x * s[1], half ? s[2] + y * (s[3] - s[2]) : (s[2] + s[3]) / 2 + y * (s[3] - s[2]) / 2, s[0]]); } return r; });
    var nor = rings.map(function (r, i) { return r.map(function (p, j) { var a = rings[Math.max(0, i - 1)][j], b = rings[Math.min(rings.length - 1, i + 1)][j], c = r[half ? Math.max(0, j - 1) : (j + seg - 1) % seg], d = r[half ? Math.min(seg, j + 1) : (j + 1) % seg], n = unit(cross([d[0] - c[0], d[1] - c[1], d[2] - c[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]])); return n[0] * (p[0] - (st[i][5] || 0)) + n[1] * (p[1] - (st[i][2] + st[i][3]) / 2 + (half ? .4 : 0)) < 0 ? [-n[0], -n[1], -n[2]] : n; }); });
    function pick(n) { var az = Math.abs(n[2]), ax = Math.abs(n[0]); if (az > .40 && az >= ax * .8) return n[2] < 0 ? 1 : 2; return ax > .36 ? 3 : 0; }
    function lay(k, p) { return k === 1 ? spot(K.back, cl(p[0] / K.w + .5), cl(p[1] / K.h)) : k === 2 ? spot(K.front, cl(.5 - p[0] / K.w), cl(p[1] / K.h)) : k === 3 ? spot(K.side, cl(p[2] / K.l + .5), cl(p[1] / K.h)) : plain; }
    m.col(W1, 1, 1);
    for (var i = 0; i + 1 < rings.length; i++) for (var j = 0; j < seg; j++) {
      var q = [rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]], n = [nor[i][j], nor[i][j + 1], nor[i + 1][j + 1], nor[i + 1][j]], k = pick(unit([n[0][0] + n[1][0] + n[2][0] + n[3][0], n[0][1] + n[1][1] + n[2][1] + n[3][1], n[0][2] + n[1][2] + n[2][2] + n[3][2]]));
      for (var c = 0; c < 4; c++) put(m, q[c], n[c], lay(k, q[c]), .55 + .45 * cl((q[c][1] - .2) / .45));
    }
    if (!half) [0, rings.length - 1].forEach(function (e) { var r = rings[e], z = e ? 1 : -1, N = [0, 0, z], o = [st[e][5] || 0, (st[e][2] + st[e][3]) / 2, st[e][0]]; for (var j = 0; j < seg; j += 2) { var l = [o, r[j], r[j + 1], r[(j + 2) % seg]]; l.forEach(function (p) { put(m, p, N, lay(e ? 2 : 1, p), .9); }); } });
  }
  // A tube along any axis, for bumpers and pipes.
  function tube(m, a, b, r, ry, seg) {
    var d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), p = unit(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), q = cross(p, d); seg = seg || 8; for (var i = 0; i < seg; i++) { var pts = [i, i + 1].map(function (k) { var t = k / seg * 6.28319, c = Math.cos(t), s = Math.sin(t); return { o: [0, 1, 2].map(function (x) { return p[x] * c * r + q[x] * s * (ry || r); }), n: [0, 1, 2].map(function (x) { return p[x] * c + q[x] * s; }) }; }); [[a, 0], [b, 0], [b, 1], [a, 1]].forEach(function (k) { var u = pts[k[1]]; put(m, [k[0][0] + u.o[0], k[0][1] + u.o[1], k[0][2] + u.o[2]], u.n, [0, 0], 1); }); }
  }
  // Round things on a sideways axle. prof: [along the axle, radius].
  function wheel(m, x, z, r, w, steer, seg, lite) {
    var B = function (v) { return Math.round(v) + .2; }, bx = B((x + 2) / 4 * 255), by = B(r / 2 * 255), bz = B((z + 10) / 20 * 255), X = Math.floor(bx) / 255 * 4 - 2, Y = Math.floor(by) / 255 * 2, Z = Math.floor(bz) / 255 * 20 - 10, s = x < 0 ? -1 : 1;
    m.ext(bx / 255, by / 255, bz / 255, steer ? .7 : 1);
    function spin(prof, c, mat) { m.col(c, 1, mat); for (var i = 0; i + 1 < prof.length; i++) { var p = prof[i], q = prof[i + 1], nx = p[1] - q[1], nr = q[0] - p[0], l = Math.hypot(nx, nr) || 1; nx = nx / l; nr = nr / l; for (var j = 0; j < seg; j++) [[p, j], [p, j + 1], [q, j + 1], [q, j]].forEach(function (k) { var a = k[1] / seg * 6.28319; put(m, [X + s * k[0][0], Y + Math.cos(a) * k[0][1], Z + Math.sin(a) * k[0][1]], [s * nx, Math.cos(a) * nr, Math.sin(a) * nr], [0, 0], 1); }); } }
    spin(lite ? [[-w, r * .5], [-w, r], [w, r], [w, r * .62]] : [[-w, r * .5], [-w, r * .92], [-w * .7, r], [w * .7, r], [w, r * .92], [w * 1.02, r * .64], [w * .7, r * .62]], RUBBER, 0);
    if (lite) spin([[w * .9, r * .64], [w * 1.05, .001]], [.42, .42, .44], 2);
    else { spin([[w * .7, r * .63], [w * .95, r * .60], [w * .72, r * .40]], [.55, .50, .36], 0); spin([[w * .74, r * .42], [w * 1.12, r * .34], [w * 1.42, r * .16], [w * 1.5, .001]], CHROME, 2); [0, 1, 2, 3, 4].forEach(function (i) { var a = i * 1.25664; m.col([.03, .03, .03], 1, 0); var y = Y + Math.cos(a) * r * .5, zz = Z + Math.sin(a) * r * .5; m.box(X + s * w * .7 - .01, X + s * w * .84 + .01, y - .012, y + .012, zz - .012, zz + .012); }); }
    m.ext(0, 0, 0, 0);
  }
  // Words on both flanks, following the curve of the body. st: its stations, or a number for a flat side.
  function words(m, cell, st, z, y, w, h) {
    function out(Z, Y) { if (st.length === undefined) return st; for (var i = 0; i + 2 < st.length && st[i + 1][0] < Z; i++); var a = st[i], b = st[i + 1], t = cl((Z - a[0]) / (b[0] - a[0])), g = function (q) { return a[q] + (b[q] - a[q]) * t; }, v = Math.abs((Y - (g(2) + g(3)) / 2) / ((g(3) - g(2)) / 2)); return g(1) * Math.pow(Math.max(0, 1 - Math.pow(v, g(4))), 1 / g(4)); }
    m.col(W1, 1, 1); [-1, 1].forEach(function (s) { for (var i = 0; i < 6; i++) for (var j = 0; j < 2; j++) [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].forEach(function (q) { var u = q[0] / 6, v = q[1] / 2, Z = z + (u - .5) * w * s, Y = y + (v - .5) * h, e = out(Z, Y), n = unit([s, (e - out(Z, Y + .02)) / .02, 0]); put(m, [s * (e + .005), Y, Z], n, spot(cell, u, v), 1); }); });
  }
  function painted(m, cell, a, b, c, d, n) { m.col(W1, 1, 1); [[a, 0, 0], [b, 1, 0], [c, 1, 1], [d, 0, 1]].forEach(function (q) { put(m, q[0], n, spot(cell, q[1], q[2]), 1); }); }

  /* ---------- the Ambassador ---------- */
  function amby(fine, far) {
    var K = CELLS.amby, m = mesh(), k = fine ? 4 : far ? 1 : 2, sg = fine ? 44 : far ? 14 : 24;
    var body = smooth([[-2.13, .46, .47, .72, 2.8], [-2.10, .62, .40, .80, 3.2], [-2.0, .72, .34, .90, 3.6], [-1.75, .77, .30, .97, 4], [-1.42, .795, .28, 1.015, 4.6], [-.95, .81, .27, 1.03, 5.2], [0, .82, .27, 1.03, 5.4], [.75, .81, .27, 1.045, 5], [1.05, .745, .27, 1.055, 4.2], [1.55, .63, .29, 1.03, 3.2], [1.9, .53, .33, .965, 2.9], [2.05, .42, .40, .88, 2.7], [2.10, .30, .47, .80, 2.5]], k); loft(m, K, body, sg);
    if (!far) { words(m, CELLS.w1, body, .26, .772, .60, .134); words(m, CELLS.w2, body, -.27, .772, .45, .101); words(m, CELLS.w3, body, .82, .80, .15, .15); }
    [-1, 1].forEach(function (s) {   // the wings
      loft(m, K, smooth([[.42, .05, .55, .78, 2.2, s * .765], [.62, .11, .46, .86, 2.4, s * .735], [.95, .20, .36, .955, 2.6, s * .68], [1.4, .235, .30, .985, 2.7, s * .645], [1.82, .225, .34, .965, 2.6, s * .635], [2.05, .19, .43, .90, 2.4, s * .63], [2.14, .13, .53, .81, 2.2, s * .63], [2.17, .06, .60, .74, 2.1, s * .63]], k), fine ? 26 : far ? 8 : 14);
      loft(m, K, smooth([[-2.17, .055, .54, .78, 2.1, s * .665], [-2.12, .115, .46, .86, 2.3, s * .665], [-2.0, .16, .38, .92, 2.5, s * .67], [-1.7, .19, .32, .955, 2.6, s * .675], [-1.3, .195, .32, .95, 2.6, s * .678], [-.85, .14, .38, .88, 2.5, s * .72], [-.55, .07, .48, .76, 2.2, s * .775]], k), fine ? 26 : far ? 8 : 14);
      wheel(m, s * .712, 1.27, .328, .095, true, fine ? 28 : far ? 8 : 14, !fine); wheel(m, s * .712, -1.21, .328, .095, false, fine ? 28 : far ? 8 : 14, !fine);
    });
    loft(m, K, smooth([[-1.66, .54, .93, .955, 3], [-1.50, .645, .94, 1.13, 3], [-1.25, .70, .95, 1.34, 3.1], [-.95, .72, .96, 1.50, 3.2], [-.60, .735, .97, 1.585, 3.3], [-.22, .74, .97, 1.612, 3.3], [.15, .735, .97, 1.59, 3.3], [.42, .72, .97, 1.50, 3.2], [.66, .70, .97, 1.315, 3.1], [.98, .66, .97, 1.035, 3]], k), fine ? 40 : far ? 10 : 20, true);
    if (far) { m.col([.05, .04, .03], 1, 0); m.box(-.55, .55, 1.62, 1.72, -.85, .02); painted(m, CELLS.sign, [-.32, 1.60, .10], [.32, 1.60, .10], [.29, 1.80, .13], [-.29, 1.80, .13], [0, .1, -1]); painted(m, CELLS.sign, [.32, 1.60, .28], [-.32, 1.60, .28], [-.29, 1.80, .25], [.29, 1.80, .25], [0, .1, 1]); return m; }
    var sq = fine ? 12 : 6; m.col(CHROME, 1, 2);
    [[-1, -2.24], [1, 2.24]].forEach(function (e) { var z = e[1], d = e[0]; tube(m, [-.60, .455, z], [.60, .455, z], .042, .068, sq); [-1, 1].forEach(function (s) { tube(m, [s * .60, .455, z], [s * .77, .455, z - d * .06], .042, .068, sq); tube(m, [s * .77, .455, z - d * .06], [s * .84, .455, z - d * .22], .040, .066, sq); m.box(s * .40 - .035, s * .40 + .035, .37, .61, z - .055, z + .055); }); });
    [-1, 1].forEach(function (s) { m.col(CHROME, 1, 2); [-.86, .06].forEach(function (z) { [z, z + .0].slice(0, 1).forEach(function () { tube(m, [s * .52, 1.55, z], [s * .52, 1.70, z], .012, 0, 5); }); }); tube(m, [s * .52, 1.70, -.90], [s * .52, 1.70, .05], .014, 0, 5); tube(m, [s * .52, 1.76, -.90], [s * .52, 1.76, .05], .011, 0, 5); [-.4].forEach(function (z) { tube(m, [s * .52, 1.55, z], [s * .52, 1.76, z], .011, 0, 5); }); tube(m, [s * .52, 1.70, -.90], [s * .52, 1.76, -.90], .012, 0, 5); });
    [-.90, -.66, -.42, -.18, .05].forEach(function (z) { tube(m, [-.52, 1.70, z], [.52, 1.70, z], .011, 0, 5); }); tube(m, [-.52, 1.76, -.90], [.52, 1.76, -.90], .011, 0, 5); tube(m, [-.52, 1.76, .05], [.52, 1.76, .05], .011, 0, 5);
    // The lit sign, forward of the carrier.
    m.col([.05, .05, .055], 1, 0); m.box(-.33, .33, 1.585, 1.615, .17, .37); painted(m, CELLS.sign, [-.32, 1.615, .18], [.32, 1.615, .18], [.29, 1.80, .21], [-.29, 1.80, .21], [0, .1, -1]); painted(m, CELLS.sign, [.32, 1.615, .36], [-.32, 1.615, .36], [-.29, 1.80, .33], [.29, 1.80, .33], [0, .1, 1]); m.col([.62, .40, .06], 1, 0); m.quad([-.29, 1.80, .21], [.29, 1.80, .21], [.29, 1.80, .33], [-.29, 1.80, .33], [0, 1, 0]); [-1, 1].forEach(function (s) { m.quad([s * .32, 1.615, .18], [s * .32, 1.615, .36], [s * .29, 1.80, .33], [s * .29, 1.80, .21], [s, 0, 0]); });
    if (!fine) { painted(m, CELLS.plate, [-.25, .535, -2.17], [.25, .535, -2.17], [.25, .665, -2.155], [-.25, .665, -2.155], [0, 0, -1]); return m; }
    /* the fine one: everything you see from ten steps behind it, for minutes at a time */
    m.col([.02, .02, .02], 1, 0); m.box(-.27, .27, .52, .69, -2.185, -2.13); painted(m, CELLS.plate, [-.25, .535, -2.19], [.25, .535, -2.19], [.25, .672, -2.19], [-.25, .672, -2.19], [0, 0, -1]);
    m.box(-.24, .24, .32, .46, 2.27, 2.30); painted(m, CELLS.nose, [.23, .33, 2.305], [-.23, .33, 2.305], [-.23, .45, 2.305], [.23, .45, 2.305], [0, 0, 1]);
    m.col(CHROME, 1, 2); tube(m, [-.10, .705, -2.150], [.10, .705, -2.150], .017, .013, 8);
    m.col([.05, .05, .05], 1, 2); tube(m, [-.42, .27, -1.6], [-.42, .26, -2.22], .024, 0, 10);
    [-1, 1].forEach(function (s) {
      // Tail lamps: chrome boat, red below, amber above.
      function dome(x, y, z, rx, ry, rz, d, c, mat, n) { m.col(c, 1, mat); for (var i = 0; i < n / 2; i++) for (var j = 0; j < n; j++) [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].forEach(function (q) { var a = q[0] / (n / 2) * 1.5708, b = q[1] / n * 6.28319, e = [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a) * d]; put(m, [x + e[0] * rx, y + e[1] * ry, z + e[2] * rz], unit([e[0] / rx, e[1] / ry, e[2] / rz]), [0, 0], 1); }); }
      dome(s * .668, .685, -2.13, .072, .150, .062, -1, CHROME, 2, 14); dome(s * .668, .640, -2.165, .046, .072, .046, -1, [1, .035, .02], 5, 14); dome(s * .668, .765, -2.150, .042, .040, .040, -1, [.55, .17, .01], 0, 12);
      dome(s * .63, .735, 2.10, .132, .132, .085, 1, CHROME, 2, 18); dome(s * .63, .735, 2.135, .106, .106, .075, 1, [1, .90, .70], 3, 18); dome(s * .63, .53, 2.13, .044, .044, .045, 1, [1, .45, .06], 3, 12);
      m.col(CHROME, 1, 2); [[-.10, 1], [-.92, 1]].forEach(function (d) { tube(m, [s * .832, .865, d[0] - .07], [s * .832, .865, d[0] + .07], .010, .014, 8); }); tube(m, [s * .80, 1.03, .62], [s * .92, 1.10, .60], .010, 0, 6); dome(s * .95, 1.13, .60, .072, .055, .035, 1, CHROME, 2, 12); m.col([.03, .035, .045], 1, 2); m.quad([s * .95 - .062, 1.085, .597], [s * .95 + .062, 1.085, .597], [s * .95 + .062, 1.175, .597], [s * .95 - .062, 1.175, .597], [0, 0, -1]);
      m.col([.02, .02, .022], 1, 0); tube(m, [s * .16, 1.045, .99], [s * .42 - .18, 1.27, .76], .008, .006, 4);
    });
    for (var i = -5; i <= 5; i++) { m.col(CHROME, 1, 2); tube(m, [i * .062, .52, 2.125 - Math.abs(i) * .006], [i * .062, .80, 2.075 - Math.abs(i) * .006], .010, .012, 5); } tube(m, [-.38, .82, 2.06], [.38, .82, 2.06], .016, .018, 8); tube(m, [-.38, .505, 2.10], [.38, .505, 2.10], .014, .016, 8); m.col(CHROME, 1, 2); tube(m, [0, 1.052, 1.30], [0, .985, 1.90], .008, .010, 6); tube(m, [0, .955, 1.93], [0, 1.000, 1.93], .008, .008, 8); [[0, .064], [.034, .022], [0, -.034], [-.034, .022]].forEach(function (a, i, k) { var b = k[(i + 1) % 4]; tube(m, [a[0], 1.036 + a[1], 1.93], [b[0], 1.036 + b[1], 1.93], .0062, .0062, 8); }); m.col([.75, .03, .05], 1, 0); m.quad([-.030, 1.056, 1.93], [0, 1.006, 1.93], [.030, 1.056, 1.93], [0, 1.096, 1.93], [0, 0, -1]); m.col(CHROME, 1, 2);
    // Inside: two benches, the dash, the wheel, a garland on the mirror and the man who drives it.
    m.col([.03, .026, .022], 1, 0); m.box(-.70, .70, .40, .44, -1.3, .95); m.col(SEAT, 1, 0); m.box(-.62, .62, .44, .68, -1.20, -.70); m.box(-.55, .55, .68, 1.06, -1.30, -1.12); m.box(-.66, .66, .44, .72, -.32, .16); m.box(-.62, .62, .72, 1.12, -.42, -.26); m.col([.42, .36, .27], 1, 0); m.box(-.40, -.14, 1.09, 1.14, -.425, -.255); m.box(.14, .40, 1.09, 1.14, -.425, -.255);
    m.col([.035, .032, .03], 1, 0); m.box(-.70, .70, .80, 1.03, .66, .95); m.col([.9, .55, .15], 1, 3); m.box(.27, .42, .93, .985, .645, .66); m.col([.10, .9, .35], .5, 3); m.box(-.12, .04, .92, .99, .645, .66);
    var hub = [.34, 1.0, .50]; m.col([.03, .03, .03], 1, 0); for (i = 0; i < 16; i++) { var a = i / 16 * 6.28319, b = (i + 1) / 16 * 6.28319, R = .20, f = function (t) { return [hub[0] + Math.cos(t) * R, hub[1] + Math.sin(t) * R * .86, hub[2] + Math.sin(t) * R * .5]; }; tube(m, f(a), f(b), .012, 0, 5); } tube(m, hub, [.34, .85, .72], .02, 0, 6); tube(m, [.15, 1.0, .5], [.53, 1.0, .5], .011, 0, 5);
    m.col(CHROME, .5, 2); m.box(-.10, .10, 1.42, 1.475, .47, .485); m.col([.95, .42, .03], 1, 0); for (i = 0; i < 7; i++) { a = (i - 3) * .42; m.box(-.012 + Math.sin(a) * .055, .012 + Math.sin(a) * .055, 1.335 - Math.cos(a) * .055, 1.36 - Math.cos(a) * .055, .47, .495); }
    seated(m, .34, .72, -.02, [.42, .43, .40], SKIN, HAIR, hub); return m;
  }
  // Somebody sitting: chest, head, hair, and hands on a wheel if there is one.
  function seated(m, x, y, z, shirt, skin, hair, hub) {
    function ball(cx, cy, cz, rx, ry, rz, c, n) { m.col(c, 1, 0); for (var i = 0; i < n; i++) for (var j = 0; j < n + 2; j++) [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].forEach(function (q) { var a = q[0] / n * 3.14159, b = q[1] / (n + 2) * 6.28319, e = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; put(m, [cx + e[0] * rx, cy + e[1] * ry, cz + e[2] * rz], unit([e[0] / rx, e[1] / ry, e[2] / rz]), [0, 0], 1); }); }
    ball(x, y + .22, z - .10, .20, .33, .125, shirt, 8); ball(x, y + .43, z - .09, .205, .09, .10, shirt, 6); m.col(skin, 1, 0); tube(m, [x, y + .46, z - .08], [x, y + .60, z - .06], .05, 0, 8); ball(x, y + .665, z - .05, .083, .112, .098, skin, 9); ball(x, y + .705, z - .072, .090, .092, .098, hair, 9);
    if (hub) [-1, 1].forEach(function (s) { var e = [x + s * .27, y + .20, z + .12], h = [hub[0] + s * .185, hub[1] + .05, hub[2] - .01]; m.col(shirt, .9, 0); tube(m, [x + s * .19, y + .40, z - .07], e, .047, 0, 8); m.col(skin, 1, 0); tube(m, e, h, .036, 0, 8); ball(h[0], h[1], h[2], .042, .042, .042, skin, 5); });
  }
  function rider() { var m = mesh(); seated(m, -.30, .60, -.86, [.52, .10, .16], [.36, .19, .10], HAIR); return m; }

  /* ---------- everything else on wheels ---------- */
  function hatch(far) {
    var K = CELLS.hatch, m = mesh(), k = far ? 1 : 2;
    loft(m, K, smooth([[-1.86, .62, .40, .80, 3.4], [-1.80, .74, .30, .93, 4.2], [-1.35, .79, .25, .98, 5], [.5, .80, .25, .97, 5], [1.25, .775, .26, .87, 4.4], [1.70, .69, .30, .74, 3.6], [1.86, .54, .37, .63, 3]], k), far ? 12 : 22);
    loft(m, K, smooth([[-1.84, .62, .90, .98, 3.3], [-1.66, .68, .90, 1.30, 3.3], [-1.25, .705, .90, 1.46, 3.5], [-.3, .71, .90, 1.50, 3.5], [.32, .69, .90, 1.39, 3.3], [1.12, .64, .88, .92, 3.1]], k), far ? 10 : 18, true);
    [-1, 1].forEach(function (s) { wheel(m, s * .69, 1.16, .295, .09, true, far ? 8 : 14, true); wheel(m, s * .69, -1.2, .295, .09, false, far ? 8 : 14, true); m.col([.03, .03, .035], 1, 0); m.box(s * .88 - .08, s * .88 + .08, .93, 1.05, .52, .60); }); return m;
  }
  function auto(far) {
    var K = CELLS.auto, m = mesh(), k = far ? 1 : 2;
    loft(m, K, smooth([[-1.32, .56, .36, 1.0, 4], [-1.2, .635, .29, 1.04, 5], [-.1, .645, .28, .94, 5], [.52, .52, .30, .95, 4], [.98, .36, .42, .98, 3.2], [1.18, .22, .52, .90, 2.8]], k), far ? 10 : 18);
    loft(m, K, smooth([[-1.33, .55, .95, 1.50, 3.6], [-1.15, .625, .92, 1.70, 4.2], [-.4, .635, .92, 1.755, 4.4], [.25, .62, .92, 1.72, 4.2], [.60, .55, .92, 1.55, 3.8], [.92, .42, .92, 1.05, 3.4]], k), far ? 10 : 18, true);
    [-1, 1].forEach(function (s) { wheel(m, s * .55, -.86, .225, .065, false, far ? 8 : 12, true); m.col([.9, .82, .6], 1, 3); }); wheel(m, .02, 1.0, .225, .055, true, far ? 8 : 12, true);
    if (!far) { m.col([.02, .02, .022], 1, 0); [-1, 1].forEach(function (s) { tube(m, [s * .42, .98, .86], [s * .62, 1.12, .74], .012, 0, 5); m.box(s * .67 - .055, s * .67 + .055, 1.10, 1.22, .72, .75); }); m.col([.75, .55, .1], 1, 0); m.box(-.64, .64, 1.735, 1.76, -1.15, .2); } return m;
  }
  function coach(kind, far) {
    var K = CELLS[kind], m = mesh(), w = K.w / 2, h = K.h, l = K.l / 2, y0 = kind === 'tram' ? .40 : .38, i;
    loft(m, K, kind === 'tram' ? [[-l, w * .78, y0 + .12, h * .93, 7], [-l + .16, w * .92, y0 + .02, h * .975, 9], [-l + .7, w, y0, h, 13], [l - .7, w, y0, h, 13], [l - .16, w * .92, y0 + .02, h * .975, 9], [l, w * .78, y0 + .12, h * .93, 7]] : [[-l, w * .92, y0 + .08, h * .955, 9], [-l + .12, w * .985, y0, h * .985, 12], [-l + .5, w, y0, h, 14], [l - .6, w, y0, h, 14], [l - .12, w * .97, y0, h * .97, 11], [l, w * .88, y0 + .1, h * .91, 8]], far ? 16 : 28);
    if (kind === 'tram') { words(m, CELLS.w6, w, -.1, .88, 2.9, .41); words(m, CELLS.w7, w, -2.9, .88, 1.44, .41); words(m, CELLS.w8, w, 2.9, .88, .69, .41); } else if (kind === 'bus') words(m, CELLS.w4, w, .1, 1.335, 2.3, .228); else words(m, CELLS.w5, w, .2, 1.135, 2.3, .228);
    if (kind === 'tram') {
      m.col([.22, .23, .24], 1, 0); m.box(-w * .62, w * .62, h - .03, h + .16, -l * .86, l * .86); m.col([.05, .05, .055], 1, 0); [-1, 1].forEach(function (s) { [-l + 1.9, l - 1.9].forEach(function (z) { m.box(s * .62 - .1, s * .62 + .1, .12, .46, z - .95, z + .95); wheel(m, s * .74, z - .62, .33, .05, false, 10, true); wheel(m, s * .74, z + .62, .33, .05, false, 10, true); }); });
      tube(m, [0, h + .1, -.6], [0, 6.0, -3.2], .028, 0, 5); m.box(-.12, .12, 5.98, 6.06, -3.32, -3.18); m.col([1, .9, .7], 1, 3); [-1, 1].forEach(function (s) { for (i = 0; i < 26; i++) m.box(s * w * .98 - .025, s * w * .98 + .025, h - .075, h - .035, -l + .7 + i * (K.l - 1.4) / 25 - .025, -l + .7 + i * (K.l - 1.4) / 25 + .025); }); return m;
    }
    [-1, 1].forEach(function (s) { wheel(m, s * (w - .15), l - 1.65, .46, .14, true, far ? 9 : 16, true); wheel(m, s * (w - .15), -l + 2.0, .46, .14, false, far ? 9 : 16, true); m.col([.03, .03, .035], 1, 0); m.box(s * (w + .16) - .05, s * (w + .16) + .05, 1.75, 2.15, l - .25, l - .12); });
    // What people brought with them, tied down.
    [[-.5, -l * .3, .8, .35, [.32, .05, .05]], [.35, -l * .45, .6, .5, [.05, .12, .14]], [.1, l * .1, .9, .3, [.20, .15, .06]], [-.2, l * .32, .7, .42, [.10, .11, .04]]].forEach(function (b) { m.col(b[4], 1, 0); m.box(b[0] - b[2] / 2, b[0] + b[2] / 2, h - .02, h + b[3], b[1], b[1] + .9); });
    m.col([.35, .36, .38], 1, 2); [-1, 1].forEach(function (s) { tube(m, [s * w * .85, h + .12, -l + .5], [s * w * .85, h + .12, l - 1.6], .018, 0, 4); for (i = 0; i < 5; i++) tube(m, [s * w * .85, h - .02, -l + .5 + i * (K.l - 2.1) / 4], [s * w * .85, h + .12, -l + .5 + i * (K.l - 2.1) / 4], .014, 0, 4); });
    // The conductor on the step, on the left where passengers get on.
    if (!far) { var x = -w - .12, z = -l + 1.05; [.0].forEach(function () { m.col([.14, .10, .06], 1, 0); tube(m, [x - .02, .52, z - .06], [x + .02, 1.28, z], .075, 0, 7); tube(m, [x - .14, .52, z + .10], [x - .05, 1.28, z + .03], .075, 0, 7); m.col([.20, .24, .30], 1, 0); tube(m, [x, 1.25, z], [x - .10, 1.80, z + .02], .15, .11, 9); m.col(SKIN, 1, 0); tube(m, [x - .10, 1.80, z + .02], [x - .12, 2.10, z + .05], .085, .095, 8); tube(m, [x - .06, 1.72, z + .12], [x + .10, 2.0, z + .20], .035, 0, 6); m.col(HAIR, 1, 0); m.box(x - .20, x - .03, 2.03, 2.13, z - .06, z + .14); }); } return m;
  }
  // Things tied to the taxi from the garage, and a fighter kite.
  function extras(kind) {
    var m = mesh(), i, c = [[1, .10, .08], [1, .62, .10], [.10, .9, .30], [.15, .45, 1], [1, .25, .55]];
    if (kind === 'lights') { [-1, 1].forEach(function (s) { for (i = 0; i < 13; i++) { m.col(c[i % 5], 1, 3); var z = -.90 + i * .079; m.box(s * .535 - .014, s * .535 + .014, 1.735 - .02 * Math.sin(i * 1.05), 1.765 - .02 * Math.sin(i * 1.05), z - .014, z + .014); } }); for (i = 0; i < 13; i++) { m.col(c[(i + 2) % 5], 1, 3); var x = -.5 + i * .083; m.box(x - .014, x + .014, 1.725, 1.755, -.93, -.90); } return m; }
    var y = kind === 'kite' ? 0 : 1.79, z0 = kind === 'kite' ? 0 : -.42, s = kind === 'kite' ? .62 : .46, tilt = kind === 'kite' ? 0 : .10; m.col(W1, 1, 1);
    var P = [[0, 1], [1, .08], [0, -.92], [-1, .08]], N = 6; [1, -1].forEach(function (side) { for (var a = 0; a < N; a++) for (var b = 0; b < N; b++) [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].forEach(function (q) { var u = q[0] / N, v = q[1] / N, X = u - v, Y = 1 - u * .96 - v * .96, bow = .10 * (1 - X * X); put(m, [X * s, y + (kind === 'kite' ? Y * s : .05 + bow * s * .6 + tilt * Y * s), z0 + (kind === 'kite' ? -bow * s * side : Y * s)], kind === 'kite' ? unit([X * .25, 0, -side]) : [0, side, 0], spot(CELLS.kite, X * .47 + .5, Y * .46 + .52), 1); }); }); return m;
  }

  /* ---------- people ----------
     Part numbers match the walk program: 0 body, 1 2 thighs, 5 6 shins, 3 4 arms, 7 cloth pushed out by a stride (its first number says how far), 8 a red cap, 9 a balloon. Materials: 1 shirt, 2 legs, 3 skin, 4 a second cloth. */
  function person(kind, near, brolly) {
    var m = mesh(), g = near ? 9 : 6, sari = kind === 'sari', kurta = kind === 'kurta', hem = sari ? .06 : kurta ? .52 : .80;
    function part(n, y, z) { m.ext((n + .2) / 255, (y || 0) / 2, (z || 0) / 2, 0); }
    function turn(cx, cz, prof, sq, mat, c) { m.col(c || W1, 1, mat); m.lathe(cx, cz, prof, g, undefined, sq); }
    function limb(a, b, r0, r1, mat, c) { m.col(c || W1, 1, mat); var d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), n = near ? 7 : 4, p = unit(cross(d, [0, 0, 1])), q = cross(p, d); for (var i = 0; i < n; i++) [[a, r0, i], [a, r0, i + 1], [b, r1, i + 1], [b, r1, i]].forEach(function (k) { var t = k[2] / n * 6.28319, e = [0, 1, 2].map(function (x) { return p[x] * Math.cos(t) + q[x] * Math.sin(t); }); put(m, [k[0][0] + e[0] * k[1], k[0][1] + e[1] * k[1], k[0][2] + e[2] * k[1]], e, [0, 0], 1); }); }
    part(0); var chest = near ? [[.160, .795], [.152, .92], [.142, 1.04], [.165, 1.20], [.182, 1.33], [.160, 1.41], [.070, 1.455], [.045, 1.47]] : [[.158, .795], [.145, 1.04], [.182, 1.32], [.055, 1.46]]; turn(0, 0, chest, .68, 1);
    // Loose cloth that hangs from the waist, deep enough front to back for a stride.
    function skirt(r, give) { part(7, give); m.col(W1, 1, 1); for (var j = 0; j + 1 < r.length; j++) for (var i = 0; i < g + 3; i++) { var N = g + 3, a = i / N * TAU, b = (i + 1) / N * TAU, q = function (t, k) { return [Math.cos(t) * r[k][1], r[k][0], Math.sin(t) * r[k][2]]; }; [[a, j], [b, j], [b, j + 1], [a, j + 1]].forEach(function (k) { put(m, q(k[0], k[1]), unit([Math.cos(k[0]), .12, Math.sin(k[0])]), [0, 0], 1); }); } part(0); }
    if (sari) { part(7, .10); turn(0, 0, near ? [[.215, .05], [.200, .30], [.185, .62], [.168, .90], [.150, 1.00]] : [[.215, .05], [.185, .60], [.150, 1.0]], .72, 1); m.col(W1, 1, 4); m.lathe(0, 0, [[.219, .05], [.217, .115]], g, undefined, .72); part(0); var D = near ? 6 : 3; for (var i = 0; i < D; i++) { var f = function (t) { var x = .165 - t * .30, y = 1.0 + Math.sin(t * 1.5708) * .42; return [x, y, .125 - t * .02]; }, A = f(i / D), B = f((i + 1) / D); m.quad([A[0] + .05, A[1] - .07, A[2]], [A[0] - .05, A[1] + .07, A[2]], [B[0] - .05, B[1] + .05, B[2]], [B[0] + .05, B[1] - .07, B[2]], [0, .2, .98]); } m.quad([-.20, 1.40, -.10], [-.06, 1.44, -.10], [-.02, .62, -.155], [-.21, .66, -.155], [0, .1, -1]); }
    else if (kurta) skirt(near ? [[.50, .200, .215], [.66, .182, .178], [.86, .154, .108]] : [[.50, .200, .215], [.86, .154, .108]], .30);
    else if (near) skirt([[.765, .176, .136], [.90, .155, .107]], .45);
    m.col(W1, 1, 3); m.lathe(0, 0, near ? [[.045, 1.44], [.045, 1.51], [.062, 1.53], [.078, 1.575], [.083, 1.63], [.074, 1.69], [.040, 1.735], [.001, 1.745]] : [[.05, 1.44], [.075, 1.56], [.078, 1.66], [.001, 1.745]], g, undefined, 1.12);
    m.col(HAIR, 1, 0); m.lathe(0, -.014, near ? [[.080, 1.585], [.092, 1.64], [.086, 1.705], [.050, 1.755], [.001, 1.768]] : [[.088, 1.62], [.07, 1.72], [.001, 1.768]], g, undefined, 1.10); if (sari || kurta) { if (near) m.lathe(0, -.115, [[.001, 1.555], [.045, 1.585], [.050, 1.625], [.001, 1.665]], 7); else m.box(-.04, .04, 1.56, 1.65, -.15, -.07); }
    if (near) { m.col([.018, .013, .011], 1, 0); [-1, 1].forEach(function (s) { m.box(s * .031 - .011, s * .031 + .011, 1.641, 1.656, .072, .0885); m.box(s * .033 - .017, s * .033 + .017, 1.672, 1.679, .070, .0865); }); if (kurta) m.box(-.030, .030, 1.574, 1.587, .080, .0945); m.col([.26, .07, .05], 1, 0); m.box(-.019, .019, 1.558, 1.565, .078, .0885); m.col(W1, 1, 3); m.box(-.012, .012, 1.595, 1.635, .085, .108); }
    if (!sari) [-1, 1].forEach(function (s, i) { part(1 + i, .86, 0); limb([s * .078, .87, 0], [s * .083, .46, .004], .078, .062, 2); if (near) { m.col(W1, 1, 2); m.lathe(s * .083, .002, [[.001, .398], [.046, .42], [.062, .462], [.046, .505], [.001, .525]], 6); } part(5 + i); limb([s * .083, .47, .004], [s * .085, .075, -.004], .061, .043, kurta ? 2 : 2); m.col([.03, .022, .018], 1, 0); m.box(s * .085 - .042, s * .085 + .042, .012, .078, -.065, .165); });
    if (brolly) {   // held in the left hand, a little forward, the way you walk into rain
      part(0); var hand = [-.150, 1.225, .205], top = [-.095, 2.075, .110], n = near ? 8 : 6, at = function (a, r, y) { return [top[0] + Math.cos(a) * r, y, top[2] + Math.sin(a) * r]; }; if (near) { limb([-.185, 1.385, 0], [-.262, 1.150, .070], .050, .040, 1); limb([-.262, 1.150, .070], hand, .036, .028, 3); m.box(hand[0] - .03, hand[0] + .03, 1.19, 1.27, .17, .24); } m.col([.10, .10, .11], 1, 0); m.rod(hand, [top[0], top[1] + .07, top[2]], near ? .010 : .014);
      for (var k = 0; k < n; k++) { var a0 = k / n * TAU, a1 = (k + 1) / n * TAU, am = (a0 + a1) / 2, up = [Math.cos(am) * .42, .9, Math.sin(am) * .42]; m.col(k % 2 ? W1 : [.93, .93, .93], 1, 4); m.quad(at(a0, .001, top[1]), at(a1, .001, top[1]), at(a1, .33, top[1] - .062), at(a0, .33, top[1] - .062), up); m.quad(at(a0, .33, top[1] - .062), at(a1, .33, top[1] - .062), at(a1, .57, top[1] - .205), at(a0, .57, top[1] - .205), [Math.cos(am) * .75, .66, Math.sin(am) * .75]); }
    }
    (brolly && near ? [1] : [-1, 1]).forEach(function (s) { var i = s > 0 ? 1 : 0; part(3 + i, 1.385, 0); var e = [s * .245, 1.10, -.01], h = [s * .255, .86, .055], up = [s * .185, 1.385, 0]; limb(up, near ? [s * .222, 1.21, -.005] : e, .053, .046, 1); if (near) limb([s * .222, 1.21, -.005], e, .036, .034, 3); limb(e, h, .034, .026, 3); if (near) { m.box(h[0] - .022, h[0] + .022, h[1] - .085, h[1] + .01, h[2] - .028, h[2] + .032); } }); if (kind === 'bag') { part(3, 1.385, 0); m.col(W1, 1, 4); m.box(-.33, -.19, .48, .80, -.08, .18); }
    if (kind !== 'porter' && !brolly) {   // a red cap for December and a balloon on a string: folded away inside the head unless this person has one
      part(8); m.col([.50, .012, .025], 1, 0); m.lathe(0, -.01, near ? [[.104, 1.69], [.097, 1.76], [.074, 1.83], [.046, 1.88], [.001, 1.90]] : [[.108, 1.69], [.06, 1.84], [.001, 1.92]], g, undefined, 1.08); limb([.005, 1.865, -.02], [.085, 1.845, -.135], .046, .016, 0, [.50, .012, .025]);
      m.col([.74, .72, .68], 1, 0); m.lathe(0, -.012, [[.106, 1.655], [.122, 1.665], [.122, 1.715], [.102, 1.725]], g, undefined, 1.08); m.lathe(.09, -.145, [[.001, 1.80], [.036, 1.82], [.036, 1.855], [.001, 1.875]], 6);
      part(9); m.col([.40, .40, .40], 1, 0); m.rod([.255, .90, .06], [.30, 2.02, -.02], .006); m.col(W1, 1, 4); m.lathe(.30, -.02, near ? [[.02, 2.0], [.17, 2.12], [.27, 2.27], [.29, 2.42], [.235, 2.57], [.12, 2.66], [.001, 2.69]] : [[.02, 2.0], [.27, 2.27], [.235, 2.57], [.001, 2.69]], g); part(0);
    }
    if (kind === 'porter') {   // a red cloth wound round the head, and somebody's whole holiday on top of it
      part(0); m.col([.46, .02, .03], 1, 0); m.lathe(0, 0, [[.10, 1.70], [.125, 1.74], [.115, 1.79], [.001, 1.80]], g, undefined, 1.1); m.col(W1, 1, 4); m.box(-.34, .34, 1.80, 2.02, -.23, .23); m.col([.16, .09, .05], 1, 0); m.box(-.29, .27, 2.02, 2.20, -.20, .20); if (near) { m.col([.55, .42, .16], 1, 0); [-.18, .18].forEach(function (x) { m.box(x - .012, x + .012, 1.795, 2.205, -.236, .236); }); }
    } return m;
  }
  function dog() {
    var m = mesh(); function limb(a, b, r0, r1, mat) { m.col(W1, 1, mat); var d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), p = unit(cross(d, [1, .01, 0])), q = cross(p, d); for (var i = 0; i < 7; i++) [[a, r0, i], [a, r0, i + 1], [b, r1, i + 1], [b, r1, i]].forEach(function (k) { var t = k[2] / 7 * 6.28319, e = [0, 1, 2].map(function (x) { return p[x] * Math.cos(t) + q[x] * Math.sin(t); }); put(m, [k[0][0] + e[0] * k[1], k[0][1] + e[1] * k[1], k[0][2] + e[2] * k[1]], e, [0, 0], 1); }); }
    m.ext(.2 / 255, 0, 0, 0); limb([0, .46, -.30], [0, .47, -.05], .085, .098, 1); limb([0, .47, -.05], [0, .50, .20], .098, .105, 1); limb([0, .50, .20], [0, .52, .28], .105, .05, 1); limb([0, .46, -.30], [0, .45, -.36], .085, .03, 1); limb([0, .53, .20], [0, .67, .33], .062, .052, 1); limb([0, .66, .28], [0, .67, .40], .062, .058, 1); limb([0, .66, .40], [0, .635, .52], .044, .026, 1); m.col(HAIR, 1, 0); m.box(-.014, .014, .635, .66, .515, .535); [-1, 1].forEach(function (s) { m.col(W1, .8, 1); m.quad([s * .035, .71, .30], [s * .07, .70, .30], [s * .075, .78, .285], [s * .06, .79, .285], [0, .2, 1]); }); limb([0, .50, -.35], [0, .64, -.47], .018, .010, 1);
    [[-.055, .19, 3], [.055, .19, 4], [-.055, -.27, 4], [.055, -.27, 3]].forEach(function (l) { m.ext((l[2] + .2) / 255, .21, (l[1] < 0 ? 0 : l[1]) / 2, 0); if (l[1] < 0) m.ext((l[2] + .2) / 255, .21, 0, 0); limb([l[0], .44, l[1]], [l[0], .20, l[1] + .01], .036, .022, 1); limb([l[0], .21, l[1] + .01], [l[0], .01, l[1] + .02], .021, .018, 1); }); return m;
  }

  /* ---------- the wheel at the fair, coins, a football, clock hands ---------- */
  function fairWheel() {   // turns the way a car wheel does, about a hub near its own middle
    var m = mesh(), X = 127 / 255 * 4 - 2, Y = 127 / 255 * 2, Z = 127 / 255 * 20 - 10, N = 36, R = 12.4, k = 127.2 / 255, i, a, b; m.ext(k, k, k, 1); function at(a, r, x) { return [X + x, Y + Math.cos(a) * r, Z + Math.sin(a) * r]; }
    [-1, 1].forEach(function (s) { for (i = 0; i < N; i++) { a = i / N * TAU; b = (i + 1) / N * TAU; m.col([.70, .70, .68], 1, 0); m.rod(at(a, R, s * .95), at(b, R, s * .95), .085); m.rod(at(a, R - 1.5, s * .95), at(b, R - 1.5, s * .95), .05); m.rod(at(a, R, s * .95), at(b, R - 1.5, s * .95), .035); if (i % 3 === 0) { m.col([.60, .08, .07], 1, 0); m.rod(at(a, .8, s * 1.15), at(a, R, s * .95), .075); m.col([.70, .70, .68], 1, 0); m.rod(at(a, 5, s * 1.08), at(a + TAU / 12, 5, s * 1.08), .035); } } }); for (i = 0; i < N; i += 3) { a = i / N * TAU; m.rod(at(a, R, -.95), at(a, R, .95), .06); } m.col([.75, .55, .10], 1, 0); for (i = 0; i < 16; i++) { a = i / 16 * TAU; b = (i + 1) / 16 * TAU; [[-1.7, 1.0, 1.7, 1.0]].forEach(function (q) { m.quad(at(a, q[1], q[0]), at(b, q[1], q[0]), at(b, q[3], q[2]), at(a, q[3], q[2]), [0, Math.cos((a + b) / 2), Math.sin((a + b) / 2)]); }); [-1.7, 1.7].forEach(function (x) { m.tri(at(a, 1.0, x), at(b, 1.0, x), at(0, 0, x), [Math.sign(x), 0, 0]); }); } return m;
  }
  function cabin() { var m = mesh(), t = spot(CELLS.amby.side, .5, .05), i, N = 10; m.col(W1, 1, 1); function ring(r0, y0, r1, y1) { for (i = 0; i < N; i++) [[i, r0, y0], [i + 1, r0, y0], [i + 1, r1, y1], [i, r1, y1]].forEach(function (k) { var a = k[0] / N * TAU; put(m, [Math.cos(a) * k[1], k[2], Math.sin(a) * k[1] * .9], unit([Math.cos(a), (r0 - r1) * .6, Math.sin(a)]), t, 1); }); } ring(.35, -2.35, .80, -2.05); ring(.80, -2.05, .86, -1.35); ring(1.02, -.42, .55, -.12); ring(.55, -.12, .001, .02); m.col([.86, .84, .78], 1, 0); for (i = 0; i < 4; i++) { var a = i / 4 * TAU + .4; m.rod([Math.cos(a) * .8, -1.35, Math.sin(a) * .72], [Math.cos(a) * .9, -.42, Math.sin(a) * .8], .025); } m.rod([0, 0, 0], [0, .25, 0], .04); return m; }
  function coin() { var m = mesh(), N = 20, i, r = .25, w = .03; for (i = 0; i < N; i++) { var a = i / N * TAU, b = (i + 1) / N * TAU, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)]; m.col([1, .66, .12], 1, 2); [-1, 1].forEach(function (s) { put(m, [0, .45, s * w * .4], [0, 0, s], [0, 0], 1); [[A, .78], [B, .78]].forEach(function (q) { put(m, [q[0][0] * r * q[1], .45 + q[0][1] * r * q[1], s * w * .4], [q[0][0] * .2, q[0][1] * .2, s], [0, 0], 1); }); put(m, [B[0] * r * .78, .45 + B[1] * r * .78, s * w * .4], [0, 0, s], [0, 0], 1); m.quad([A[0] * r * .78, .45 + A[1] * r * .78, s * w], [B[0] * r * .78, .45 + B[1] * r * .78, s * w], [B[0] * r, .45 + B[1] * r, s * w], [A[0] * r, .45 + A[1] * r, s * w], [0, 0, s]); }); m.col([1, .50, .06], 1, 3); m.quad([A[0] * r, .45 + A[1] * r, -w], [B[0] * r, .45 + B[1] * r, -w], [B[0] * r, .45 + B[1] * r, w], [A[0] * r, .45 + A[1] * r, w], [A[0], A[1], 0]); } return m; }
  function football() { var m = mesh(), N = 12, r = .46; for (var i = 0; i < N; i++) for (var j = 0; j < N * 2; j++) { var u = i / N, v = j / N / 2, patch = Math.sin(i / N * 9.4 + .6) * Math.cos(j / N * 9.42 + (i > 5 ? .5 : 0)) > .52; m.col(patch ? [.03, .03, .035] : [.80, .80, .76], 1, 0); [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].forEach(function (q) { var a = q[0] / N * Math.PI, b = q[1] / N / 2 * TAU, e = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; put(m, [e[0] * r, .45 + e[1] * r, e[2] * r], e, [0, 0], 1); }); } return m; }
  function hand(l, w) { var m = mesh(); m.col([.02, .02, .025], 1, 0); [[0, 0]].forEach(function () { m.quad([-w, .45 - l * .16, 0], [w, .45 - l * .16, 0], [w * .5, .45 + l, 0], [-w * .5, .45 + l, 0], [0, 0, -1]); }); return m; }

  // name: [how many at once, walks or not, maker]
  var LIST = {
    hero: [1, 0, function () { return amby(true); }], rider: [1, 0, rider], lights: [1, 0, function () { return extras('lights'); }], tied: [1, 0, function () { return extras('tied'); }], kite: [40, 0, function () { return extras('kite'); }],
    amby: [40, 0, function () { return amby(); }], amby2: [90, 0, function () { return amby(false, true); }], hatch: [36, 0, function () { return hatch(); }], hatch2: [80, 0, function () { return hatch(true); }], auto: [24, 0, function () { return auto(); }], auto2: [50, 0, function () { return auto(true); }], bus: [8, 0, function () { return coach('bus'); }], mini: [10, 0, function () { return coach('mini'); }], tram: [6, 0, function () { return coach('tram'); }],
    fairwheel: [1, 0, fairWheel], cabin: [12, 0, cabin], coin: [60, 0, coin], ball: [1, 0, football], hour: [6, 0, function () { return hand(1.02, .11); }], minute: [6, 0, function () { return hand(1.55, .075); }],
    man: [70, 1, function () { return person('man', true); }], man2: [240, 1, function () { return person('man'); }], porter: [16, 1, function () { return person('porter', true); }], porter2: [30, 1, function () { return person('porter'); }], bag: [40, 1, function () { return person('bag', true); }], kurta: [60, 1, function () { return person('kurta', true); }], kurta2: [160, 1, function () { return person('kurta'); }], sari: [60, 1, function () { return person('sari', true); }], sari2: [160, 1, function () { return person('sari'); }], manU: [30, 1, function () { return person('man', true, true); }], manU2: [110, 1, function () { return person('man', false, true); }], kurtaU: [24, 1, function () { return person('kurta', true, true); }], kurtaU2: [70, 1, function () { return person('kurta', false, true); }], sariU: [24, 1, function () { return person('sari', true, true); }], sariU2: [70, 1, function () { return person('sari', false, true); }], dog: [16, 1, dog]
  };
  function make(name) { var l = LIST[name], m = l[2](); return { mover: name, buf: m.buf.slice(0, m.n * S.STRIDE), n: m.n, max: l[0], walk: !!l[1] }; }
  root.Movers = { CELLS: CELLS, SIZE: SIZE, LIST: LIST, make: make, mesh: mesh, put: put, tube: tube, spot: spot };
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Movers;
