/* Everything that moves: the taxi, traffic, trams, people, dogs and kites.
   Bodies are lofted: a rounded section swept from tail to nose. Livery,
   windows and lamps are painted flat (_art/paint.html) and laid on from the
   side, the back or the front, whichever way a face points.
   Here x is to the right, y up and z forward. */
(function (root) {
  'use strict';
  var S = root.Shapes || (typeof require !== 'undefined' ? require('./shapes.js') : null), F = root.Folk || (typeof require !== 'undefined' ? require('./folk.js') : null), cross = S.cross, unit = S.unit, W1 = [1, 1, 1];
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
  // face: 1 or 2 for a part that may only show the back's or the front's picture at its ends, or a rule of its own, how far in from the sides a point must be to show the front.
  var whole = false;   // set for the simple models used far away, which are not worth cutting
  function loft(m, K, st, seg, half, face) {
    var plain = spot(K.side, .5, .05), rings = st.map(function (s) { var r = [], e = 2 / (s[4] || 4); for (var i = 0; i <= seg; i++) { var a = (half ? Math.PI : Math.PI * 2) * i / seg, c = Math.cos(a), t = Math.sin(a), x = Math.sign(c) * Math.pow(Math.abs(c), e), y = Math.sign(t) * Math.pow(Math.abs(t), e); r.push([(s[5] || 0) + x * s[1], half ? s[2] + y * (s[3] - s[2]) : (s[2] + s[3]) / 2 + y * (s[3] - s[2]) / 2, s[0]]); } return r; });
    var nor = rings.map(function (r, i) { return r.map(function (p, j) { var a = rings[Math.max(0, i - 1)][j], b = rings[Math.min(rings.length - 1, i + 1)][j], c = r[half ? Math.max(0, j - 1) : (j + seg - 1) % seg], d = r[half ? Math.min(seg, j + 1) : (j + 1) % seg], n = unit(cross([d[0] - c[0], d[1] - c[1], d[2] - c[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]])); return n[0] * (p[0] - (st[i][5] || 0)) + n[1] * (p[1] - (st[i][2] + st[i][3]) / 2 + (half ? .4 : 0)) < 0 ? [-n[0], -n[1], -n[2]] : n; }); });
    // How much a point faces along the car, and how much out to the side. The picture changes where either crosses nought, and pieces are cut there, so two pictures meet in a clean edge.
    function facing(p, n) { var az = Math.abs(n[2]), ax = Math.abs(n[0]), g = Math.min(az - .40, az - ax * .8); if (n[2] > 0 ? face === 1 : face === 2) g = -1; if (p && n[2] > 0 && typeof face === 'function') g = Math.min(az - .30, face(p)); return [g, ax - .36]; }
    function cut(poly, k) { var on = [], off = []; poly.forEach(function (a, i) { var b = poly[(i + 1) % poly.length], u = a.g[k], v = b.g[k]; (u >= 0 ? on : off).push(a); if (u >= 0 !== v >= 0) { var t = u / (u - v), mix = function (x, y) { return x.map(function (q, j) { return q + (y[j] - q) * t; }); }, c = { p: mix(a.p, b.p), n: unit(mix(a.n, b.n)), g: mix(a.g, b.g) }; on.push(c); off.push(c); } }); return [on, off]; }
    function show(poly, k) { if (poly.length < 3) return; for (var i = 1; i + 1 < poly.length; i += 2) [poly[0], poly[i], poly[i + 1], poly[Math.min(i + 2, poly.length - 1)]].forEach(function (c) { put(m, c.p, c.n, lay(k, c.p), .55 + .45 * cl((c.p[1] - .2) / .45)); }); }
    function lay(k, p) { return k === 1 ? spot(K.back, cl(p[0] / K.w + .5), cl(p[1] / K.h)) : k === 2 ? spot(K.front, cl(.5 - p[0] / K.w), cl(p[1] / K.h)) : k === 3 ? spot(K.side, cl(p[2] / K.l + .5), cl(p[1] / K.h)) : plain; }
    m.col(W1, 1, 1);
    for (var i = 0; i + 1 < rings.length; i++) for (var j = 0; j < seg; j++) {
      var q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(function (c) { var p = rings[c[0]][c[1]], n = nor[c[0]][c[1]]; return { p: p, n: n, g: facing(p, n) }; }), ends = cut(q, 0), rest = cut(ends[1], 1);
      if (whole) { var o = facing(null, unit(q.reduce(function (t, c) { return [t[0] + c.n[0], t[1] + c.n[1], t[2] + c.n[2]]; }, [0, 0, 0]))); show(q, o[0] >= 0 ? q[0].n[2] + q[2].n[2] < 0 ? 1 : 2 : o[1] >= 0 ? 3 : 0); continue; }
      show(ends[0], ends[0].length && ends[0][0].n[2] < 0 ? 1 : 2); show(rest[0], 3); show(rest[1], 0);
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
    // round: the light runs smoothly over it, as on a hub cap; otherwise every step in it shows.
    function spin(prof, c, mat, round) { m.col(c, 1, mat); var flat = prof.slice(1).map(function (q, i) { var p = prof[i], l = Math.hypot(p[1] - q[1], q[0] - p[0]) || 1; return [(p[1] - q[1]) / l, (q[0] - p[0]) / l]; }); for (var i = 0; i + 1 < prof.length; i++) { var p = prof[i], q = prof[i + 1], n = [flat[i], flat[i]]; if (round) n = [i, i + 1].map(function (e) { var u = flat[Math.max(0, e - 1)], v = flat[Math.min(flat.length - 1, e)], w = Math.hypot(u[0] + v[0], u[1] + v[1]) || 1; return [(u[0] + v[0]) / w, (u[1] + v[1]) / w]; }); for (var j = 0; j < seg; j++) [[p, j, n[0]], [p, j + 1, n[0]], [q, j + 1, n[1]], [q, j, n[1]]].forEach(function (k) { var a = k[1] / seg * 6.28319; put(m, [X + s * k[0][0], Y + Math.cos(a) * k[0][1], Z + Math.sin(a) * k[0][1]], [s * k[2][0], Math.cos(a) * k[2][1], Math.sin(a) * k[2][1]], [0, 0], 1); }); } }
    spin(lite ? [[-w, r * .5], [-w, r], [w, r], [w, r * .62]] : [[-w, r * .5], [-w, r * .92], [-w * .7, r], [w * .7, r], [w, r * .92], [w * 1.02, r * .64], [w * .7, r * .62]], RUBBER, 0);
    if (lite) spin([[w * .9, r * .64], [w * 1.05, .001]], [.42, .42, .44], 2);
    else { spin([[w * .7, r * .63], [w * .95, r * .60], [w * .72, r * .40]], [.55, .50, .36], 0); spin([[w * .72, r * .43], [w * .86, r * .435], [w * .92, r * .41]], CHROME, 2, true); spin([[w * .90, r * .41], [w * 1.12, r * .36], [w * 1.30, r * .27], [w * 1.42, r * .16], [w * 1.48, r * .07], [w * 1.49, .001]], CHROME, 2, true); [0, 1, 2, 3, 4].forEach(function (i) { var a = i * 1.25664; m.col([.03, .03, .03], 1, 0); var y = Y + Math.cos(a) * r * .5, zz = Z + Math.sin(a) * r * .5; m.box(X + s * w * .7 - .01, X + s * w * .84 + .01, y - .012, y + .012, zz - .012, zz + .012); }); }
    m.ext(0, 0, 0, 0);
  }
  // Words on both flanks, following the curve of the body. st: its stations, or a number for a flat side.
  function words(m, cell, st, z, y, w, h, only) {
    function out(Z, Y) { if (st.length === undefined) return st; for (var i = 0; i + 2 < st.length && st[i + 1][0] < Z; i++); var a = st[i], b = st[i + 1], t = cl((Z - a[0]) / (b[0] - a[0])), g = function (q) { return a[q] + (b[q] - a[q]) * t; }, v = Math.abs((Y - (g(2) + g(3)) / 2) / ((g(3) - g(2)) / 2)); return g(1) * Math.pow(Math.max(0, 1 - Math.pow(v, g(4))), 1 / g(4)); }
    m.col(W1, 1, 1); (only ? [only] : [-1, 1]).forEach(function (s) { for (var i = 0; i < 6; i++) for (var j = 0; j < 2; j++) [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].forEach(function (q) { var u = q[0] / 6, v = q[1] / 2, Z = z + (u - .5) * w * s, Y = y + (v - .5) * h, e = out(Z, Y), n = unit([s, (e - out(Z, Y + .02)) / .02, 0]); put(m, [s * (e + .005), Y, Z], n, spot(cell, u, v), 1); }); });
  }
  function painted(m, cell, a, b, c, d, n) { m.col(W1, 1, 1); [[a, 0, 0], [b, 1, 0], [c, 1, 1], [d, 0, 1]].forEach(function (q) { put(m, q[0], n, spot(cell, q[1], q[2]), 1); }); }

  /* ---------- the Ambassador ---------- */
  // How far a point is inside the edge of the windscreen's picture, which follows the trim drawn in paint.html two fingers further out.
  function post(p) { var y = Math.min(1.475, Math.max(1.06, p[1])), t = (.72 - Math.sqrt(.5184 - 1.22 * (y - 1.06))) / .61; return .650 - .13 * t - .025 * t * t - Math.abs(p[0]); }
  function amby(fine, far) {
    var K = CELLS.amby, m = mesh(), k = fine ? 4 : far ? 1 : 2, sg = fine ? 44 : far ? 14 : 24;
    var body = smooth([[-2.13, .46, .47, .72, 2.8], [-2.10, .62, .40, .80, 3.2], [-2.0, .72, .34, .90, 3.6], [-1.75, .77, .30, .97, 4], [-1.42, .795, .28, 1.015, 4.6], [-.95, .81, .27, 1.03, 5.2], [0, .82, .27, 1.03, 5.4], [.75, .81, .27, 1.045, 5], [1.05, .745, .27, 1.055, 4.2], [1.55, .63, .29, 1.03, 3.2], [1.9, .53, .33, .965, 2.9], [2.05, .42, .40, .88, 2.7], [2.10, .30, .47, .80, 2.5]], k); loft(m, K, body, sg);
    if (!far) { words(m, CELLS.w1, body, .26, .772, .60, .134); words(m, CELLS.w2, body, -.350, .775, .345, .078); words(m, CELLS.w3, body, .82, .80, .15, .15); }
    [-1, 1].forEach(function (s) {   // the wings
      loft(m, K, smooth([[.42, .05, .55, .78, 2.2, s * .765], [.62, .11, .46, .86, 2.4, s * .735], [.95, .20, .36, .955, 2.6, s * .68], [1.4, .235, .30, .985, 2.7, s * .645], [1.82, .225, .34, .965, 2.6, s * .635], [2.05, .19, .43, .90, 2.4, s * .63], [2.14, .13, .53, .81, 2.2, s * .63], [2.17, .06, .60, .74, 2.1, s * .63]], k), fine ? 26 : far ? 8 : 14, false, 2);
      loft(m, K, smooth([[-2.17, .055, .54, .78, 2.1, s * .665], [-2.12, .115, .46, .86, 2.3, s * .665], [-2.0, .16, .38, .92, 2.5, s * .67], [-1.7, .19, .32, .955, 2.6, s * .675], [-1.3, .195, .32, .95, 2.6, s * .678], [-.85, .14, .38, .88, 2.5, s * .72], [-.55, .07, .48, .76, 2.2, s * .775]], k), fine ? 26 : far ? 8 : 14, false, 1);
      wheel(m, s * .712, 1.27, .328, .095, true, fine ? 28 : far ? 8 : 14, !fine); wheel(m, s * .712, -1.21, .328, .095, false, fine ? 28 : far ? 8 : 14, !fine);
    });
    var roof = smooth([[-1.66, .54, .93, .955, 3], [-1.50, .645, .94, 1.13, 3], [-1.25, .70, .95, 1.34, 3.1], [-.95, .72, .96, 1.50, 3.2], [-.60, .735, .97, 1.585, 3.3], [-.22, .74, .97, 1.612, 3.3], [.15, .735, .97, 1.59, 3.3], [.42, .72, .97, 1.50, 3.2], [.66, .70, .97, 1.315, 3.1], [.98, .66, .97, 1.035, 3]], k); loft(m, K, roof, fine ? 40 : far ? 10 : 20, true, post);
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
      });
    // The wipers, at rest along the foot of the glass.
    function glass(x, y) { for (var i = roof.length - 1; i >= 0; i--) { var a = roof[i], v = (y - a[2]) / (a[3] - a[2]); if (v < 1 && Math.abs(x) <= a[1] * Math.pow(1 - Math.pow(Math.max(v, 0), a[4]), 1 / a[4])) { var b = roof[Math.min(i + 1, roof.length - 1)]; return a[0] + (b[0] - a[0]) * cl((a[3] - y) / Math.max(.001, a[3] - b[3])); } } return 0; }
    [.20, -.20].forEach(function (x) { function arm(l, r, up, out) { m.col([.02, .02, .022], 1, 0); for (var i = 0; i < 5; i++) { var p = [i, i + 1].map(function (j) { var t = l[0] + (l[1] - l[0]) * j / 5, X = x - t, y = 1.078 + t * .11 + up; return [X, y, glass(X, y) + out]; }); tube(m, p[0], p[1], r, r, 5); } } arm([0, .22], .007, .012, .030); arm([.06, .40], .009, 0, .014); });
    // The grille: a bar over each painted one, lying on the curve of the nose, between two rails.
    function nose(x, y) { for (var i = body.length - 1; i > 0; i--) { var a = body[i], e = Math.pow(Math.abs(x) / a[1], a[4]) + Math.pow(Math.abs(y - (a[2] + a[3]) / 2) / ((a[3] - a[2]) / 2), a[4]); if (e <= 1) { if (i === body.length - 1) return a[0]; var b = body[i + 1], f = Math.pow(Math.abs(x) / b[1], b[4]) + Math.pow(Math.abs(y - (b[2] + b[3]) / 2) / ((b[3] - b[2]) / 2), b[4]); return a[0] + (b[0] - a[0]) * cl((1 - e) / (f - e)); } } return body[0][0]; }
    function bent(pts, r, ry, sg) { for (var i = 0; i + 1 < pts.length; i++) tube(m, pts[i], pts[i + 1], r, ry, sg); }
    m.col(CHROME, 1, 2); for (var i = 0; i < 12; i++) { var x = .36475 - i * .0655; bent([.522, .56, .62, .68, .74, .80].map(function (y) { return [x, y, nose(x, y) + .008]; }), .0085, .011, 6); }
    [[.812, .015], [.512, .013]].forEach(function (q) { bent([-.385, -.34, -.28, -.20, -.10, 0, .10, .20, .28, .34, .385].map(function (x) { return [x, q[0], nose(x, q[0]) + .010]; }), q[1], q[1], 8); }); m.col(CHROME, 1, 2); tube(m, [0, 1.052, 1.30], [0, .985, 1.90], .008, .010, 6); tube(m, [0, .955, 1.93], [0, 1.000, 1.93], .008, .008, 8); [[0, .064], [.034, .022], [0, -.034], [-.034, .022]].forEach(function (a, i, k) { var b = k[(i + 1) % 4]; tube(m, [a[0], 1.036 + a[1], 1.93], [b[0], 1.036 + b[1], 1.93], .0062, .0062, 8); }); m.col([.75, .03, .05], 1, 0); m.quad([-.030, 1.056, 1.93], [0, 1.006, 1.93], [.030, 1.056, 1.93], [0, 1.096, 1.93], [0, 0, -1]); m.col(CHROME, 1, 2);
    // Inside: two benches, the dash, the wheel, a garland on the mirror. The first two boxes hide the top of the body, so that no yellow shows through the glass.
    m.col([.026, .021, .020], 1, 0); m.box(-.60, .60, 1.0, 1.046, -1.44, .50); m.box(-.53, .53, 1.0, 1.064, .50, .91);
    m.col([.03, .026, .022], 1, 0); m.box(-.70, .70, .40, .44, -1.3, .95); m.col(SEAT, 1, 0); m.box(-.62, .62, .44, .68, -1.20, -.70); m.box(-.55, .55, .68, 1.06, -1.30, -1.12); m.box(-.66, .66, .44, .72, -.32, .16); m.box(-.62, .62, .72, 1.12, -.42, -.26); m.col([.42, .36, .27], 1, 0); m.box(-.40, -.14, 1.09, 1.14, -.425, -.255); m.box(.14, .40, 1.09, 1.14, -.425, -.255);
    m.col([.035, .032, .03], 1, 0); m.box(-.57, .57, .80, 1.0, .66, .92); m.col([.9, .55, .15], 1, 3); m.box(.27, .42, .93, .985, .645, .66); m.col([.10, .9, .35], .5, 3); m.box(-.12, .04, .92, .99, .645, .66);
    var hub = [.34, 1.0, .50]; m.col([.03, .03, .03], 1, 0); for (i = 0; i < 16; i++) { var a = i / 16 * 6.28319, b = (i + 1) / 16 * 6.28319, R = .20, f = function (t) { return [hub[0] + Math.cos(t) * R, hub[1] + Math.sin(t) * R * .86, hub[2] + Math.sin(t) * R * .5]; }; tube(m, f(a), f(b), .012, 0, 5); } tube(m, hub, [.34, .85, .72], .02, 0, 6); tube(m, [.15, 1.0, .5], [.53, 1.0, .5], .011, 0, 5);
    m.col(CHROME, .5, 2); m.box(-.10, .10, 1.42, 1.475, .47, .485); m.col([.95, .42, .03], 1, 0); for (i = 0; i < 7; i++) { a = (i - 3) * .42; m.box(-.012 + Math.sin(a) * .055, .012 + Math.sin(a) * .055, 1.335 - Math.cos(a) * .055, 1.36 - Math.cos(a) * .055, .47, .495); }
    return m;
  }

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

  // The back door on the left, cut from the same curves as the body, standing on its hinge at HINGE.
  var HINGE = [-.80, -.14], SHELL = [[-1.42, .795, .28, 1.015, 4.6], [-.95, .81, .27, 1.03, 5.2], [0, .82, .27, 1.03, 5.4]], ROOF = [[-1.25, .70, .95, 1.34, 3.1], [-.95, .72, .96, 1.50, 3.2], [-.60, .735, .97, 1.585, 3.3], [-.22, .74, .97, 1.612, 3.3], [.15, .735, .97, 1.59, 3.3]], WING = [[-1.3, .195, .32, .95, 2.6, .678], [-.85, .14, .38, .88, 2.5, .72], [-.55, .07, .48, .76, 2.2, .775]];
  function door() {
    var K = CELLS.amby, m = mesh(), U = 14, V = 22, i, j;
    function at(st, z) { for (var i = 0; i + 2 < st.length && st[i + 1][0] < z; i++); var a = st[i], b = st[i + 1], t = cl((z - a[0]) / (b[0] - a[0])); return [0, 1, 2, 3, 4, 5].map(function (q) { return (a[q] || 0) + ((b[q] || 0) - (a[q] || 0)) * t; }); }
    function side(st, z, y, half) { var h = at(st, z), v = half ? (y - h[2]) / (h[3] - h[2]) : Math.abs((y - (h[2] + h[3]) / 2) / ((h[3] - h[2]) / 2)); return v < 0 || v > 1 ? 0 : h[5] + h[1] * Math.pow(1 - Math.pow(v, h[4]), 1 / h[4]); }
    function edge(y) { return y > 1.02 ? -.905 + .195 * Math.pow((y - 1.02) / .47, 3) : y > .80 ? -.94 : -.94 + .16 * Math.pow(Math.min((.80 - y) / .32, 1), 1.6); }
    function spotAt(u, v) { var y = .365 + v * 1.125, z = -.14 + (edge(y) + .14) * u; return [-Math.max(side(SHELL, z, y), side(ROOF, z, y, true), z < -.55 ? side(WING, z, y) : 0) - .002, y, z]; }
    function nor(u, v) { var e = .02, a = spotAt(Math.min(1, u + e), v), b = spotAt(Math.max(0, u - e), v), c = spotAt(u, Math.min(1, v + e)), d = spotAt(u, Math.max(0, v - e)), n = unit(cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - d[0], c[1] - d[1], c[2] - d[2]])); return n[0] > 0 ? [-n[0], -n[1], -n[2]] : n; }
    m.col(W1, 1, 1); for (j = 0; j < V; j++) for (i = 0; i < U; i++) [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].forEach(function (k) { var p = spotAt(k[0] / U, k[1] / V); put(m, p, nor(k[0] / U, k[1] / V), spot(K.side, cl(p[2] / K.l + .5), cl(p[1] / K.h)), .55 + .45 * cl((p[1] - .2) / .45)); });
    words(m, CELLS.w2, SHELL, -.350, .775, .345, .078, -1);
    // Its thickness, the lining and the armrest.
    m.col([.70, .36, .012], 1, 0); [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0], [1, 0, 0, 0]].forEach(function (e) { for (i = 0; i < 16; i++) { var a = spotAt(e[0] + (e[2] - e[0]) * i / 16, e[1] + (e[3] - e[1]) * i / 16), b = spotAt(e[0] + (e[2] - e[0]) * (i + 1) / 16, e[1] + (e[3] - e[1]) * (i + 1) / 16); m.quad(a, b, [b[0] + .045, b[1], b[2]], [a[0] + .045, a[1], a[2]], [0, e[0] === e[2] ? 0 : e[1] ? 1 : -1, e[0] === e[2] ? e[0] ? -1 : 1 : 0]); } });
    m.col([.15, .035, .03], 1, 0); for (j = 0; j < 10; j++) for (i = 0; i < 8; i++) { var q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(function (k) { var p = spotAt(k[0] / 8, k[1] / 10 * .575); return [p[0] + .045, p[1], p[2]]; }); m.quad(q[0], q[1], q[2], q[3], [1, .1, 0]); } m.box(-.77, -.70, .80, .84, -.74, -.30);
    m.col(CHROME, 1, 2); tube(m, [-.834, .865, -.99], [-.834, .865, -.85], .010, .014, 8);
    for (i = 0; i < m.n; i++) { m.f[i * 9] -= HINGE[0]; m.f[i * 9 + 2] -= HINGE[1]; } return m;
  }

  // name: [how many at once, walks or not, maker]
  var LIST = {
    hero: [1, 0, function () { return amby(true); }], door: [1, 0, door], lights: [1, 0, function () { return extras('lights'); }], tied: [1, 0, function () { return extras('tied'); }], kite: [40, 0, function () { return extras('kite'); }],
    amby: [40, 0, function () { return amby(); }], amby2: [90, 0, function () { return amby(false, true); }], hatch: [36, 0, function () { return hatch(); }], hatch2: [80, 0, function () { return hatch(true); }], auto: [24, 0, function () { return auto(); }], auto2: [50, 0, function () { return auto(true); }], bus: [8, 0, function () { return coach('bus'); }], mini: [10, 0, function () { return coach('mini'); }], tram: [6, 0, function () { return coach('tram'); }],
    fairwheel: [1, 0, fairWheel], cabin: [12, 0, cabin], coin: [60, 0, coin], ball: [1, 0, football], hour: [6, 0, function () { return hand(1.02, .11); }], minute: [6, 0, function () { return hand(1.55, .075); }],
dog: [16, 1, dog]
  };
  // People come in three sizes of detail: 1 to look in the eye, plain across the street, 2 down the road. U: with an umbrella up.
  [['man', 30, 70, 240], ['kurta', 24, 60, 160], ['sari', 24, 60, 160], ['miss', 20, 50, 130], ['bag', 14, 40, 90], ['porter', 8, 16, 40], ['manU', 14, 30, 110], ['kurtaU', 12, 24, 70], ['sariU', 12, 24, 70], ['missU', 12, 24, 70]].forEach(function (k) { var u = k[0].slice(-1) === 'U', kind = u ? k[0].slice(0, -1) : k[0]; ['1', '', '2'].forEach(function (e, i) { LIST[k[0] + e] = [k[1 + i], 1, function () { return F.person(kind, 2 - i, u); }]; }); });
  ['cap', 'balloon', 'shawl'].forEach(function (k) { LIST[k] = [60, 1, function () { return F.extra(k, 1); }]; LIST[k + '2'] = [160, 1, function () { return F.extra(k, 0); }]; });
  // The close ones are made once the street is up and running.
  var LATER = Object.keys(LIST).filter(function (k) { return /^(man|kurta|sari|miss|bag|porter)U?1$/.test(k); });
  function make(name) { whole = /[^1]2$/.test(name); var l = LIST[name], m = l[2](); return { mover: name, buf: m.buf.slice(0, m.n * S.STRIDE), n: m.n, max: l[0], walk: !!l[1] }; }
  root.Movers = { CELLS: CELLS, SIZE: SIZE, LIST: LIST, LATER: LATER, HINGE: HINGE, make: make, mesh: mesh, put: put, tube: tube, spot: spot };
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Movers;
