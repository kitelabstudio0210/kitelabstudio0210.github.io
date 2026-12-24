/* The places people come to Kolkata for: the Memorial, the bridge, the big
   wheel's frame, the monument, the pier and its steamer, Howrah station, the
   market clock, and what makes the studio and the kite shop stand out. */
(function (root) {
  'use strict';
  if (!root.Street && typeof require !== 'undefined') require('./street.js');
  var S = root.Shapes, Plan = root.Plan, unit = S.unit, IRON = S.IRON;
  var MARBLE = [.78, .76, .72], STEEL = [.20, .21, .23], BRICK = [.40, .11, .06], TEAK = [.17, .10, .055], ROPE = [.40, .33, .22], WARM = [1, .70, .36];
  // Four sides of a square plan, each with its wall running to the right as you face it.
  var SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  function around(q, x, y, z, fn) { SIDES.forEach(function (s, i) { q.at(x, y, z, s[0], s[1]); fn(i, i % 2); }); q.at(x, y, z, 1, 0); }
  function skin(q, mesh) { return { wall: mesh, glass: q.glass }; }

  /* ---------- the Memorial, all white marble ---------- */
  function memorial(q, x, z) {
    var T = q.thing, G = q.thingF, M = skin(q, T);
    function arcade(x0, x1, y0, y1, zz, n, tall, deep) { var w = (x1 - x0) / n; for (var i = 0; i < n; i++) { var a = x0 + i * w, m = a + w / 2, hw = w * .30; T.col(MARBLE, 1, 5); ox(zz); S.holed(M, a, a + w, y0, y1, m - hw, m + hw, y0 + .5, y0 + tall, deep, 1); lit(m - hw, m + hw, y0 + .5, y0 + tall, -deep); back(); } }
    var hold = [0, 0]; function ox(d) { hold = [T.ox, T.oz]; [T, q.glass].forEach(function (m) { m.ox += d * m.nx; m.oz += d * m.nz; }); } function back() { [T, q.glass].forEach(function (m) { m.ox = hold[0]; m.oz = hold[1]; }); }
    // Lamplight in the arcades: bright at the floor, fading up the vault, with a door in the middle.
    function lit(a, b, c, d, zz) { var h = d - c; [[0, .34, .30], [.34, .68, .20], [.68, 1, .11]].forEach(function (s) { T.col([1, .60, .26], 1, 3).ext(s[2]); T.face(a, b, c + h * s[0], c + h * s[1], zz); }); T.ext(0).col([.10, .055, .03], 1, 0); var w = (b - a) * .22, m = (a + b) / 2; T.box(m - w, m + w, c, c + h * .52, zz, zz + .10, 'kb'); }
    function cornice(x0, x1, y, zz, out) { T.col(MARBLE, 1.04, 5).box(x0 - out, x1 + out, y, y + .42, zz - .1, zz + out, 'k'); T.box(x0 - out * .6, x1 + out * .6, y - .34, y, zz - .1, zz + out * .6, 'k'); }
    function rail(x0, x1, y, zz) { G.col(MARBLE, 1, 5).box(x0, x1, y + .78, y + .95, zz - .16, zz + .10, 'b'); G.box(x0, x1, y, y + .14, zz - .16, zz + .10, 'b'); for (var a = x0 + .25; a < x1; a += .52) G.box(a - .07, a + .07, y + .14, y + .78, zz - .10, zz + .04, 'tbk'); }
    function column(cx, cz, y0, y1, r) { T.col(MARBLE, 1, 5).lathe(cx, cz, [[r * 1.45, y0], [r * 1.45, y0 + .25], [r * 1.05, y0 + .38], [r, y0 + .8], [r * .86, y1 - .55], [r * 1.18, y1 - .38], [r * 1.35, y1 - .2], [r * 1.35, y1]], 10); }
    function dome(cx, cz, y, r, h, n) { var p = []; for (var i = 0; i <= 9; i++) { var t = i / 9 * 1.5708; p.push([Math.cos(t) * r * (1 + .05 * Math.sin(t * 2)), y + Math.sin(t) * h]); } T.col(MARBLE, 1, 5).lathe(cx, cz, p, n); }
    q.at(x, 0, z, 1, 0); T.col(MARBLE, .8, 5).box(-29, 29, .15, 1.1, -15, 15, 'b'); T.box(-27.6, 27.6, 1.1, 1.9, -13.6, 13.6, 'b');
    [-1, 1].forEach(function (s) { for (var i = 0; i < 5; i++) { T.col(MARBLE, .72 + i * .05, 5); q.at(x, 0, z, s, 0); T.box(-7, 7, .15, .45 + i * .36, 13.4, 17.4 - i * .7, 'kb'); } });
    // Middle block, wings, corner towers.
    around(q, x, 1.9, z, function (i, end) {
      if (!end) { arcade(-20.5, -9.2, 0, 7.6, 9.4, 4, 5.4, 1.2); arcade(9.2, 20.5, 0, 7.6, 9.4, 4, 5.4, 1.2); cornice(-20.5, -9, 7.6, 9.4, .6); cornice(9, 20.5, 7.6, 9.4, .6); rail(-20.5, -9, 8.0, 9.6); rail(9, 20.5, 8.0, 9.6);
        T.col(MARBLE, 1, 5); ox(11.6); S.holed(M, -8.6, 8.6, 0, 11.8, -3.1, 3.1, .1, 9.4, 3.2, 1); lit(-3.1, 3.1, .1, 9.4, -3.2); back(); [-8.6, 8.6].forEach(function (e) { T.col(MARBLE, 1, 5).box(e - .1, e + .1, 0, 11.8, 0, 11.6, 'kbt'); }); cornice(-8.6, 8.6, 11.8, 11.6, .8); rail(-8.6, 8.6, 12.2, 11.9);
        [-7.4, -4.6, 4.6, 7.4].forEach(function (c) { column(c, 12.5, 0, 11.4, .52); }); T.col(MARBLE, 1, 5).tri([-6.4, 12.2, 11.8], [6.4, 12.2, 11.8], [0, 15.0, 11.8], [0, 0, 1]); G.col(MARBLE, 1.02, 5).rod([-6.6, 12.3, 12], [0, 15.2, 12], .22); G.rod([6.6, 12.3, 12], [0, 15.2, 12], .22); T.lathe(0, 11.6, [[.5, 15], [.32, 15.8], [.38, 16.4], [.12, 17.1], [0, 17.3]], 7); }
      else { arcade(-6.6, 6.6, 0, 7.6, 20.5, 5, 5.4, 1.2); cornice(-9, 9, 7.6, 20.5, .6); rail(-9, 9, 8.0, 20.7); }
    });
    q.at(x, 1.9, z, 1, 0); T.col(MARBLE, .9, 5).box(-20.5, 20.5, 7.4, 7.7, -9.4, 9.4, 'b'); T.box(-8.6, 8.6, 11.6, 11.9, -11.6, 11.6, 'b');
    [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) {
      var cx = x + a * 23.4, cz = z + b * 9.2; around(q, cx, 1.9, cz, function () { T.col(MARBLE, 1, 5); ox(3.1); S.holed(M, -3.1, 3.1, 0, 9.6, -1.15, 1.15, .6, 6.6, .9, 1); lit(-1.15, 1.15, .6, 6.6, -.9); back(); cornice(-3.1, 3.1, 9.6, 3.1, .5); });
      q.at(cx, 1.9, cz, 1, 0); T.col(MARBLE, 1, 5).box(-3.1, 3.1, 9.6, 10.1, -3.1, 3.1, 'b'); for (var i = 0; i < 8; i++) { var t = i / 8 * 6.2832; column(Math.cos(t) * 1.9, Math.sin(t) * 1.9, 10.1, 13.2, .20); } T.col(MARBLE, 1, 5).lathe(0, 0, [[2.5, 13.2], [2.6, 13.6], [2.2, 13.7]], 14); dome(0, 0, 13.7, 2.15, 2.5, 14); T.lathe(0, 0, [[.28, 16.1], [.12, 16.6], [.2, 16.9], [0, 17.6]], 7); q.bulb(0, 17.6, 0, .5, WARM, 2.4);
    }); });
    // The great dome on its drum of columns, and the angel at the top.
    q.at(x, 1.9, z, 1, 0); T.col(MARBLE, 1, 5).lathe(0, 0, [[8.0, 11.9], [8.0, 13.4], [7.2, 13.6]], 28); T.lathe(0, 0, [[5.6, 13.6], [5.6, 18.4]], 24); for (var i = 0; i < 16; i++) { var t = i / 16 * 6.2832; column(Math.cos(t) * 6.6, Math.sin(t) * 6.6, 13.6, 18.2, .34); } T.col(MARBLE, 1, 5).lathe(0, 0, [[7.2, 18.2], [7.4, 18.7], [6.7, 19.0], [6.7, 19.8], [6.4, 20.0]], 28); dome(0, 0, 20.0, 6.3, 7.2, 28);
    T.col(MARBLE, 1.05, 5).lathe(0, 0, [[1.7, 26.9], [1.6, 27.4], [1.05, 27.6], [1.05, 29.2], [1.3, 29.4], [.8, 30.2], [.25, 30.7], [.3, 31.0]], 12); G.col([.05, .07, .065], 1, 2).lathe(0, 0, [[.34, 31.0], [.20, 31.9], [.24, 32.3], [.13, 32.6], [0, 32.8]], 8); G.rod([0, 32.2, 0], [1.1, 33.0, .1], .07); G.rod([0, 32.2, 0], [-1.1, 33.0, .1], .07); q.bulb(0, 31.2, 0, .7, [1, .86, .6], 3);
    // Hedges and lamps along the water.
    q.at(x, 0, z, 1, 0); [-1, 1].forEach(function (a) { for (var k = 0; k < 4; k++) { var px = a * (5.2 + k * 7), pz = -37.2; G.col(IRON, 1, 0).lathe(px, pz, [[.18, .17], [.09, .5], [.06, 3.2], [.12, 3.3]], 7); q.thing.col([1, .84, .58], 1, 3).ext(.9).lathe(px, pz, [[.10, 3.3], [.26, 3.6], [.2, 3.95], [0, 4.05]], 8); q.thing.ext(0); q.bulb(px, 3.7, pz, .9, [1, .80, .50], 1.3); } });
  }

  /* ---------- Howrah Bridge ---------- */
  function bridge(q, B, part) {   // part 0, 1, 2: thirds, so each belongs to its own square of the city
    var L = B.x1 - B.x0, N = 20, w = L / N, i0 = Math.floor(N * part / 3), i1 = Math.floor(N * (part + 1) / 3), z = 11.0, T = q.thing, F = q.thingF, t0 = B.towers[0] - B.x0, t1 = B.towers[1] - B.x0;
    function H(x) { var a = Math.min(t0, t1), b = Math.max(t0, t1), m = (a + b) / 2, k; if (x <= a) { k = x / a; return 6.5 + (B.h - 6.5) * Math.pow(k, 1.9); } if (x >= b) { k = (L - x) / (L - b); return 6.5 + (B.h - 6.5) * Math.pow(k, 1.9); } k = Math.abs(x - m) / ((b - a) / 2); return 10.5 + (B.h - 10.5) * Math.pow(Math.max(0, (k - .22) / .78), 1.75); }
    function low(x) { var d = Math.min(Math.abs(x - t0), Math.abs(x - t1)); return -1.1 - 2.4 * Math.max(0, 1 - d / 15); }
    q.at(B.x0, 0, B.z, 1, 0); T.col(STEEL, 1, 4).ext(1); F.col(STEEL, 1, 4).ext(1);
    function lace(a, b, wide) { // a member made of two flats and a zigzag, as riveted steel is
      var d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(3, Math.round(l / 1.5)), s = [d[1] * wide, -d[0] * wide, 0], k; T.rod([a[0] + s[0], a[1] + s[1], a[2]], [b[0] + s[0], b[1] + s[1], b[2]], .13); T.rod([a[0] - s[0], a[1] - s[1], a[2]], [b[0] - s[0], b[1] - s[1], b[2]], .13); for (k = 0; k < n; k++) { var u = k / n * l, v = (k + 1) / n * l, g = k % 2 ? 1 : -1; F.rod([a[0] + d[0] * u + s[0] * g, a[1] + d[1] * u + s[1] * g, a[2]], [a[0] + d[0] * v - s[0] * g, a[1] + d[1] * v - s[1] * g, b[2]], .05); }
    }
    for (var i = i0; i < i1; i++) {
      var a = i * w, b = a + w, ha = H(a), hb = H(b), la = low(a), lb = low(b), mid = (a + b) / 2, up = i < N * .25 || (i >= N * .5 && i < N * .76);
      [-1, 1].forEach(function (s) {
        var Z = s * z; T.rod([a, ha, Z], [b, hb, Z], .34); T.rod([a, la, Z], [b, lb, Z], .34); T.rod([a, .45, Z], [b, .45, Z], .26); lace([a, la, Z], [a, ha, Z], .34); if (up) T.rod([a, .5, Z], [b, hb, Z], .20); else T.rod([b, .5, Z], [a, ha, Z], .20);
        if (Math.min(ha, hb) > 15) { T.rod([a, ha * .52, Z], [b, hb * .52, Z], .15); T.rod([up ? b : a, .5, Z], [up ? a : b, (up ? ha : hb) * .52, Z], .13); } else T.rod([mid, .5, Z], [mid, (ha + hb) / 4 + .3, Z], .10);
        F.col([.13, .14, .15], 1, 4).ext(.6); F.box(a, b, 1.22, 1.30, Z - s * .30 - .04, Z - s * .30 + .04, 'lr'); F.box(a, b, .80, .84, Z - s * .30 - .02, Z - s * .30 + .02, 'lr'); for (var r = a; r < b; r += .64) F.box(r, r + .05, .16, 1.22, Z - s * .30 - .03, Z - s * .30 + .03, 'tb'); F.col(STEEL, 1, 4).ext(1);
        for (r = a; r < b; r += w / 4) { var y = ha + (hb - ha) * (r - a) / w; q.bulb(r, y + .45, Z, .34, Math.floor(r / w * 4) % 2 ? [1, .72, .36] : [.62, .72, 1], 2.0, 0); }
      });
      if (ha > 8.4) { T.rod([a, ha, -z], [a, ha, z], .24); if (ha > 11) { T.rod([a, ha - 2.2, -z], [a, ha - 2.2, z], .14); for (var k = 0; k < 4; k++) { var p = -z + k * z / 2, e = p + z / 2; F.rod([a, k % 2 ? ha : ha - 2.2, p], [a, k % 2 ? ha - 2.2 : ha, e], .08); } } F.rod([a, ha, -z], [b, hb, z], .10); F.rod([a, ha, z], [b, hb, -z], .10); }
      T.col(STEEL, .6, 4).ext(.35).box(a, b, -.9, -.03, -z, z, 't'); T.col(STEEL, 1, 4).ext(1);
    }
    [t0, t1].forEach(function (t) {
      if (t < i0 * w || t >= i1 * w) return; [-1, 1].forEach(function (s) { [-1.3, 1.3].forEach(function (d) { T.rod([t + d * 2.0, -2.8, s * z], [t + d * .5, B.h + 1.4, s * z], .46); }); for (var k = 0; k < 6; k++) { var y = 5 + k * 5; F.rod([t - 1.9 + k * .22, y, s * z], [t + 1.9 - k * .22, y, s * z], .14); F.rod([t - 1.9 + k * .22, y, s * z], [t + 1.6 - k * .22, y + 5, s * z], .09); } T.box(t - 1.2, t + 1.2, B.h + 1.2, B.h + 1.9, s * z - .8, s * z + .8); q.bulb(t, B.h + 3, s * z, .8, [1, .10, .06], 3.4, .11); T.rod([t, B.h + 1.8, s * z], [t, B.h + 3, s * z], .07); });
      [9.2, 17, 25, B.h].forEach(function (y, k) { T.rod([t, y, -z], [t, y, z], .30); T.rod([t, y + 2.6, -z], [t, y + 2.6, z], .18); for (var j = 0; j < 6; j++) { var p = -z + j * z / 3; F.rod([t, j % 2 ? y : y + 2.6, p], [t, j % 2 ? y + 2.6 : y, p + z / 3], .10); } });
      q.wall.col([.30, .28, .25], 1, 0).box(t - 5, t + 5, -6.4, -3.2, -z - 2.6, z + 2.6, 'b'); T.ext(0).col([.24, .23, .21], 1, 0).box(t - 5.4, t + 5.4, -3.2, -2.7, -z - 3, z + 3, 'b'); T.col(STEEL, 1, 4).ext(1);
    }); T.ext(0); F.ext(0);
  }

  /* ---------- the river's edge ---------- */
  function embankment(q, z0, z1, x) {   // x: the far bank, which looks back this way
    if (x) q.at(x, 0, z0, 0, 1); else q.at(-146, 0, z1, 0, -1); var L = z1 - z0; q.wall.col([.34, .30, .26], 1, 1); q.wall.face(0, L, -6, .16, .02, .4, .8); q.thing.col([.46, .42, .36], 1, 0).box(0, L, .16, .50, -.34, .10, 'lrb'); var F = q.thingF; for (var u = 1; u < L; u += 2.6) { q.thing.col([.46, .42, .36], 1, 0).box(u - .16, u + .16, .5, 1.22, -.28, .04, 'b'); if (u + 2.6 < L) { F.col([.05, .10, .09], 1, 2).box(u + .16, u + 2.44, 1.02, 1.09, -.15, -.09, 'lr'); F.box(u + .16, u + 2.44, .72, .77, -.14, -.10, 'lr'); } }
  }
  function nouka(q, x, z, h, s) { // a country boat with a mat roof and a lantern
    var T = q.thing, c = Math.cos(h), d = Math.sin(h), y = -5.15; q.at(x, y, z, c, d); var N = 10, st = []; for (var i = 0; i <= N; i++) { var t = i / N * 2 - 1, w = 1.05 * s * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 2.4))) + .03, up = 1.15 * s * Math.pow(Math.abs(t), 2.6); st.push([t * 4.6 * s, w, .55 * s + up, -.25 * s + up * .6]); }
    T.col([.075, .045, .03], 1, 0); for (i = 0; i < N; i++) { var a = st[i], b = st[i + 1]; [-1, 1].forEach(function (k) { T.quad([a[0], a[3], 0], [b[0], b[3], 0], [b[0], b[2], b[1] * k], [a[0], a[2], a[1] * k], unit([0, -.4, k])); }); T.col([.14, .085, .05], 1, 0).quad([a[0], a[2] - .12, -a[1]], [b[0], b[2] - .12, -b[1]], [b[0], b[2] - .12, b[1]], [a[0], a[2] - .12, a[1]], [0, 1, 0]); T.col([.075, .045, .03], 1, 0); }
    for (i = 0; i < 6; i++) { var p = i / 6 * 3.1416, r = (i + 1) / 6 * 3.1416, R = .98 * s; T.col([.24, .17, .08], 1, 1).quad([-1.9 * s, .5 * s + Math.sin(p) * R, Math.cos(p) * R], [1.3 * s, .5 * s + Math.sin(p) * R, Math.cos(p) * R], [1.3 * s, .5 * s + Math.sin(r) * R, Math.cos(r) * R], [-1.9 * s, .5 * s + Math.sin(r) * R, Math.cos(r) * R], [0, Math.sin((p + r) / 2), Math.cos((p + r) / 2)]); }
    q.bulb(1.7 * s, 1.35 * s, 0, .5, [1, .55, .16], 2.4, .3); T.col(TEAK, 1, 0).rod([1.7 * s, .5 * s, 0], [1.7 * s, 1.5 * s, 0], .03);
  }
  function pier(q, P) {
    var p = P.pier;
    var T = q.thing, F = q.thingF, L = p.len, w = p.w / 2, i, y0 = -.02; q.at(p.x, 0, p.z, -1, 0); // x runs out over the water
    for (i = 0; i < L; i += .62) F.col(TEAK, .8 + .5 * ((i * 7.3) % 1), 0).box(i, i + .56, y0 - .16, y0 + .16, -w, w, 'b'); T.col(TEAK, .6, 0).box(0, L, y0 - .5, y0 - .14, -w + .1, w - .1, '');
    for (i = 1.5; i < L; i += 4.6) [-1, 1].forEach(function (s) { T.col([.10, .07, .05], 1, 0).lathe(i, s * (w - .35), [[.28, -7], [.24, 1.5], [.30, 1.55], [.26, 1.75], [0, 1.8]], 8); for (var j = 0; j < 3; j++) { var a = i + j * 1.53, b = a + 1.53; if (i + 4.6 < L) F.col(ROPE, 1, 0).rod([a, 1.4 - .34 * Math.sin(j / 3 * 3.1416), s * (w - .35)], [b, 1.4 - .34 * Math.sin((j + 1) / 3 * 3.1416), s * (w - .35)], .035); } });
    for (i = 3.8; i < L; i += 4.6) { [-1, 1].forEach(function (s) { F.col(IRON, 1, 0).rod([i, .1, s * (w - .35)], [i, 3.9, s * (w - .35)], .05); }); for (var k = 0; k <= 10; k++) { var t = k / 10, z = (t * 2 - 1) * (w - .35); q.bulb(i, 3.9 - Math.sin(t * 3.1416) * .55, z, .22, [[1, .70, .30], [.3, .8, 1], [1, .35, .3]][k % 3], 1.6, 0, 1); } }
    // A painted arch over the way in; the name in bulbs is hung on it by the stage.
    [-1, 1].forEach(function (s) { T.col([.10, .30, .52], 1, 0).box(-3.4, -2.6, .16, 8.4, s * 5.4 - .4, s * 5.4 + .4, 'b'); T.col([.86, .80, .66], 1, 0).box(-3.55, -2.45, 8.4, 8.8, s * 5.4 - .55, s * 5.4 + .55); T.lathe(-3, s * 5.4, [[.34, 8.8], [.42, 9.3], [.2, 9.7], [0, 10.0]], 8); q.bulb(-3, 10.1, s * 5.4, .5, [.5, .85, 1], 2.4); T.col([.86, .80, .66], 1, 0).box(-3.46, -2.54, .16, .9, s * 5.4 - .46, s * 5.4 + .46, 'b'); }); T.col([.10, .30, .52], 1, 0).box(-3.3, -2.7, 6.2, 6.6, -5.1, 5.1, 'lr'); T.box(-3.3, -2.7, 9.0 - .6, 8.8, -5.1, 5.1, 'lr');
    // The sign across the footpath: two painted posts, a dark board and a lamp on each.
    q.at(P.blade.x, .16, P.blade.z, 1, 0); [-2.95, 2.95].forEach(function (x) { T.col([.10, .30, .52], 1, 0).lathe(x, 0, [[.17, 0], [.17, .7], [.10, .85], [.10, 7.2]], 8, .8); T.col([.86, .80, .66], 1, 0).lathe(x, 0, [[.10, 7.2], [.20, 7.35], [.05, 7.7], [0, 7.75]], 8); q.bulb(x, 7.85, 0, .42, [.5, .85, 1], 2.2); });
    T.col([.10, .30, .52], 1, 0).box(-2.95, 2.95, 5.24, 5.38, -.09, .09, ''); T.box(-2.95, 2.95, 6.92, 7.06, -.09, .09, ''); T.col([.012, .012, .02], 1, 0).box(-2.85, 2.85, 5.38, 6.92, -.10, .10, 'tb'); T.box(-1.55, 1.55, 4.18, 5.08, -.10, .10, ''); F.col(IRON, 1, 0).rod([-1.3, 5.05, 0], [-1.3, 5.3, 0], .03); F.rod([1.3, 5.05, 0], [1.3, 5.3, 0], .03);
    steamer(q, p.x - L - 4.6, p.z + 1);
  }
  function steamer(q, x, z) { // the river ferry tied up at the end, two lit decks and a tall funnel
    var T = q.thing, F = q.thingF, G = q.glass, y = -5.2, N = 14, i, st = []; q.at(x, y, z, 0, 1); for (i = 0; i <= N; i++) { var t = i / N * 2 - 1, w = 3.6 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 4)), .5) + .05; st.push([t * 19, w, 3.1 + 1.2 * Math.pow(Math.max(0, t), 3) + .5 * Math.pow(Math.max(0, -t), 3)]); }
    for (i = 0; i < N; i++) { var a = st[i], b = st[i + 1]; [-1, 1].forEach(function (k) { T.col([.035, .045, .06], 1, 0).quad([a[0], -.6, a[1] * .82 * k], [b[0], -.6, b[1] * .82 * k], [b[0], b[2] * .72, b[1] * k], [a[0], a[2] * .72, a[1] * k], unit([0, -.15, k])); T.col([.62, .06, .05], 1, 0).quad([a[0], a[2] * .72, a[1] * k], [b[0], b[2] * .72, b[1] * k], [b[0], b[2] * .80, b[1] * k], [a[0], a[2] * .80, a[1] * k], [0, 0, k]); T.col([.80, .78, .72], 1, 0).quad([a[0], a[2] * .80, a[1] * k], [b[0], b[2] * .80, b[1] * k], [b[0], b[2], b[1] * k], [a[0], a[2], a[1] * k], [0, 0, k]); }); T.col(TEAK, 1.1, 0).quad([a[0], a[2] - .2, -a[1]], [b[0], b[2] - .2, -b[1]], [b[0], b[2] - .2, b[1]], [a[0], a[2] - .2, a[1]], [0, 1, 0]); }
    [[3.0, -14, 11, 3.0], [5.7, -12, 8.5, 2.8]].forEach(function (d, k) { var y0 = d[0], y1 = y0 + 2.5, W = d[3]; T.col([.80, .78, .72], 1, 0).box(d[1] - .8, d[2] + .8, y1, y1 + .2, -W - .7, W + .7, ''); [-1, 1].forEach(function (s) { q.at(x, y, z, 0, s); var A = s > 0 ? d[1] : -d[2], B = s > 0 ? d[2] : -d[1], n = Math.round((B - A) / 2.2), u = (B - A) / n; for (var j = 0; j < n; j++) { var e = A + j * u; T.col([.84, .82, .76], 1, 0); q.wall.col([.80, .77, .70], 1, 0); [q.wall].forEach(function (m) { m.ox += W * m.nx; m.oz += W * m.nz; G.ox += W * G.nx; G.oz += W * G.nz; }); S.holed(q, e, e + u, y0, y1, e + .35, e + u - .35, y0 + .85, y1 - .3, .15); S.pane(q, e + .35, e + u - .35, y0 + .85, y1 - .3, -.15, 0, .36 + .09 * ((j * 3 + k) % 5), 0, 0); [q.wall, G].forEach(function (m) { m.ox -= W * m.nx; m.oz -= W * m.nz; }); F.col([.80, .78, .72], 1, 0).box(e - .05, e + .05, y0, y1, W + .55, W + .65, 'tb'); F.box(e, e + u, y0 + .95, y0 + 1.02, W + .56, W + .64, 'lr'); q.bulb(e + u / 2, y1 - .1, W + .5, .26, k ? [.45, .75, 1] : [1, .68, .30], 1.5, 0, 1); } }); q.at(x, y, z, 0, 1); [d[1], d[2]].forEach(function (e, j) { q.wall.col([.80, .77, .70], 1, 0).box(j ? e - .1 : e, j ? e : e + .1, y0, y1, -W, W, 'tb'); }); });
    q.at(x, y, z, 0, 1); T.col([.80, .78, .72], 1, 0).box(4.4, 7.8, 8.4, 10.5, -1.7, 1.7, 'b'); q.glass.ext(.42, .3, .15, 0).mat(0).quad([7.86, 9.1, 1.5], [7.86, 9.1, -1.5], [7.86, 10.1, -1.5], [7.86, 10.1, 1.5], [1, 0, 0], [0, 0, 3, 1]); T.col([.62, .10, .06], 1, 0).lathe(-2.4, 0, [[.95, 8.3], [.9, 12.2]], 14); T.col([.03, .03, .035], 1, 0).lathe(-2.4, 0, [[.92, 12.2], [.98, 13.3], [.75, 13.35]], 14); T.col([.85, .72, .2], 1, 0).lathe(-2.4, 0, [[.97, 11.2], [.96, 11.7]], 14);
    T.col(TEAK, 1, 0).rod([13, 3.4, 0], [13, 12.5, 0], .08); T.rod([-16, 3.2, 0], [-16, 9.5, 0], .07); for (i = 0; i <= 26; i++) { var v = i / 26, X = 13 - v * 15.4, Y = 12.4 - Math.sin(v * 3.1416) * 1.3 + v * .8; q.bulb(X, Y, 0, .24, [[1, .70, .30], [1, .3, .3], [.3, .9, .5], [.35, .6, 1]][i % 4], 1.8, 0); } for (i = 0; i <= 22; i++) { v = i / 22; q.bulb(-2.4 - v * 13.6, 13.2 - v * 3.7 - Math.sin(v * 3.1416) * 1.1, 0, .24, [[1, .70, .30], [1, .3, .3], [.3, .9, .5], [.35, .6, 1]][i % 4], 1.8, 0); } q.bulb(13, 12.7, 0, .5, [1, .95, .8], 3);
  }

  /* ---------- Howrah station, across the water ---------- */
  // Ticket windows under a long iron porch, two clock towers, and the name in lights along the roof. The front looks east.
  function station(q, x, z) {
    q.at(x, 0, z - 34, 0, 1); if (q.wall.nx < 0) q.at(x, 0, z + 34, 0, -1);
    var W = q.wall, T = q.thing, F = q.thingF, P = q.sheet, LIME = [.50, .44, .33], GREEN = [.04, .15, .12], n = 17, u = 68 / n, i, k, s;
    for (i = 0; i < n; i++) {
      var a = i * u, b = a + u, mid = i > 5 && i < 11, top = mid ? 13.6 : i % 16 === 0 ? 14.6 : 11.2;
      W.col(BRICK, 1, 1); S.holed(q, a, b, 0, 6, a + .6, b - .6, .16, 4.7, .9, 1); S.pane(q, a + .6, b - .6, .16, 4.7, -.9, i % 4 === 1 ? [18, 23, 25, 18][i >> 2] : 26, .07 + .19 * (i % 5), 1, 0);
      W.col(BRICK, 1, 1); S.holed(q, a, b, 6, top, a + 1, b - 1, 7, 9.9, .4, 1); S.pane(q, a + 1, b - 1, 7, 9.9, -.4, i % 3 ? 2 : 3, .2 + .13 * (i % 6), 1, 0);
      T.col(LIME, 1, 0).box(a, b, 5.8, 6.15, 0, .3, 'klr'); T.box(a, b, 10.5, 10.75, 0, .14, 'klr'); T.box(a, b, top - .4, top + .1, -.1, .42, 'klr'); T.box(a - .22, a + .22, 6.15, top, 0, .28, 'kb'); T.box(a + .8, b - .8, 6.75, 6.95, 0, .22, 'klr');
      // The porch: roof, boarded ceiling with a tube light, a fascia with pointed boards, and iron columns.
      T.col([.17, .20, .21], 1, 2).quad([a, 5.0, 5.2], [b, 5.0, 5.2], [b, 5.6, 0], [a, 5.6, 0], unit([0, 1, .12])); T.col([.50, .53, .50], 1, 0).quad([a, 4.98, 0], [b, 4.98, 0], [b, 4.98, 5.2], [a, 4.98, 5.2], [0, -1, 0]); T.col(GREEN, 1, 0).box(a, b, 4.72, 5.16, 5.12, 5.26, 'lr');
      F.col(LIME, 1, 0); for (k = 0; k < 8; k++) F.tri([a + k * .5, 4.72, 5.2], [a + k * .5 + .46, 4.72, 5.2], [a + k * .5 + .23, 4.42, 5.2], [0, 0, 1]);
      T.col([.88, 1, .95], 1, 3).ext(1).box(a + 1.1, b - 1.1, 4.86, 4.93, 2.5, 2.62, 't'); T.mat(0).ext(0); q.bulb((a + b) / 2, 4.86, 2.56, 1.1, [.78, 1, .90], .85);
      if (i % 2 === 0) { T.col(GREEN, 1, 0).lathe(a, 4.7, [[.24, .16], [.24, .55], [.13, .68], [.10, 4.1], [.2, 4.3], [.28, 4.72]], 8, .7); [-1, 1].forEach(function (e) { F.col(GREEN, 1, 0).rod([a + e * 1.0, 4.68, 4.7], [a + e * .12, 3.8, 4.7], .035); F.rod([a + e * .55, 4.68, 4.7], [a + e * .12, 4.2, 4.7], .025); }); }
    }
    W.col(BRICK, .8, 2).box(0, 68, 11, 11.3, -14, 0, 'b'); W.col(BRICK, .9, 1).box(24, 44, 11.3, 13.6, -9, -.02, 'b'); T.col(LIME, 1, 0).box(29, 39, 13.7, 14.5, -.5, .3, 'b');
    // What hangs over the porch.
    P.col([1, 1, 1]).ext(.45, 0, 1); [['stn1', 14, 3.8], ['stn2', 34, 6.4], ['stn3', 54, 3.8]].forEach(function (g) { var h = g[2] / 8; P.pic(g[0], g[1] - g[2] / 2, g[1] + g[2] / 2, 5.34, 5.34 + h * 2, 5.3); T.col([.05, .05, .06], 1, 0).box(g[1] - g[2] / 2 - .06, g[1] + g[2] / 2 + .06, 5.28, 5.40 + h * 2, 5.16, 5.28, ''); }); P.ext(0);
    // The frame that carries the name.
    T.col([.06, .06, .07], 1, 0); [-16.6, -11, -5.5, 0, 5.5, 11, 16.6].forEach(function (e) { T.rod([34 + e, Math.abs(e) > 10 ? 11.2 : 13.6, .9], [34 + e, 19.9, .9], .07); F.rod([34 + e, 19.2, .9], [34 + e, 12, -3.4], .05); }); [14.2, 17, 19.8].forEach(function (y) { T.rod([17.2, y, .9], [50.8, y, .9], .05); });
    [8.5, 59.5].forEach(function (c) {
      W.col(BRICK, 1, 1).box(c - 3, c + 3, 0, 22, -5.4, .6, 'b'); T.col(LIME, 1, 0); [6, 10.6, 14.5, 20.5].forEach(function (y) { T.box(c - 3.14, c + 3.14, y, y + .34, -5.54, .76, ''); }); [-2.78, 2.78].forEach(function (e) { T.box(c + e - .24, c + e + .24, 6.3, 21.6, .6, .76, 'kbt'); }); T.box(c - 3.4, c + 3.4, 21.6, 22.2, -5.8, 1.0);
      [-1.5, 0, 1.5].forEach(function (e) { T.col([1, .66, .30], 1, 3).ext(.42).box(c + e - .42, c + e + .42, 11.6, 13.7, .6, .64, 'klrtb'); T.mat(0).ext(0); F.col([.10, .05, .03], 1, 0); for (var y = 11.75; y < 13.7; y += .26) F.box(c + e - .44, c + e + .44, y, y + .1, .64, .72, 'k'); T.col(LIME, 1, 0); [-.52, .52].forEach(function (g) { T.box(c + e + g - .08, c + e + g + .08, 11.4, 13.9, .6, .74, 'k'); }); T.box(c + e - .6, c + e + .6, 13.7, 13.95, .6, .76, 'k'); });
      var peak = 27.5; [[[c - 3.2, 22.2, .8], [c + 3.2, 22.2, .8], [0, .5, .8]], [[c + 3.2, 22.2, .8], [c + 3.2, 22.2, -5.6], [.8, .5, 0]], [[c - 3.2, 22.2, -5.6], [c - 3.2, 22.2, .8], [-.8, .5, 0]]].forEach(function (f) { T.col([.20, .07, .05], 1, 0).tri(f[0], f[1], [c, peak, -2.4], unit(f[2])); }); [-3, 3].forEach(function (e) { T.col(LIME, 1, 0).lathe(c + e, .6, [[.3, 22.2], [.3, 23.2], [.38, 23.3], [0, 24.4]], 6); });
      P.col([1, 1, 1]).ext(.75, 0, 1); P.pic('s0', c - 1.9, c + 1.9, 15.4, 19.2, .66); P.ext(0); q.bulb(c, peak + .5, -2.4, .6, [1, .12, .08], 2.6, .12);
    });
    // Brick walls close the forecourt off on both sides, and the poster stickers have been.
    [[-341, z + 34.1, 1], [-300, z - 34.1, -1]].forEach(function (w, side) { q.at(w[0], 0, w[1], w[2], 0); for (i = 0; i < 6; i++) { var a = i * 6.83, b = a + 6.83; W.col([.40, .24, .15], 1, 1).face(a, b, 0, 2.7, 0, .6, 1); T.col(LIME, .8, 0).box(a, b, 2.7, 2.86, -.3, .1, 'b'); T.box(b - .3, b + .02, 0, 3.0, -.1, .16, 'kb'); P.col([1, 1, 1]).ext(0); for (s = 0; s < 3; s++) if ((i * 3 + s + side) % 4) P.pic('p' + (i * 5 + s * 3 + side) % 8, a + .9 + s * 1.6, a + 2.2 + s * 1.6, .55 + (i + s) % 2 * .12, 2.42 + (i + s) % 2 * .12, .02); } });
  }

  /* ---------- the rest ---------- */
  function monument(q, x, z) {
    q.at(x, .16, z, 1, 0); var T = q.thing; T.col([.74, .70, .62], 1, 5).box(-3.3, 3.3, 0, .6, -3.3, 3.3, 'b'); T.box(-2.7, 2.7, .6, 3.6, -2.7, 2.7, 'b'); T.box(-3.0, 3.0, 3.6, 4.0, -3.0, 3.0, 'b'); T.lathe(0, 0, [[2.2, 4.0], [2.2, 4.4], [1.72, 4.9], [1.62, 8], [1.36, 24.6], [1.7, 25.0]], 18); [25.0, 28.2].forEach(function (y) { T.lathe(0, 0, [[1.5, y], [2.3, y + .5], [2.3, y + .75], [1.2, y + .8]], 18); for (var i = 0; i < 18; i++) { var a = i / 18 * 6.2832; q.thingF.col(IRON, 1, 0).rod([Math.cos(a) * 2.2, y + .7, Math.sin(a) * 2.2], [Math.cos(a) * 2.2, y + 1.6, Math.sin(a) * 2.2], .03); } q.thingF.lathe(0, 0, [[2.2, y + 1.56], [2.2, y + 1.66]], 18); }); T.col([.74, .70, .62], 1, 5).lathe(0, 0, [[1.15, 25.6], [1.1, 28.4]], 14); T.lathe(0, 0, [[1.05, 28.8], [1.05, 30.6], [1.3, 30.8], [1.15, 31.6], [.7, 32.4], [.2, 32.8], [0, 33.6]], 14); q.bulb(0, 33.9, 0, .7, [1, .2, .1], 3, .1);
  }
  function wheelFrame(q, W) { // only the legs and the platform; the wheel itself turns
    var T = q.thing, y = 15.2, k; q.at(W.x, .16, W.z, 1, 0); [-1, 1].forEach(function (s) { [-1, 1].forEach(function (d) { T.col([.62, .62, .60], 1, 0).rod([s * 1.75, y, 0], [s * 3.6, 0, d * 7.4], .20); }); for (k = 1; k < 5; k++) { var t = k / 5, a = [s * (1.75 + 1.85 * t), y * (1 - t), -7.4 * t], b = [s * (1.75 + 1.85 * t), y * (1 - t), 7.4 * t]; T.rod(a, b, .10); } for (k = 0; k < 12; k++) { t = k / 12; [-1, 1].forEach(function (d) { q.bulb(s * (1.9 + 1.85 * t), y * (1 - t), d * 7.4 * t, .26, k % 2 ? [1, .78, .35] : [.4, .7, 1], 1.7, 0); }); } });
    T.col([.44, .06, .07], 1, 0).box(-5.4, 5.4, 0, .55, -3.4, 3.4, 'b'); T.col([.80, .66, .20], 1, 0).box(-5.5, 5.5, .55, .66, -3.5, 3.5, 'b'); T.col([.10, .20, .44], 1, 0).box(4.4, 6.6, .1, 2.6, 3.8, 5.6, 'b'); T.col([.78, .74, .62], 1, 1).ext(1); T.quad([4.0, 2.6, 6.0], [7.0, 2.6, 6.0], [6.2, 3.7, 4.7], [4.8, 3.7, 4.7], unit([0, .8, .6]), [0, 0, 3, 1]); T.quad([7.0, 2.6, 3.4], [4.0, 2.6, 3.4], [4.8, 3.7, 4.7], [6.2, 3.7, 4.7], unit([0, .8, -.6]), [0, 0, 3, 1]); T.ext(0); q.bulb(5.5, 2.3, 5.8, .5, WARM, 2);
  }
  function goals(q, F) { [-1, 1].forEach(function (s) { q.at(F.x + s * (F.w / 2 - .6), .17, F.z, 0, 1); var T = q.thing, G = q.thingF, d = q.thing.nx * s > 0 ? 1.5 : -1.5; T.col([.86, .86, .84], 1, 0); T.rod([-3, 0, 0], [-3, 2.4, 0], .06); T.rod([3, 0, 0], [3, 2.4, 0], .06); T.rod([-3, 2.4, 0], [3, 2.4, 0], .06); G.col([.34, .35, .36], 1, 0); for (var i = -6; i <= 6; i++) { G.rod([i / 2, 2.4, 0], [i / 2, 2.0, d * .6], .009); G.rod([i / 2, 2.0, d * .6], [i / 2, 0, d], .009); } for (i = 1; i < 5; i++) G.rod([-3, i * .45, d * (1 - i * .09)], [3, i * .45, d * (1 - i * .09)], .009); }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { q.at(F.x + c[0] * 24, .16, F.z + c[1] * 17, 1, 0); q.thing.col([.16, .18, .18], 1, 2).rod([0, 0, 0], [0, 9.2, 0], .11); q.thing.box(-.9, .9, 8.6, 9.3, -.12, .12); q.thing.col([.86, .95, 1], 1, 3).ext(1); [-.55, 0, .55].forEach(function (x) { q.thing.box(x - .22, x + .22, 8.7, 9.2, -.16, .16); q.bulb(x, 8.95, c[1] * .2, .9, [.80, .92, 1], 2.6); }); q.thing.ext(0); }); }
  function clockTower(q, x, z, o) { // New Market's, with the time on all four sides
    around(q, x, 0, z, function () { var W = q.wall, T = q.thing; W.ox += 2.7 * W.nx; W.oz += 2.7 * W.nz; q.glass.ox += 2.7 * q.glass.nx; q.glass.oz += 2.7 * q.glass.nz; W.col(BRICK, 1.1, 1); W.face(-2.7, 2.7, 0, 11, 0); S.holed(q, -2.7, 2.7, 11, 16.2, -.8, .8, 11.8, 14.8, .4, 1); S.pane(q, -.8, .8, 11.8, 14.8, -.4, 0, .4, 1, 0); W.face(-2.7, 2.7, 16.2, 21.4, 0); T.col([.66, .58, .44], 1, 0); [[10.8, .3], [16.1, .3], [21.2, .5]].forEach(function (b) { T.box(-2.7 - b[1], 2.7 + b[1], b[0], b[0] + .4, 2.6, 2.7 + b[1], 'k'); }); [-2.5, 2.5].forEach(function (e) { T.box(e - .3, e + .3, 0, 21.4, 2.6, 2.95, 'kbt'); }); q.sheet.col([1, 1, 1]).ext(.9, 0, 1); q.sheet.pic('s0', -1.85, 1.85, 16.95, 20.65, 2.76); q.sheet.ext(0); T.col([.10, .16, .13], 1, 0).tri([-3.1, 21.6, 3.1], [3.1, 21.6, 3.1], [0, 28.2, 0], unit([0, .42, .9])); T.col([.66, .58, .44], 1, 0).tri([-1.1, 21.6, 3.2], [1.1, 21.6, 3.2], [0, 24.2, 3.0], [0, 0, 1]); [-2.8, 2.8].forEach(function (e) { T.lathe(e, 2.8, [[.34, 21.6], [.34, 22.8], [.42, 22.9], [0, 24.2]], 6); }); });
    q.thing.col([.6, .45, .12], 1, 2).rod([0, 28, 0], [0, 30, 0], .06); q.bulb(0, 30.1, 0, .6, [1, .75, .3], 3);
  }
  function hung(T, x, y, z, s, a, b, tilt) { // a fighter kite on a wall
    var c = Math.cos(tilt), d = Math.sin(tilt), f = function (u, v) { return [x + (u * c - v * d) * s, y + (u * d + v * c) * s, z]; }, k = [[0, 1], [.92, 0], [0, -.92], [-.92, 0]]; for (var i = 0; i < 4; i++) { var p = f(k[i][0], k[i][1]), q = f(k[(i + 1) % 4][0], k[(i + 1) % 4][1]); T.col(i % 2 ? b : a, 1, 0).tri(p, q, f(0, 0), [0, .15, 1]); } T.col(a, 1, 0).tri(f(-.26, -1.22), f(.26, -1.22), f(0, -.88), [0, .15, 1]);
  }
  var PAPER = [[.80, .08, .07], [.92, .62, .06], [.06, .34, .62], [.10, .50, .24], [.86, .84, .76], [.70, .10, .40], [.92, .34, .05]];

  // What a special building wears on top of an ordinary one. Called in the wall frame of its first face by hand here.
  function extra(q, o, P) {
    var w = o.faces[0], T = q.thing, F = q.thingF; q.at(w.ox, 0, w.oz, w.tx, w.tz); var m = w.len / 2, i;
    if (o.special === 'studio') {
      // The frame that carries the kite of bulbs on the roof (the bulbs are the stage's).
      T.col([.07, .07, .08], 1, 0); [-4, 4].forEach(function (s) { T.rod([m + s, o.h, -.9], [m + s, o.h + 9.6, -.9], .09); T.rod([m + s, o.h + 8, -.9], [m + s, o.h, -4.6], .07); }); for (i = 0; i < 5; i++) { T.rod([m - 4, o.h + .6 + i * 2.2, -.9], [m + 4, o.h + .6 + i * 2.2, -.9], .05); if (i < 4) F.rod([m - 4, o.h + .6 + i * 2.2, -.9], [m + 4, o.h + 2.8 + i * 2.2, -.9], .035); }
      // What else is made here, in bulbs across the top two floors.
      T.col([.055, .05, .07], 1, 0).box(m - 8.15, m + 8.15, 8.44, 14.11, 1.06, 1.24, ''); [-8.15, 8.15].forEach(function (s) { T.col([.95, .70, .16], 1, 0).box(m + s - .07, m + s + .07, 8.40, 14.15, 1.04, 1.34, ''); }); [-6, -2, 2, 6].forEach(function (s) { F.col([.07, .07, .08], 1, 0).rod([m + s, 8.9, 0], [m + s, 8.9, 1.1], .05); F.rod([m + s, 13.8, 0], [m + s, 13.8, 1.1], .05); });
      // The window you can see somebody working in, on the floor above the door.
      T.col([.95, .70, .16], 1, 0).box(m - 3.5, m + 3.5, 4.55, 4.75, .05, .42, 'k'); T.box(m - 3.5, m + 3.5, 7.45, 7.65, .05, .42, 'k'); T.box(m - 3.5, m - 3.3, 4.75, 7.45, .05, .42, 'kbt'); T.box(m + 3.3, m + 3.5, 4.75, 7.45, .05, .42, 'kbt'); q.glass.ext(.5, 6.6 / 12, 2.7 / 12, 1).mat(16 + 13).quad([m - 3.3, 4.75, .30], [m + 3.3, 4.75, .30], [m + 3.3, 7.45, .30], [m - 3.3, 7.45, .30], [0, 0, 1], [0, 0, 6.6, 2.7]); [-1.1, 1.1].forEach(function (s) { F.col([.95, .70, .16], 1, 0).box(m + s - .04, m + s + .04, 4.75, 7.45, .30, .38, 'kbt'); });
      for (i = 0; i <= 28; i++) q.bulb(m - 3.5 + i * .25, 7.85, .45, .15, i % 2 ? [1, .72, .25] : [1, .30, .22], 1.7, .1 + (i % 5) * .15, 1);
    }
    if (o.special === 'kites') {
      for (i = 0; i < 13; i++) hung(T, .9 + (i % 7) * 1.86 + (i > 6 ? .9 : 0), i > 6 ? 5.3 : 9.7, .16, .62 + .16 * ((i * 5) % 3), PAPER[i % 7], PAPER[(i * 3 + 2) % 7], ((i * 7) % 5 - 2) * .10);
      hung(T, m, o.h + 3.4, .1, 2.7, PAPER[0], PAPER[1], .06); T.col([.30, .20, .10], 1, 0).rod([m, o.h, -.05], [m, o.h + 5.9, -.05], .07); for (i = 0; i < 4; i++) for (var j = 0; j < 9; j++) { var a = [[0, 1], [.92, 0], [0, -.92], [-.92, 0]], p = a[i], r = a[(i + 1) % 4], t = j / 9; q.bulb(m + (p[0] + (r[0] - p[0]) * t) * 2.75, o.h + 3.4 + (p[1] + (r[1] - p[1]) * t) * 2.75, .22, .19, [1, .74, .32], 2.0, .1 + ((i * 9 + j) % 6) * .14); }
    }
    if (o.special === 'market') clockTower(q, (o.x0 + o.x1) / 2 + (o.x1 - o.x0) / 2 - 3.4, o.z0 - .1 + 2.7, o);
  }

  function list(P) {
    var B = P.bridge, l = [{ x: P.memorial.x, z: P.memorial.z, make: function (q) { memorial(q, P.memorial.x, P.memorial.z); } }, { x: P.monument.x, z: P.monument.z, make: function (q) { monument(q, P.monument.x, P.monument.z); } }, { x: P.wheel.x, z: P.wheel.z, make: function (q) { wheelFrame(q, P.wheel); } }, { x: P.pitch.x, z: P.pitch.z, make: function (q) { goals(q, P.pitch); } }, { x: P.pier.x - 8, z: P.pier.z, make: function (q) { pier(q, P); } }, { x: P.station.x, z: P.station.z, make: function (q) { station(q, P.station.x, P.station.z); } }];
    [0, 1, 2].forEach(function (k) { l.push({ x: B.x0 + (k + .5) / 3 * (B.x1 - B.x0), z: B.z, make: function (q) { bridge(q, B, k); } }); });
    [[-192, -120], [-120, -70], [-70, -20.4], [-9.6, 30], [30, 63], [87, 130], [130, 180]].forEach(function (s) { l.push({ x: -146, z: (s[0] + s[1]) / 2, make: function (q) { embankment(q, s[0], s[1]); } }); }); [[40.6, 64.4], [85.6, 109.4]].forEach(function (s) { l.push({ x: -300.5, z: (s[0] + s[1]) / 2, make: function (q) { embankment(q, s[0], s[1], -300); } }); });
    [[-160, 24, .4, 1], [-166, 30, 1.0, 1.1], [-158, -58, 1.9, 1], [-171, -82, .9, 1.15], [-162, 118, .3, 1], [-205, 20, 1.4, 1.2], [-236, -60, 2.2, 1.2]].forEach(function (b) { l.push({ x: b[0], z: b[1], make: function (q) { nouka(q, b[0], b[1], b[2], b[3]); } }); });
    return l;
  }
  root.Marks = { list: list, extra: extra, around: around };
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Marks;
