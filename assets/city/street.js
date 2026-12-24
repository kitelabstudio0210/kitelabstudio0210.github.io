/* What stands between the houses: the ground itself, kerbs, lamps, trees,
   stalls, carts, rickshaws and the festival lights strung overhead. */
(function (root) {
  'use strict';
  if (!root.Houses && typeof require !== 'undefined') require('./houses.js');
  var S = root.Shapes, Plan = root.Plan, H = root.Houses, IRON = S.IRON, DARK = S.DARK, CLOTH = H.CLOTH;
  var WOOD = [.20, .12, .065], TIN = [.36, .37, .37], BAMBOO = [.52, .40, .20];

  /* ---------- the ground ----------
     kinds: 0 road, 1 open tarmac, 2 pavement, 3 grass, 4 zebra, 5 brick path,
     6 painted kerb, 7 tram rail, 8 worn earth. */
  function ground(P) {
    var g = new S.Mesh(6000), UP = [0, 1, 0]; g.at(0, 0, 0, 1, 0); g.col([1, 1, 1]);
    // Corners as x, z; the local z of the frame points south, so it is flipped here once.
    function flat(x0, x1, z0, z1, y, kind, uv, a, b) { g.mat(kind).ext(a || 0, b || 0, 0, 0); g.quad([x0, y, -z0], [x1, y, -z0], [x1, y, -z1], [x0, y, -z1], UP, uv || [x0, z0, x1, z1]); }
    flat(-146, 196, -196, 182, -.012, 1); flat(-341, -300, 41, 109, -.012, 1);
    P.roads.forEach(function (r) {
      for (var i = 0; i + 1 < r.stops.length; i++) {
        var a = r.stops[i], b = r.stops[i + 1], oa = r.v ? a.h : a.v, ob = r.v ? b.h : b.v, u0 = (r.v ? a.z : a.x), u1 = (r.v ? b.z : b.x), e0, e1; u0 += oa ? (u1 > u0 ? oa.hw : -oa.hw) : 0; u1 -= ob ? (u1 > u0 ? ob.hw : -ob.hw) : 0; e0 = Math.min(u0, u1); e1 = Math.max(u0, u1); if (e1 - e0 < 2) continue;
        // across runs from kerb to kerb, along from one junction to the next
        g.mat(0).ext(r.hw / 16, r.id === 'lane' ? 1 : 0, Math.min(1, (e1 - e0) / 255), 0); var h = r.hw, c = r.at, L = e1 - e0;
        if (r.v) { g.v(c - h, 0, -e0, 0, 1, 0, -h, 0); g.v(c + h, 0, -e0, 0, 1, 0, h, 0); g.v(c + h, 0, -e1, 0, 1, 0, h, L); g.v(c - h, 0, -e1, 0, 1, 0, -h, L); } else { g.v(e0, 0, -(c - h), 0, 1, 0, h, 0); g.v(e1, 0, -(c - h), 0, 1, 0, h, L); g.v(e1, 0, -(c + h), 0, 1, 0, -h, L); g.v(e0, 0, -(c + h), 0, 1, 0, -h, 0); }
        if (r.id === 'lane') continue; [[e0 + 1.6, oa], [e1 - 4.6, ob]].forEach(function (z) { if (!z[1]) return; if (r.v) flat(c - h + .3, c + h - .3, z[0], z[0] + 3, .006, 4, [0, 0, 2 * h - .6, 3]); else { g.mat(4).ext(0); g.v(z[0], .006, -(c - h + .3), 0, 1, 0, 0, 0); g.v(z[0] + 3, .006, -(c - h + .3), 0, 1, 0, 0, 3); g.v(z[0] + 3, .006, -(c + h - .3), 0, 1, 0, 2 * h - .6, 3); g.v(z[0], .006, -(c + h - .3), 0, 1, 0, 2 * h - .6, 0); } });
      }
    });
    P.nodes.forEach(function (n) { if (n.v) flat(n.x - n.v.hw, n.x + n.v.hw, n.z - n.h.hw, n.z + n.h.hw, 0, 1); });
    function kerbed(x0, x1, z0, z1, rad, kind, opt) {
      opt = opt || {}; var p = [], K = .16, c = [[x1 - rad, z1 - rad, 0], [x0 + rad, z1 - rad, 1], [x0 + rad, z0 + rad, 2], [x1 - rad, z0 + rad, 3]], n = rad > .2 ? 5 : 0, i, j; c.forEach(function (q) { for (j = 0; j <= n; j++) { var t = (q[2] + (n ? j / n : .5)) * Math.PI / 2; p.push(n ? [q[0] + Math.cos(t) * rad, q[1] + Math.sin(t) * rad, Math.cos(t), Math.sin(t)] : [q[2] === 0 || q[2] === 3 ? x1 : x0, q[2] < 2 ? z1 : z0, 0, 0]); } });
      var mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, m = p.length; g.mat(kind).ext(0); for (i = 0; i < m; i += 2) { var a = p[i], b = p[(i + 1) % m], d = p[(i + 2) % m]; g.v(mx, K, -mz, 0, 1, 0, mx, mz); [a, b, d].forEach(function (q) { g.v(q[0], K, -q[1], 0, 1, 0, q[0], q[1]); }); }
      if (opt.bare) return; var run = 0; g.mat(6); for (i = 0; i < m; i++) { a = p[i]; b = p[(i + 1) % m]; var l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; var nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, s = .24, e = l / Math.max(1, Math.round(l / 24)), t0; for (t0 = 0; t0 < l - .01; t0 += e) { var A = [a[0] + (b[0] - a[0]) * t0 / l, a[1] + (b[1] - a[1]) * t0 / l], B = [a[0] + (b[0] - a[0]) * (t0 + e) / l, a[1] + (b[1] - a[1]) * (t0 + e) / l]; g.quad([A[0], -.01, -A[1]], [B[0], -.01, -B[1]], [B[0], K + .004, -B[1]], [A[0], K + .004, -A[1]], [nx, 0, -nz], [run + t0, 0, run + t0 + e, .17], .7, 1); g.quad([A[0], K + .004, -A[1]], [B[0], K + .004, -B[1]], [B[0] - nx * s, K + .004, -(B[1] - nz * s)], [A[0] - nx * s, K + .004, -(A[1] - nz * s)], UP, [run + t0, .17, run + t0 + e, .41]); } run += l; }
    }
    P.blocks.forEach(function (b) { if (b.kind === 'maidan') { kerbed(b.x0, b.x1, b.z0, b.z1, 4, 2); flat(b.x0 + 2.6, b.x1 - 2.6, b.z0 + 2.6, b.z1 - 2.6, .166, 3); } else kerbed(b.x0, b.x1, b.z0, b.z1, b.kind === 'city' ? 3.4 : 0, b.kind === 'river' ? 5 : 2); });
    // Paths over the Maidan: to the fair, along the Memorial's water, and the football ground.
    var M = P.memorial, W = P.wheel, F = P.pitch; flat(W.x + 5, 1, W.z - 4.6, W.z + 4.6, .172, 5); flat(W.x - 13, W.x + 13, W.z - 11, W.z + 11, .170, 5); flat(M.x - 34, M.x + 34, M.z - 21, M.z + 38, .170, 5); flat(M.x - 3.5, M.x + 3.5, M.z + 38, 62, .169, 5); [[-27, -5], [5, 27]].forEach(function (s) { flat(M.x + s[0], M.x + s[1], M.z + 23, M.z + 36, .176, 10); }); flat(F.x - F.w / 2, F.x + F.w / 2, F.z - F.d / 2, F.z + F.d / 2, .170, 9, [-F.w / 2, -F.d / 2, F.w / 2, F.d / 2]); flat(-121, -60, -46.5, -43.5, .168, 5);
    // The bridge's footways and the far bank.
    [[64.4, 67], [83, 85.6]].forEach(function (z) { kerbed(-300, -137, z[0], z[1], 0, 2); }); kerbed(-341, -336, 41, 109, 0, 2); var I = P.isle; kerbed(I.x0, I.x1, I.z0, I.z1, 1.5, 2); flat(I.x0 + 2.4, I.x1 - 2.4, I.z0 + 2.4, I.z1 - 2.4, .166, 3);
    // Tram lines.
    var t = P.tram.path, m = t.length; g.mat(7).ext(0); [-.72, .72].forEach(function (o) { for (var i = 0; i < m; i++) { var a = t[i], b = t[(i + 1) % m], p = t[(i + m - 1) % m], n = t[(i + 2) % m], f = function (u, v) { var l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l]; }, na = f(p, b), nb = f(a, n), w = .045; g.quad([a[0] + na[0] * (o - w), .008, -(a[1] + na[1] * (o - w))], [a[0] + na[0] * (o + w), .008, -(a[1] + na[1] * (o + w))], [b[0] + nb[0] * (o + w), .008, -(b[1] + nb[1] * (o + w))], [b[0] + nb[0] * (o - w), .008, -(b[1] + nb[1] * (o - w))], UP, [0, 0, 1, 1]); } });
    return g;
  }

  /* ---------- lamps and trees ---------- */
  function lamp(q, l) {
    var T = q.thing, F = q.thingF, green = l.kind === 'trident' ? [.05, .13, .24] : [.12, .13, .13], on = function (x, y, z, w, h) { T.col(l.c, 1, 3).ext(1); T.box(x - w, x + w, y - h, y + h, z - w, z + w, ''); T.mat(0).ext(0); };
    q.at(l.x, .16, l.z, -l.nz, l.nx); T.col(green, 1, 0);
    if (l.kind === 'trident') {
      T.lathe(0, 0, [[.17, 0], [.17, .5], [.12, .58], [.10, 1.1], [.06, 1.25], [.052, 6.7]], 7, .7); F.col(green, 1, 0); F.rod([-.66, 6.35, 0], [.66, 6.35, 0], .03); [-.66, .66].forEach(function (x) { F.rod([x, 6.35, 0], [x, 6.7, 0], .024); F.rod([0, 5.8, 0], [x * .8, 6.35, 0], .018); });
      [[-.66, 6.9], [.66, 6.9], [0, 7.05]].forEach(function (p) { T.col(l.c, 1, 3).ext(.9); T.lathe(p[0], 0, [[.06, p[1] - .16], [.15, p[1] - .05], [.16, p[1] + .05], [.07, p[1] + .2], [0, p[1] + .22]], 7); T.mat(0).ext(0); F.col(green, 1, 0).lathe(p[0], 0, [[.13, p[1] + .17], [.02, p[1] + .32], [0, p[1] + .38]], 6); q.bulb(p[0], p[1], 0, 1.15, l.c, .95); });
    } else if (l.kind === 'globe') {
      T.col([.05, .07, .07], 1, 0).lathe(0, 0, [[.17, 0], [.17, .3], [.10, .42], [.06, .8], [.055, 3.35], [.12, 3.45]], 7, .75); T.col(l.c, 1, 3).ext(.9).lathe(0, 0, [[.10, 3.45], [.23, 3.62], [.25, 3.78], [.16, 3.98], [0, 4.05]], 8); T.mat(0).ext(0); q.bulb(0, 3.78, 0, 1.0, l.c, 1.05);
    } else { T.lathe(0, 0, [[.12, 0], [.12, .9], [.07, 1.0], [.05, 7.3]], 7, .7); F.col(green, 1, 0).rod([0, 7.2, 0], [0, 7.5, 1.7], .032); T.col(green, 1, 0).box(-.16, .16, 7.42, 7.56, 1.2, 1.95, 'b'); T.col(l.c, 1, 3).ext(1); T.box(-.13, .13, 7.38, 7.42, 1.25, 1.9, 't'); T.mat(0).ext(0); q.bulb(0, 7.36, 1.58, 1.75, l.c, 1.25); }
  }
  // Three trees every Kolkata street knows: the rain tree that forks low and spreads wide, the narrow debdaru, and the royal palm.
  var BARK = [.105, .078, .058];
  function tree(q, t) {
    var R = Plan.rng(t.seed * 1e6 | 0), T = q.thing, F = q.thingF, L = q.leaf, r = t.r, h = t.h, i, j, a, c, s, d; q.at(t.x, .1, t.z, 1, 0);
    // A clump of leaves. All four corners stand in one place and open out towards whoever is looking (WIND in look.js). ext: tone, which corner, size.
    function clump(x, y, z, size, n, low, tall) { var u = R() * 7, v = R() * 7, tone = R(), w = size * .28; L.col([1, 1, 1]).mat(0); [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (k) { var m = S.unit([n[0], n[1] + k[1] * 1.3 - .8, n[2]]); L.ext(tone, k[0], k[1], size / 2.55); L.v(x, y, z, m[0], m[1], m[2], u + k[0] * w * (tall || 1), v + k[1] * w, low); }); }
    // The foot is painted white with a band of red earth, the way the city marks its trees.
    function foot(r0) { T.col([.60, .58, .53], 1, 0).lathe(0, 0, [[r0 * 1.5 + .02, .01], [r0 * 1.12 + .02, .34], [r0 + .02, .82]], 8, .6); T.col([.30, .075, .035], 1, 0).lathe(0, 0, [[r0 + .021, .82], [r0 * .96 + .02, 1.02]], 8); T.col(BARK, 1, 0); }
    if (t.kind === 'palm') {
      h *= 1.32; T.col([.30, .285, .26], 1, 0).lathe(0, 0, [[.36, 0], [.25, .4], [.19, 1.6], [.225, h * .5], [.165, h * .9], [.15, h]], 9, .8); T.col([.10, .19, .055], 1, 0).lathe(0, 0, [[.17, h - .02], [.155, h + .7], [.07, h + 1.35]], 8); foot(.24);
      for (i = 0; i < 15; i++) {
        a = i * 2.4 + R() * .5; c = Math.cos(a); s = Math.sin(a); var up = i / 14, len = 2.9 + R() * .7, rise = .4 + up * 2.3, fall = 2.5 + (1 - up) * 1.2 + R() * .5, at = function (k) { return [c * len * k * (1 - .14 * k * (1 - up)), h + 1.1 + rise * k - fall * k * k, s * len * k]; }, wide = [.10, .52, .60, .06], P = [0, .36, .72, 1].map(at), n = S.unit([c * .5, -.75, s * .5]);
        L.col([1, 1, 1]).mat(1).ext(R()); for (j = 0; j < 3; j++) [-1, 1].forEach(function (e) { var A = P[j], B = P[j + 1], w0 = wide[j], w1 = wide[j + 1], u0 = j / 3 * len, u1 = (j + 1) / 3 * len; L.v(A[0], A[1], A[2], n[0], n[1], n[2], u0, 0, 1); L.v(B[0], B[1], B[2], n[0], n[1], n[2], u1, 0, 1); L.v(B[0] - s * w1 * e, B[1] - w1 * .62, B[2] + c * w1 * e, n[0], n[1], n[2], u1, 1, .8); L.v(A[0] - s * w0 * e, A[1] - w0 * .62, A[2] + c * w0 * e, n[0], n[1], n[2], u0, 1, .8); });
      }
      return;
    }
    if (t.kind === 'tall') {
      h *= 1.28; T.col(BARK, 1, 0).lathe(0, 0, [[.26, 0], [.17, .5], [.12, h * .5], [.03, h]], 7, .7); foot(.16);
      for (i = 0; i < 24; i++) { d = i / 23; a = i * 2.4 + R(); var wd = Math.min(1, .55 + d * 2.2) * (1.12 - .92 * d * d); clump(Math.cos(a) * .52 * wd, 1.9 + (h - 1.7) * d, Math.sin(a) * .52 * wd, .50 + .72 * wd, [Math.cos(a) * .9, .05, Math.sin(a) * .9], .74 + .26 * d, 1.9); }
      return;
    }
    var lean = [(R() - .5) * .9, (R() - .5) * .9], fork = h * (.31 + R() * .07), arms = r > 4 ? 6 : 5, core = [lean[0], h - r * .42, lean[1]], leaf = function (x, y, z, size, low) { clump(x, y, z, size, S.unit([x - core[0], (y - core[1]) * 1.15, z - core[2]]), low); };
    T.col(BARK, 1, 0).lathe(0, 0, [[.48, 0], [.30, .4], [.235, 1.3], [.21, fork]], 8, .7); T.rod([0, fork - .25, 0], [lean[0] * .8, h + r * .05, lean[1] * .8], .12, .8, .035); foot(.27);
    for (i = 0; i < arms; i++) {
      a = i / arms * 6.283 + R() * .7; c = Math.cos(a); s = Math.sin(a); var out = r * (.60 + R() * .20), end = [lean[0] + c * out, h - r * .06 + R() * r * .22, lean[1] + s * out], bend = [c * out * (.52 + R() * .16), fork + (h - fork) * (.40 + R() * .18), s * out * (.52 + R() * .16)], from = [0, fork - .3, 0], thick = .135, mid;
      for (j = 1; j < 4; j++) { var k = j / 3, to = [0, 1, 2].map(function (e) { return (1 - k) * (1 - k) * [0, fork - .3, 0][e] + 2 * k * (1 - k) * bend[e] + k * k * end[e]; }); T.rod(from, to, thick, .8, thick * .68); thick *= .68; from = to; if (j === 2) mid = to; }
      var b = a + (R() < .5 ? -1 : 1) * (.45 + R() * .3), twig = [lean[0] + Math.cos(b) * out * .78, h + r * (.16 + R() * .16), lean[1] + Math.sin(b) * out * .78]; F.col(BARK, 1, 0).rod(mid, twig, .055, .8, .02);
      leaf(end[0], end[1], end[2], r * (.32 + R() * .07), .82); leaf(twig[0], twig[1], twig[2], r * (.31 + R() * .07), .95);
    }
    // The crown: a wide shallow dome, a little flat underneath where the lamps reach it.
    for (i = 0; i < 13; i++) { a = i * 2.4 + R(); d = Math.sqrt((i + .4) / 13) * .84; leaf(lean[0] + Math.cos(a) * d * r, h + r * (.40 * (1 - d * d) + (R() - .5) * .16), lean[1] + Math.sin(a) * d * r, r * (.29 + R() * .09), 1); }
    for (i = 0; i < 5; i++) { a = i * 1.257 + R(); d = .22 + R() * .34; leaf(lean[0] + Math.cos(a) * d * r, h - r * (.10 + R() * .08), lean[1] + Math.sin(a) * d * r, r * (.25 + R() * .08), .74); }
  }

  /* ---------- stalls, carts and pavement clutter ---------- */
  function canopy(q, w, d, y0, y1, c, stripe) { // a cloth or tarpaulin on four poles; sags a little in the middle
    var T = q.thing; T.col(c, 1, stripe ? 1 : 0).ext(.5); T.quad([-w / 2, y0, d], [w / 2, y0, d], [w / 2, y1, 0], [-w / 2, y1, 0], S.unit([0, 1, .35]), [0, 0, w, d], .9, 1); T.quad([-w / 2, y1, 0], [w / 2, y1, 0], [w / 2, y0 + .1, -d], [-w / 2, y0 + .1, -d], S.unit([0, 1, -.35]), [0, 0, w, d], 1, .9); T.quad([-w / 2, y0 - .16, d], [w / 2, y0 - .16, d], [w / 2, y0, d], [-w / 2, y0, d], [0, 0, 1], [0, 0, w, .16]); T.quad([w / 2, y0 - .06, -d], [-w / 2, y0 - .06, -d], [-w / 2, y0 + .1, -d], [w / 2, y0 + .1, -d], [0, 0, -1], [0, 0, w, .16]); T.mat(0).ext(0);
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(function (k) { q.thingF.col(BAMBOO, .8, 0).rod([k[0] * (w / 2 - .06), 0, k[1] * (d - .06)], [k[0] * (w / 2 - .06), y0 + .05, k[1] * (d - .06)], .024, .8); });
  }
  function stall(q, p) {
    var w = p.w, hw = w / 2, F = q.thingF, T = q.thing, P = q.sheetF, W = [1, 1, 1], c = CLOTH[p.tint], pics = function (y0, y1, z0, z1, x0, x1, k) { P.col(W).mat(0).ext(.10, 0, 0, 0); P.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], S.unit([0, z0 - z1, y1 - y0]), S.sheet('goods' + k)); };
    q.at(p.x, .16, p.z, -p.nz, p.nx);
    if (p.sells === 'books' || p.sells === 'magazines') {
      T.col(c, .8, 0).box(-hw, hw, 0, .72, -.55, .5, ''); [1, -1].forEach(function (s) { P.col(W).mat(0).ext(.10); if (s > 0) P.quad([-hw, .74, .5], [hw, .74, .5], [hw, 1.95, .06], [-hw, 1.95, .06], S.unit([0, .4, .9]), S.sheet('goods' + p.ware)); else P.quad([hw, .74, -.55], [-hw, .74, -.55], [-hw, 1.95, -.02], [hw, 1.95, -.02], S.unit([0, .4, -.9]), S.sheet('goods' + p.ware)); }); T.col(WOOD).box(-hw, -hw + .06, .72, 1.95, -.5, .5, ''); T.box(hw - .06, hw, .72, 1.95, -.5, .5, ''); canopy(q, w + .5, 1.0, 2.22, 2.5, [[.03, .12, .36], [.42, .30, .05], [.03, .12, .36], [.05, .24, .16], [.03, .12, .36], [.4, .08, .08]][p.tint]);
    } else if (p.sells === 'clothes' || p.sells === 'flowers' || p.sells === 'bangles') {
      T.col(WOOD, 1, 0).box(-hw, hw, 0, .62, -.5, .5, ''); pics(.62, 1.0, .5, .1, -hw, hw, p.sells === 'clothes' ? 2 : p.ware); P.col(W).ext(.12, 0, 0, 0); P.pic('goods' + p.ware, -hw, hw, .95, 2.15, .02); P.quad([hw, .7, -.5], [-hw, .7, -.5], [-hw, 2.15, -.42], [hw, 2.15, -.42], [0, 0, -1], S.sheet('goods' + p.ware)); canopy(q, w + .5, 1.0, 2.25, 2.55, c, 1);
    } else if (p.sells === 'fruit' || p.sells === 'spice') {
      [0, 1].forEach(function (i) { T.col(WOOD, 1.2, 0).box(-hw, hw, 0, .42 + i * .3, .1 - i * .52, .62 - i * .52, ''); pics(.42 + i * .3, .62 + i * .34, .62 - i * .52, .1 - i * .52, -hw, hw, 3); }); P.quad([hw, .4, -.44], [-hw, .4, -.44], [-hw, 1.05, -.42], [hw, 1.05, -.42], [0, 0, -1], S.sheet('goods3')); canopy(q, w + .5, 1.0, 2.15, 2.5, c, p.seed > .5);
      F.col([.30, .22, .04], 1, 0); for (var i = 0; i < 3; i++) F.lathe(-hw + .4 + i * .6, .3, [[.02, 1.62], [.10, 1.72], [.08, 1.95], [0, 2.1]], 5);
    } else if (p.sells === 'phuchka') {
      T.col([.5, .09, .08], 1, 0).box(-.72, .72, .55, .98, -.45, .45, ''); T.col([.46, .34, .16]).lathe(0, 0, [[.56, .98], [.66, 1.34]], 12); F.col([.72, .52, .24]).lathe(0, 0, [[.64, 1.30], [.5, 1.5], [.2, 1.62], [0, 1.64]], 10); P.col(W).mat(0).ext(.3).pic('s1', -.42, .42, .16, .98, .46); P.quad([.42, .16, -.46], [-.42, .16, -.46], [-.42, .98, -.46], [.42, .98, -.46], [0, 0, -1], S.sheet('s1')); [-.55, .55].forEach(function (x) { wheel(F, x, .28, 0, .28); }); umbrella(q, 0, 0, 2.35, 1.35, c);
    } else { // tea or rolls: a counter, a stove, a kettle and a bench
      T.col([.10, .24, .30], 1, 0).box(-hw, hw, 0, .86, -.42, .42, ''); F.col(TIN).box(-hw - .04, hw + .04, .86, .92, -.46, .46, ''); P.col(W).mat(0).ext(.12).pic('goods5', -hw, hw, .06, .84, .43); P.quad([hw, .06, -.43], [-hw, .06, -.43], [-hw, .84, -.43], [hw, .84, -.43], [0, 0, -1], S.sheet('goods5'));
      q.thing.col([1, .30, .05], 1, 3).ext(.7).box(-hw + .2, -hw + .56, .92, .96, -.18, .18, 'b'); q.thing.mat(0).ext(0); F.col([.42, .42, .42], 1, 2).lathe(-hw + .38, 0, [[.16, .97], [.19, 1.06], [.15, 1.2], [.05, 1.26], [0, 1.3]], 9); F.rod([-hw + .54, 1.1, 0], [-hw + .72, 1.24, 0], .018); F.col([.46, .20, .10], 1, 0); for (i = 0; i < 6; i++) F.lathe(.1 + (i % 3) * .14, .12 + Math.floor(i / 3) * .14, [[.03, .92], [.045, 1.02]], 5); canopy(q, w + .5, 1.0, 2.2, 2.5, p.tint % 2 ? [.03, .12, .36] : c, 0); F.col(WOOD, 1, 0).box(-hw, hw, .40, .45, 1.0, 1.26, ''); [-hw + .1, hw - .1].forEach(function (x) { F.box(x - .03, x + .03, 0, .4, 1.05, 1.2, 'tb'); });
    }
    F.col(DARK, 1, 0).rod([0, 2.5, 0], [0, 2.12, .12], .01); q.bulb(0, 2.06, .12, 1.15, [1, .70, .36], 1.35); q.thing.col([1, .8, .5], 1, 3).ext(1).box(-.04, .04, 2.02, 2.12, .08, .16, ''); q.thing.mat(0).ext(0);
  }
  function umbrella(q, x, z, y, r, c) { q.thingF.col([.3, .3, .3], 1, 0).rod([x, 0, z], [x, y + .3, z], .022); for (var i = 0; i < 8; i++) { var a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832; q.thing.col(i % 2 ? c : [.78, .74, .66], 1, 0); q.thing.tri([x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x, y + .52, z], S.unit([Math.cos((a + b) / 2) * .4, 1, Math.sin((a + b) / 2) * .4])); } }
  // A spoked wheel in the y-z plane at x.
  function wheel(m, x, y, z, r, c) { var n = 14; m.col(c || [.05, .05, .05], 1, 0); for (var i = 0; i < n; i++) { var a = i / n * 6.2832, b = (i + 1) / n * 6.2832; m.rod([x, y + Math.sin(a) * r, z + Math.cos(a) * r], [x, y + Math.sin(b) * r, z + Math.cos(b) * r], r * .055); if (i % 2) m.rod([x, y, z], [x, y + Math.sin(a) * r, z + Math.cos(a) * r], r * .02); } }
  function rickshaw(q, p) { // the hand-pulled kind, tipped forward on its shafts
    var F = q.thing, G = q.thingF; q.at(p.x, .16, p.z, p.nx, 0); [-.52, .52].forEach(function (z) { G.rod([0, .56, z], [0, .56, z], .01); for (var i = 0, n = 16; i < n; i++) { var a = i / n * 6.2832, b = (i + 1) / n * 6.2832; G.col([.20, .10, .05], 1, 0).rod([Math.cos(a) * .56, .56 + Math.sin(a) * .56, z], [Math.cos(b) * .56, .56 + Math.sin(b) * .56, z], .03); if (i % 2) G.rod([0, .56, z], [Math.cos(a) * .56, .56 + Math.sin(a) * .56, z], .014); } G.col([.24, .12, .05]).rod([-.3, .74, z * .8], [2.1, .10, z * .62], .03); });
    F.col([.44, .04, .05], 1, 0).box(-.38, .42, .70, .92, -.42, .42, ''); F.box(-.52, -.36, .88, 1.5, -.42, .42, ''); F.col([.10, .07, .05]).box(.40, .72, .46, .52, -.36, .36, ''); G.col([.55, .40, .10]).box(-.40, .44, .92, .96, -.44, -.38, ''); G.box(-.40, .44, .92, .96, .38, .44, '');
    for (var i = 0; i < 5; i++) { var a = .6 + i * .42, b = a + .42, f = function (t) { return [-.30 - Math.cos(t) * .62, 1.18 + Math.sin(t) * .62]; }, u = f(a), v = f(b); F.col([.035, .035, .04], 1, 0).quad([u[0], u[1], -.46], [u[0], u[1], .46], [v[0], v[1], .46], [v[0], v[1], -.46], S.unit([-Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0]), null, .8); }
  }
  function prop(q, p) {
    var F = q.thingF, T = q.thing; if (p.kind === 'stall') return stall(q, p); if (p.kind === 'rickshaw') return rickshaw(q, p); q.at(p.x, .16, p.z, -p.nz, p.nx);
    if (p.kind === 'box') { F.col([.13, .20, .16], 1, 0).box(-.42, .42, .12, 1.25, -.2, .2, ''); q.sheetF.col([1, 1, 1], .9).mat(0).ext(0).pic('bill' + (p.seed < .5 ? 0 : 1), -.32, .32, .36, 1.0, .21); }
    else if (p.kind === 'post') F.col([.42, .025, .02], 1, 2).lathe(0, 0, [[.24, 0], [.24, .14], [.19, .18], [.19, 1.18], [.25, 1.22], [.25, 1.3], [.14, 1.42], [0, 1.48]], 10, .6);
    else if (p.kind === 'pump') { F.col([.05, .22, .14], 1, 0).lathe(0, 0, [[.10, 0], [.08, .1], [.08, .8], [.12, .84], [.10, 1.0], [0, 1.08]], 8, .6); F.rod([0, 1.0, 0], [-.55, .62, 0], .025); F.rod([0, .74, 0], [.26, .66, 0], .035); F.col([.30, .30, .29]).box(-.6, .6, -.02, .06, -.5, .5, 'b'); }
    else if (p.kind === 'bin') F.col([.05, .22, .42], 1, 0).lathe(0, 0, [[.22, .1], [.28, .9], [.30, .95]], 9, .6);
    else if (p.kind === 'bench') { F.col(WOOD, 1.4, 0).box(-.9, .9, .42, .48, -.22, .22, ''); F.box(-.9, .9, .62, .9, -.26, -.21, ''); [-.7, .7].forEach(function (x) { F.col(IRON, 2).box(x - .04, x + .04, 0, .44, -.22, .22, ''); F.box(x - .03, x + .03, .44, .9, -.28, -.24, ''); }); }
    else if (p.kind === 'bags') { // suitcases, bedrolls and sacks, waiting for a train
      var R = Plan.rng(p.seed * 1e6 | 0), hue = [[.05, .12, .26], [.34, .05, .05], [.10, .10, .11], [.30, .17, .07], [.05, .24, .20], [.40, .30, .10]]; [[-.42, 0, 0], [.36, .05, 0], [-.30, 0, 1], [.42, -.05, 1], [.02, .02, 2]].forEach(function (s, i) { var w = .27 + R() * .12, h = .24 + R() * .16, y = [0, .36, .66][s[2]], c = hue[Math.floor(R() * 6)]; if (i === 1 || i === 4) { T.col([.36, .28, .17], 1, 0).lathe(s[0], s[1], [[.18, y], [.30, y + .08], [.32, y + .26], [.16, y + .42], [.07, y + .48], [.11, y + .56]], 8, .6); return; } T.col(c, 1, 0).box(s[0] - w, s[0] + w, y, y + h, s[1] - .22, s[1] + .22, ''); F.col([.42, .34, .16], 1, 0); [-.5, .5].forEach(function (e) { F.box(s[0] + e * w - .02, s[0] + e * w + .02, y - .004, y + h + .006, s[1] - .228, s[1] + .228, ''); }); F.rod([s[0] - .08, y + h + .05, s[1]], [s[0] + .08, y + h + .05, s[1]], .014); });
    }
    else if (p.kind === 'booth') { // where you pay for a taxi before you get in one
      T.col([.52, .32, .02], 1, 0).box(-1.2, 1.2, 0, 1.0, -1.1, 1.1, 'b'); T.col([.05, .13, .30], 1, 0).box(-1.2, 1.2, 2.15, 2.5, -1.1, 1.1, ''); T.col([.52, .32, .02], 1, 0); [[-1.1, 1.0], [1.1, 1.0], [-1.1, -1.0], [1.1, -1.0]].forEach(function (e) { T.box(e[0] - .1, e[0] + .1, 1.0, 2.15, e[1] - .1, e[1] + .1, 'tb'); }); T.col([.10, .09, .08], 1, 0).box(-1.5, 1.5, 2.5, 2.62, -1.45, 1.5, ''); S.pane(q, -1.0, 1.0, 1.0, 2.15, 1.06, 26, .3, 0, 0); T.col([.16, .10, .05], 1, 0).box(-1.2, 1.2, .98, 1.04, 1.1, 1.36, '');
      q.sheet.col([1, 1, 1], .7).mat(0).ext(.22, 0, 1); q.sheet.pic('stn0', -1.45, 1.45, 2.66, 3.39, 1.42); q.sheet.quad([1.45, 2.66, -1.40], [-1.45, 2.66, -1.40], [-1.45, 3.39, -1.40], [1.45, 3.39, -1.40], [0, 0, -1], S.sheet('stn0')); q.sheet.ext(0); T.col([.05, .05, .06], 1, 0).box(-1.5, 1.5, 2.62, 3.43, -1.38, 1.40, 'b'); q.bulb(0, 2.35, 1.3, .9, [1, .74, .42], .7);
    }
    else if (p.kind === 'balloons') { // a balloon seller's pole, and in December red caps lower down
      var A = [[.60, .025, .04], [.025, .14, .50], [.62, .38, .02], [.03, .34, .13], [.56, .09, .32], [.60, .18, .02], [.28, .07, .44]], Q = Plan.rng(p.seed * 1e6 | 0); F.col(BAMBOO, 1, 0).rod([0, 0, 0], [0, 2.7, 0], .03);
      for (i = 0; i < 17; i++) { var g = i * 2.4, e = i > 14 ? .12 : .20 + .50 * ((i * 5 % 8) / 7), b = .19 + Q() * .055, y = 2.12 + i * .078 + Q() * .1, x = Math.cos(g) * e, z = Math.sin(g) * e; F.col([.30, .30, .30], 1, 0).rod([0, 1.55, 0], [x, y - b * 1.1, z], .004, .6); T.col(A[i % 7], 1, 2).lathe(x, z, [[.012, y - b * 1.25], [b * .36, y - b * .98], [b * .74, y - b * .60], [b * .96, y - b * .16], [b, y + b * .16], [b * .88, y + b * .54], [b * .58, y + b * .86], [.001, y + b * 1.02]], 12); }
      if (p.caps) for (i = 0; i < 9; i++) { g = i * 2.1; e = .13; y = 1.02 + i * .075; x = Math.cos(g) * e; z = Math.sin(g) * e; T.col([.46, .015, .025], 1, 0).lathe(x, z, [[.10, y], [.06, y + .15], [.001, y + .27]], 7); T.col([.72, .70, .66], 1, 0).lathe(x, z, [[.112, y - .035], [.112, y + .03]], 7); }
    }
    else if (p.kind === 'fair') { // a striped booth with prizes and bulbs round the front
      var c = CLOTH[p.tint % 6], d = CLOTH[(p.tint + 3) % 6]; T.col(c, 1, 1).ext(p.seed); T.box(-1.6, 1.6, 0, .95, -.1, .9, 'b'); T.box(-1.6, 1.6, .95, 2.6, -1.1, -1.0, ''); T.mat(0).ext(0); q.sheet.col([1, 1, 1]).mat(0).ext(.22).pic('goods' + p.ware, -1.55, 0, 1.0, 2.5, -.96); q.sheet.pic('goods' + (p.ware + 3) % 8, 0, 1.55, 1.0, 2.5, -.96); T.col(d, 1, 1).ext(p.seed); [[0, 1], [1, -1]].forEach(function (s) { T.quad([-1.8 * s[1], 2.55, 1.3 * s[1]], [1.8 * s[1], 2.55, 1.3 * s[1]], [0, 3.7, 0], [0, 3.7, 0], S.unit([0, .8, s[1]]), [0, 0, 3.6, 1.8], .85, 1); T.quad([1.8 * s[1], 2.55, 1.3 * s[1]], [1.8 * s[1], 2.55, -1.3 * s[1]], [0, 3.7, 0], [0, 3.7, 0], S.unit([s[1], .8, 0]), [0, 0, 2.6, 1.8], .85, 1); }); T.mat(0).ext(0);
      for (var i = 0; i <= 12; i++) q.bulb(-1.8 + i * .3, 2.5, 1.32, .15, Plan.HUE[i % 4], 1.9, .1 + i / 15); [-1.55, 1.55].forEach(function (x) { F.col(BAMBOO, 1, 0).rod([x, 0, .85], [x, 2.6, 1.2], .04); }); q.bulb(0, 2.35, .4, 1.3, [1, .74, .42], 1.0);
    }
  }

  /* ---------- lights over the street ---------- */
  function star(q, x, y, z, r, c, k) { // a paper star lantern: facets, lit from inside
    var T = q.thing; for (var s = 1; s > -2; s -= 2) for (var i = 0; i < 10; i++) { var a = i * .62832 + 1.5708, b = a + .62832, p = i % 2 ? r * .42 : r, e = i % 2 ? r : r * .42; T.col(c, 1, 3).ext((i % 2 ? .62 : .34) * (k || 1)); T.tri([x + Math.cos(a) * p, y + Math.sin(a) * p, z], [x + Math.cos(b) * e, y + Math.sin(b) * e, z], [x, y, z + s * r * .28], [0, 0, s]); } T.mat(0).ext(0); q.bulb(x, y, z, r * 2.3, c, .30, -1);
  }
  function line(q, l) {
    var H4 = Plan.HUE, w = l.half, F = q.thingF, i, R = Plan.rng(l.x * 31 + l.z * 7 + 5000 | 0); if (l.v) q.at(l.x, 0, l.z, 1, 0); else q.at(l.x, 0, l.z, 0, 1); // local x runs across the street
    function swag(x0, y0, x1, y1, sag, n, hues, z0, z1) { var px, py, pz; for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - Math.pow(2 * t - 1, 2), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - sag * u, z = (z0 || 0) + ((z1 || 0) - (z0 || 0)) * t; if (i % 4 === 0) { if (i) F.col([.02, .02, .02], 1, 0).rod([px, py + .05, pz], [x, y + .05, z], .010); px = x; py = y; pz = z; } q.bulb(x, y, z, .15, hues[i % hues.length], 1.9, .1 + .8 * ((i * 7) % 11) / 11); } }
    var a = H4[l.hue % 4], b = H4[(l.hue + 1) % 4], c = H4[(l.hue + 2) % 4];
    if (l.kind === 'zigzag') { swag(-w, l.y, w, l.y, .7, 34, [a, a, b], -2.6, 2.6); swag(-w, l.y, w, l.y, .7, 34, [b, c, c], 2.6, -2.6); }
    else {
      var n = 3, d = 2 * w / n; F.col([.02, .02, .02], 1, 0).rod([-w, l.y + .1, 0], [w, l.y + .1, 0], .014); for (i = 0; i < n; i++) swag(-w + i * d, l.y, -w + (i + 1) * d, l.y, l.kind === 'stars' ? .5 : 1.25, 16, l.kind === 'stars' ? [[1, .74, .40]] : i % 2 ? [b, c] : [a, b]);
      if (l.kind === 'stars') { star(q, 0, l.y - 1.75, 0, 1.15, a, 1.1); F.rod([0, l.y, 0], [0, l.y - .7, 0], .01); [-1, 1].forEach(function (s) { star(q, s * w * .56, l.y - 1.25, 0, .72, b); F.rod([s * w * .56, l.y, 0], [s * w * .56, l.y - .6, 0], .01); }); }
      else if (l.hue % 2) for (i = 1; i < n; i++) for (var j = 0; j < 7; j++) q.bulb(-w + i * d, l.y - .28 - j * .27, 0, .14, j % 2 ? a : c, 1.8, .15 + j / 9);
    }
  }
  // Paper stars on a sagging wire along the kerb. Each hangs a little askew, so some face you whichever way you go.
  function strand(q, l) {
    var F = q.thingF, len = l.x1 - l.x0, n = Math.round(len / .6), px, py; q.at(l.x0, 0, l.z, 1, 0);
    for (var i = 0; i <= n; i++) { var t = i / n, x = len * t, y = l.y - l.sag * (1 - Math.pow(2 * t - 1, 2)); if (i % 3 === 0 || i === n) { if (i) F.col([.02, .02, .02], 1, 0).rod([px, py + .04, 0], [x, y + .04, 0], .010); px = x; py = y; } q.bulb(x, y, 0, .13, [1, .74, .42], 1.5, .1 + .8 * ((i * 7) % 11) / 11); }
    l.stars.forEach(function (s, i) { var a = (i % 2 ? .5 : -.35) + l.hue * .05, r = i % 2 ? .40 : .52; q.at(s[0], 0, l.z, Math.sin(a), Math.cos(a)); F.col([.02, .02, .02], 1, 0).rod([0, s[1], 0], [0, s[1] - .3, 0], .008); star(q, 0, s[1] - .3 - r, 0, r, Plan.PAPER[s[2]], .40); });
  }
  // The bamboo towers that hold a gate of lights. The lit panel itself is drawn by the stage.
  function gate(q, p) {
    if (p.v) q.at(p.x, .16, p.z, 1, 0); else q.at(p.x, .16, p.z, 0, 1); var F = q.thing, w = p.half, top = p.art === 'title' ? 14.6 : 12.4; [-1, 1].forEach(function (s) { var x0 = s * (w - 2.6), x1 = s * (w - .5); F.col(BAMBOO, .55, 0); [x0, x1].forEach(function (x) { [-.55, .55].forEach(function (z) { F.rod([x, 0, z], [x, top, z], .05, .8); }); }); for (var y = 1.4; y < top; y += 1.7) { [-.55, .55].forEach(function (z) { q.thingF.col(BAMBOO, .5, 0).rod([x0, y, z], [x1, y, z], .035); q.thingF.rod([x0, y, z], [x1, y + 1.7, z], .028); }); q.thingF.rod([x0, y, -.55], [x0, y, .55], .03); q.thingF.rod([x1, y, -.55], [x1, y, .55], .03); } });
    F.col(BAMBOO, .5, 0); [p.y - .2, top - .4].forEach(function (y) { [-.4, .4].forEach(function (z) { F.rod([-w + .5, y, z], [w - .5, y, z], .06); }); });
  }
  // A blue enamel street name at each corner.
  function plates(P) { var N = { chow: 0, park: 1, mg: 2, college: 3, strand: 4 }, out = []; P.blocks.forEach(function (b) { if (b.kind !== 'city') return; [['s', b.x0 + 1.2, b.z0 + .5, 0, -1], ['n', b.x1 - 1.2, b.z1 - .5, 0, 1], ['w', b.x0 + .5, b.z1 - 1.6, -1, 0], ['e', b.x1 - .5, b.z0 + 1.6, 1, 0]].forEach(function (f) { var n = N[b.sides[f[0]]]; if (n !== undefined) out.push({ x: f[1], z: f[2], nx: f[3], nz: f[4], k: n }); }); }); return out; }
  function plate(q, p) { q.at(p.x, .16, p.z, -p.nz, p.nx); q.thingF.col([.10, .12, .16], 1, 0).rod([0, 0, -.04], [0, 2.9, -.04], .035); q.thingF.box(-.72, .72, 2.36, 2.84, -.03, .0, ''); q.sheetF.col([1, 1, 1]).mat(0).ext(.12).pic('name' + p.k, -.70, .70, 2.38, 2.82, .008); }

  root.Street = { ground: ground, lamp: lamp, tree: tree, prop: prop, line: line, strand: strand, gate: gate, plates: plates, plate: plate, star: star, umbrella: umbrella, wheel: wheel, canopy: canopy, BAMBOO: BAMBOO, WOOD: WOOD, TIN: TIN };
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Street;
