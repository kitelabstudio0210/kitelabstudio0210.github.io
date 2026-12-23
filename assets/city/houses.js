/* The houses: five ways Kolkata builds a front, with shops along the street,
   balconies, shutters, sunshades, air conditioners, wires and roofs. */
(function (root) {
  'use strict';
  if (!root.Shapes && typeof require !== 'undefined') require('./shapes.js');
  var S = root.Shapes, Plan = root.Plan, holed = S.holed, pane = S.pane, IRON = S.IRON, DARK = S.DARK, STONE = S.STONE;
  var GROUND = 4.3, FLOOR = 3.45, TRIM = [.72, .69, .60], GREY = [.34, .34, .33];
  var CLOTH = [[.62, .06, .08], [.80, .50, .06], [.03, .28, .16], [.04, .14, .42], [.70, .62, .48], [.46, .08, .26]];
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  /* ---------- the street level ---------- */
  function shops(q, o, w, R) {
    var W = q.wall, T = q.sheet, F = q.thingF, P = q.sheetF, H = GROUND, brick = o.style === 4;
    if (w.door) {
      var d = w.door, a = d.s + .3, b = d.s + d.w - .3; holed(q, d.s, d.s + d.w, 0, H, a, b, .16, 2.95, .34, o.style === 0 || brick ? 1 : 0, .72);
      P.col(S.WHITE).ext(0, 0, 0, 0).mat(0).at(q.ox, 0, q.oz, q.tx, q.tz).pic('door' + d.k, a, b, .16, 2.3, -.3); pane(q, a, b, 2.3, 2.95, -.28, 3, d.k * .2); F.col([.30, .30, .29], 1, 0).box(a - .15, b + .15, .16, .30, 0, .35, 'kb');
      // The bulb over the door, and the bell-push and meter box beside it.
      q.bulb((a + b) / 2, 3.15, .22, .55, [1, .70, .38], 1.5, 0, 1); F.col([.42, .42, .40]).box(d.s + .04, d.s + .24, 1.35, 1.75, 0, .1, 'kb');
    }
    w.shops.forEach(function (s) {
      var a = s.s + .30, b = s.s + s.w - .30, mid = s.s + s.w / 2, top = 3.06;
      holed(q, s.s, s.s + s.w, 0, H, a, b, .16, top, s.open ? .16 : .12, 0, .72);
      if (s.open) {
        pane(q, a, b, .30, top, -.14, 16 + s.room, s.seed, 0, s.kind === 3 || s.kind === 8 || s.kind === 9 || s.kind === 4 ? 1 : 0);
        F.col([.27, .26, .25], 1, 0).box(a - .1, b + .1, .16, .30, -.14, .42, 'kb'); F.col(mix(GREY, o.shut, .5)); F.box(a, a + .07, .3, top, -.14, -.04, 'kbt'); F.box(b - .07, b, .3, top, -.14, -.04, 'kbt');
        if (s.kind !== 3 && s.kind !== 8 && s.kind !== 9 && s.room < 16) { // goods brought out on to the step
          var side = s.seed < .5 ? a + .1 : b - 1.35, name = 'goods' + [3, 1, 0, 5, 6, 6, 1, 3, 5, 5][s.kind]; F.col([.24, .15, .08]).box(side, side + 1.25, .30, .82, .02, .62, 'kb');
          P.col(S.WHITE).ext(.12, 0, 0, 0).mat(0); P.quad([side, .82, .62], [side + 1.25, .82, .62], [side + 1.25, 1.5, .06], [side, 1.5, .06], S.unit([0, .5, .8]), S.sheet(name));
        }
        // Tube light or bare bulb under the lintel.
        if (s.kind === 4 || s.kind === 5 || s.kind === 6) { q.thing.col([.75, .92, 1], 1, 3).ext(1).box(mid - .6, mid + .6, 2.96, 3.0, -.10, -.06, 'kb'); q.thing.mat(0).ext(0); q.bulb(mid, 2.95, .05, .9, [.7, .9, 1], .8, 0, 1); } else q.bulb(mid, 2.85, .05, .8, [1, .70, .36], 1.1, 0, 1);
      } else {
        P.col(S.WHITE).ext(0, 0, 0, 0).mat(0).pic('roll' + s.roll, a, b, .16, top, -.10);
      }
      if (s.board >= 0) {
        var bw = Math.min(s.w - .3, 4.5), bh = bw / 4, y0 = 3.14, x0 = mid - bw / 2; T.col(S.WHITE).mat(0).ext(s.open ? .62 : .10, s.open && s.seed > .93 ? s.seed : 0, 0, 0).pic('b' + s.board, x0, x0 + bw, y0, y0 + bh, .17); F.col(DARK).box(x0 - .04, x0 + bw + .04, y0 - .04, y0 + bh + .04, .02, .165, 'kf');
        if (s.open) for (var i = -1; i < 2; i += 2) { F.col(DARK).rod([mid + i * bw * .28, y0 + bh, .16], [mid + i * bw * .28, y0 + bh + .22, .55], .018); q.bulb(mid + i * bw * .28, y0 + bh + .16, .56, .34, [1, .86, .62], 1.2, 0, 1); }
      }
      if (s.awn >= 0) {
        var out = 1.35 + s.seed * .5, drop = 2.62; q.thing.col(CLOTH[s.awn], 1, 1).ext(s.seed); q.thing.quad([a - .1, drop, out], [b + .1, drop, out], [b + .1, 3.12, .05], [a - .1, 3.12, .05], S.unit([0, 1, .4]), [0, 0, b - a + .2, 1.6], .9, .6); q.thing.quad([a - .1, drop - .24, out], [b + .1, drop - .24, out], [b + .1, drop, out], [a - .1, drop, out], [0, 0, 1], [0, 0, b - a + .2, .24], .9, .9); q.thing.mat(0).ext(0);
        [a, b].forEach(function (x) { F.col(DARK).rod([x, drop, out - .03], [x, 2.7, .02], .014); });
      }
      // Posters pasted between shops.
      if (R() < .5) { var px = s.s + s.w - .27, k = Math.floor(R() * 8); P.col(S.WHITE, .8).ext(0).mat(0).pic('p' + k, px - .02, px + .54, 1.0 + R() * .5, 1.9 + R() * .3, .012); }
    });
  }

  /* ---------- pieces used on the floors above ---------- */
  function shutters(q, a, b, c, d, R, k) {   // two louvred leaves folded back, not quite flat
    var P = q.sheetF, hw = (b - a) / 2, uv = S.sheet('shut' + k); P.col(S.WHITE, .9).ext(0).mat(0);
    [-1, 1].forEach(function (s) { var hinge = s < 0 ? a : b, open = .06 + R() * .30, tip = hinge + s * hw * Math.cos(open), z = .05 + hw * Math.sin(open); if (s < 0) P.quad([tip, c, z], [hinge, c, .04], [hinge, d, .04], [tip, d, z], S.unit([-Math.sin(open) * s, 0, 1]), uv, .9, 1); else P.quad([hinge, c, .04], [tip, c, z], [tip, d, z], [hinge, d, .04], S.unit([-Math.sin(open) * s, 0, 1]), uv, .9, 1); });
  }
  function closed(q, a, b, c, d, z, k) { var P = q.sheet, m = (a + b) / 2; P.col(S.WHITE, .85).ext(0).mat(0).pic('shut' + k, a, m, c, d, z); P.pic('shut' + k, m, b, c, d, z); }
  function railing(q, x0, x1, y, z, h, k, ends) {   // cast iron: a picture with holes, and a real handrail
    var P = q.sheetF, n = Math.max(1, Math.round((x1 - x0) / (h * 2.6))), i, s = (x1 - x0) / n; P.col(IRON, 2.2).mat(0).ext(0, 0, 1, 0); for (i = 0; i < n; i++) P.pic('rail' + k, x0 + i * s, x0 + (i + 1) * s, y, y + h, z);
    if (ends) [x0, x1].forEach(function (x, j) { P.quad([x, y, j ? z : .02], [x, y, j ? .02 : z], [x, y + h, j ? .02 : z], [x, y + h, j ? z : .02], [j ? 1 : -1, 0, 0], S.sheet('rail' + k)); }); P.ext(0);
    q.thingF.col(IRON, 1.6, 0).box(x0 - .03, x1 + .03, y + h, y + h + .05, z - .03, z + .03, 'lr'); if (ends) { q.thingF.box(x0 - .03, x0 + .03, y + h, y + h + .05, 0, z, 'k'); q.thingF.box(x1 - .03, x1 + .03, y + h, y + h + .05, 0, z, 'k'); }
  }
  function cooler(q, x, y, R) { // an air conditioner and its dripping pipe
    var F = q.thingF; F.col([.52, .52, .49], .8, 0).box(x, x + .82, y, y + .56, .04, .40, 'k', .6); F.col([.06, .06, .06]).quad([x + .08, y + .06, .405], [x + .52, y + .06, .405], [x + .52, y + .5, .405], [x + .08, y + .5, .405], [0, 0, 1]); F.col([.30, .29, .27]).rod([x + .7, y, .08], [x + .7, Math.max(4.4, y - 2.4 - R() * 2), .06], .018);
  }
  function pipe(q, x, h) { q.thingF.col([.22, .17, .13], 1, 0).rod([x, .2, .09], [x, h - .1, .09], .05, .8); }
  // Trim that follows an arch.
  function archTrim(q, a, b, d, arch, c) { var F = q.thingF, hw = (b - a) / 2, m = (a + b) / 2, sp = d - hw * arch; F.col(c, 1, 0); for (var i = 0; i < 6; i++) { var t = i / 6 * Math.PI, u = (i + 1) / 6 * Math.PI, f = function (t, k) { return [m - Math.cos(t) * hw * k, sp + Math.sin(t) * hw * arch * k, .07]; }; F.quad(f(t, 1.02), f(u, 1.02), f(u, 1.22), f(t, 1.22), [0, 0, 1], null, .9, 1); F.quad(f(t, 1.22), f(u, 1.22), [f(u, 1.22)[0], f(u, 1.22)[1], 0], [f(t, 1.22)[0], f(t, 1.22)[1], 0], S.unit([-Math.cos((t + u) / 2), Math.sin((t + u) / 2), 0])); } }

  /* ---------- five fronts ---------- */
  function colonial(q, o, w, R) {
    var n = w.bays, bw = w.len / n, ww = Math.min(1.25, bw - 1.05), trim = mix(o.base, TRIM, .55), kind = Math.floor(R() * 4), f, b, arches = o.seed > .38, bal = R() < .75 ? Math.floor(R() * Math.min(2, o.floors)) : -1, b0 = Math.floor(R() * n * .4), b1 = Math.max(b0 + 1, n - Math.floor(R() * n * .4)), k = SHUT(o);
    for (f = 0; f < o.floors; f++) {
      var y = GROUND + f * FLOOR, arch = arches && f < o.floors - 1 ? .62 : 0;
      for (b = 0; b < n; b++) {
        var on = f === bal && b >= b0 && b < b1, x = b * bw, a = x + (bw - ww) / 2, e = a + ww, c = y + (on ? .04 : .62), d = y + 2.72; holed(q, x, x + bw, y, y + FLOOR, a, e, c, d, .24, arch);
        var u = R(); if (u < .24) closed(q, a, e, c, d, -.08, k); else { pane(q, a, e, c, d, -.2, u < .74 ? 0 : 3, R(), arch); if (!arch && R() < .85) shutters(q, a, e, c, d, R, k); }
        if (!on) q.thingF.col(trim, 1, 0).box(a - .13, e + .13, c - .12, c, 0, .17, 'k'); if (arch) archTrim(q, a, e, d, arch, trim); else q.thingF.col(trim, 1, 0).box(a - .16, e + .16, d + .10, d + .24, 0, .20, 'k');
        if (R() < .13 && !on) cooler(q, x + .05, y + .1, R);
      }
      q.thing.col(trim, 1, 0).box(0, w.len, y - .13, y + .07, 0, .17, 'klr');
      if (f === bal) { var g0 = b0 * bw + .1, g1 = b1 * bw - .1; q.thing.col(trim, .9).box(g0, g1, y - .16, y, 0, 1.12, 'k', .5); for (b = b0; b <= b1; b++) q.thingF.col(trim).box(Math.min(g1 - .16, Math.max(g0, b * bw - .08)), Math.min(g1, Math.max(g0 + .16, b * bw + .08)), y - .52, y - .16, 0, .74, 'kt', .5); railing(q, g0 + .05, g1 - .05, y + .02, 1.06, .92, kind, 1); if (R() < .5) plants(q, g0, g1, y, .94, R); }
    }
    [0, w.len - .42].forEach(function (x) { q.wall.box(x, x + .42, .16, o.h, 0, .11, 'kbt', .8); });
    // Cornice with its brackets, then a balustrade or a plain parapet with a raised middle.
    q.thing.col(trim, 1, 0).box(0, w.len, o.h - .08, o.h + .16, 0, .42, 'k', .7); q.thing.box(0, w.len, o.h + .16, o.h + .34, 0, .56, 'k', .8); for (var i = .25; i < w.len - .2; i += .62) q.thingF.col(trim, .9).box(i, i + .2, o.h - .34, o.h - .08, 0, .34, 'kt', .6);
    if (o.roof < .45) { for (b = 0; b <= n; b += 1) q.thing.col(trim).box(Math.min(w.len - .4, b * bw), Math.min(w.len, b * bw + .4), o.h + .34, o.h + 1.36, .05, .42, 'b'); q.thing.box(0, w.len, o.h + 1.2, o.h + 1.34, .1, .38, 'lr'); for (i = .5; i < w.len - .5; i += .34) q.thingF.col(trim, .95).box(i, i + .14, o.h + .34, o.h + 1.2, .16, .30, 'tb', .7); }
    else { q.wall.box(0, w.len, o.h + .34, o.h + 1.2, .02, .30, 'b'); q.thing.col(trim).box(0, w.len, o.h + 1.2, o.h + 1.32, -.02, .38, 'b'); if (w.len > 9) { var m = w.len / 2, hw = Math.min(2.6, w.len * .22); for (i = 0; i < 6; i++) { var t = i / 6 * Math.PI, t1 = (i + 1) / 6 * Math.PI; q.wall.quad([m - Math.cos(t) * hw, o.h + 1.3, .3], [m - Math.cos(t1) * hw, o.h + 1.3, .3], [m - Math.cos(t1) * hw, o.h + 1.3 + Math.sin(t1) * 1.3, .3], [m - Math.cos(t) * hw, o.h + 1.3 + Math.sin(t) * 1.3, .3], [0, 0, 1], [m - Math.cos(t) * hw, o.h, m - Math.cos(t1) * hw, o.h + 1.3]); } } }
  }
  function SHUT(o) { return Math.floor(o.seed * 3.99); }
  function plants(q, x0, x1, y, z, R) { for (var x = x0 + .4; x < x1 - .3; x += .7 + R() * .9) { q.thingF.col([.34, .13, .07], 1, 0).lathe(x, z - .14, [[.10, y + .02], [.14, y + .26]], 6); leaves(q, x, y + .5, z - .14, .34, 2, R); } }
  function leaves(q, x, y, z, r, n, R) { var L = q.leaf; L.col(S.WHITE).mat(0); for (var i = 0; i < n; i++) { var t = R() * 3.14, dx = Math.cos(t) * r, dz = Math.sin(t) * r, u = R(), v = R(); L.ext(R()); L.v(x - dx, y - r, z - dz, 0, .5, .8, u, v, .5); L.v(x + dx, y - r, z + dz, 0, .5, .8, u + .3, v, .5); L.v(x + dx, y + r, z + dz, 0, .8, .5, u + .3, v + .3, 1); L.v(x - dx, y + r, z - dz, 0, .8, .5, u, v + .3, 1); } }

  function deco(q, o, w, R) {
    var n = w.bays, bw = w.len / n, trim = mix(o.base, [.92, .90, .84], .6), band = mix(o.shut, [.6, .3, .2], .3), f, b, mid = n > 3 ? Math.floor(n / 2) : -1;
    for (f = 0; f < o.floors; f++) {
      var y = GROUND + f * FLOOR;
      for (b = 0; b < n; b++) {
        var x = b * bw; if (b === mid) { holed(q, x, x + bw, y, y + FLOOR, x + .55, x + bw - .55, y, y + FLOOR, .3); pane(q, x + .55, x + bw - .55, y, y + FLOOR, -.26, 2, o.seed, 0, .5); continue; }
        var a = x + .34, e = x + bw - .34, c = y + .92, d = y + 2.5; holed(q, x, x + bw, y, y + FLOOR, a, e, c, d, .26); pane(q, a, e, c, d, -.2, R() < .56 ? 0 : 3, R()); q.thingF.col(DARK, 2); [.33, .66].forEach(function (t) { q.thingF.box(a, e, c + (d - c) * t - .02, c + (d - c) * t + .02, -.18, -.14, 'klr'); }); q.thingF.box((a + e) / 2 - .02, (a + e) / 2 + .02, c, d, -.18, -.14, 'ktb');
        if (R() < .16) cooler(q, a + .1, y + .12, R);
      }
      // Long eyebrows and rounded balconies: everything on an art deco front runs sideways.
      [[0, mid < 0 ? n : mid], [mid + 1, n]].forEach(function (s, i) {
        if (mid < 0 && i) return; var x0 = s[0] * bw + .1, x1 = s[1] * bw - .1; if (x1 - x0 < 1.5) return; q.thing.col(trim, 1, 0).box(x0, x1, y + 2.62, y + 2.74, 0, .62, 'k', .6);
        if ((f + i) % 2 === 0 && x1 - x0 > 3) { rounded(q, x0 + .15, x1 - .15, y - .18, y + .72, 1.18, o.base, trim); q.thingF.col(IRON, 2, 0); [.86, 1.0].forEach(function (h) { q.thingF.box(x0 + .8, x1 - .8, y + h, y + h + .035, 1.12, 1.16, 'lr'); }); if (R() < .6) plants(q, x0 + .6, x1 - .6, y - .1, .9, R); }
      });
      q.thingF.col(band, 1, 0).box(0, w.len, y + .30, y + .38, 0, .035, 'klr'); q.thingF.box(0, w.len, y + .48, y + .56, 0, .035, 'klr');
    }
    q.wall.box(0, w.len, o.h, o.h + 1.0, -.25, .02, 'b'); q.thing.col(trim, 1, 0).box(0, w.len, o.h + 1, o.h + 1.12, -.28, .1, 'b');
    if (mid >= 0) { // the stair tower and its fins
      var m = (mid + .5) * bw, top = o.h + 2.7; q.wall.box(m - bw / 2, m + bw / 2, o.h, top, -.6, .05, 'b'); [-.62, 0, .62].forEach(function (s) { q.thing.col(trim, 1, 0).box(m + s - .09, m + s + .09, GROUND, top + .8, 0, .44, 'kb'); }); q.thing.box(m - bw / 2 - .1, m + bw / 2 + .1, top, top + .16, -.6, .3); q.thingF.col([.5, .5, .5]).rod([m, top + .7, .1], [m, top + 3.4, .1], .03); q.bulb(m, top + 3.5, .1, .5, [1, .12, .14], 1.6, .3);
      [-.62, .62].forEach(function (s) { for (var h = GROUND + .4; h < top + .5; h += .42) q.bulb(m + s, h, .5, .12, o.special ? [1, .72, .2] : [1, .46, .52], 1.2, 0, 1); });
    }
  }
  function rounded(q, x0, x1, y0, y1, z, c, trim) {   // a balcony front with quarter-circle ends
    var r = Math.min(z, (x1 - x0) / 2 - .1), p = [[x0, 0]], i; for (i = 0; i <= 4; i++) { var t = i / 4 * Math.PI / 2; p.push([x0 + r - Math.cos(t) * r, z - r + Math.sin(t) * r]); } for (i = 4; i >= 0; i--) { t = i / 4 * Math.PI / 2; p.push([x1 - r + Math.cos(t) * r, z - r + Math.sin(t) * r]); } p.push([x1, 0]);
    var u = 0; for (i = 0; i + 1 < p.length; i++) { var a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; var n = [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l]; q.wall.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n, [u, y0, u + l, y1], .75, 1); q.thing.col(trim, 1, 0).quad([a[0], y1, a[1]], [b[0], y1, b[1]], [b[0] * .98 + (x0 + x1) * .01, y1, b[1] * .9], [a[0] * .98 + (x0 + x1) * .01, y1, a[1] * .9], [0, 1, 0]); q.thing.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y0, 0], [a[0], y0, 0], [0, -1, 0], null, .55); u += l; }
  }

  function flats(q, o, w, R) {
    var n = w.bays, bw = w.len / n, f, b, conc = mix(o.base, [.5, .5, .48], .6), offset = Math.floor(R() * 2), every = 2 + Math.floor(R() * 2), kind = Math.floor(R() * 4);
    for (f = 0; f < o.floors; f++) {
      var y = GROUND + f * FLOOR;
      for (b = 0; b < n; b++) {
        var x = b * bw, bal = b % every === offset, a = x + (bw - (bal ? 1.5 : 1.55)) / 2, e = a + (bal ? 1.5 : 1.55), c = y + (bal ? .06 : .95), d = y + 2.35; holed(q, x, x + bw, y, y + FLOOR, a, e, c, d, .2); pane(q, a, e, c, d, -.17, R() < .58 ? 0 : 3, R());
        if (bal) { q.thing.col(conc, 1, 0).box(x + .08, x + bw - .08, y - .14, y, 0, 1.1, 'k', .5); railing(q, x + .1, x + bw - .1, y + .02, 1.04, .9, kind, 1); q.thingF.col(conc, .9).box(x + .08, x + bw - .08, y + 2.72, y + 2.8, 0, .9, 'k', .6); if (R() < .55) { q.sheetF.col(S.WHITE).mat(0).ext(0, R(), 1, 0).pic('wash' + (R() < .5 ? 0 : 1), x + .2, x + bw - .2, y + 1.15, y + 2.25, .92); q.sheetF.ext(0); } else plants(q, x, x + bw, y, .9, R); }
        else { q.thingF.col(conc, 1, 0).box(a - .28, e + .28, d + .12, d + .2, 0, .58, 'k', .6); q.sheetF.col(IRON, 2.4).mat(0).ext(0, 0, 1, 0).pic('grill' + (o.seed < .5 ? 0 : 1), a, e, c, d, .05); q.sheetF.ext(0); if (R() < .34) cooler(q, a + .3, c - .72, R); }
      }
      q.thingF.col(conc, .9).box(0, w.len, y - .07, y + .03, 0, .05, 'klr');
    }
    for (b = 0; b <= n; b += 3) pipe(q, Math.min(w.len - .15, b * bw + .12), o.h); q.wall.box(0, w.len, o.h, o.h + 1.05, -.2, .02, 'b'); q.thing.col(conc, 1, 0).box(0, w.len, o.h + 1.05, o.h + 1.12, -.24, .06, 'b');
  }

  function office(q, o, w, R) {
    var n = w.bays, bw = w.len / n, f, b, fin = mix(o.base, [.7, .7, .68], .5);
    for (f = 0; f < o.floors; f++) {
      var y = GROUND + f * FLOOR, late = R() < .62, seed = R(); for (b = 0; b < n; b++) { var x = b * bw; holed(q, x, x + bw, y, y + FLOOR, x + .12, x + bw - .12, y + .95, y + 2.86, .3); pane(q, x + .12, x + bw - .12, y + .95, y + 2.86, -.25, late && R() < .85 ? 2 : 3, seed); q.thingF.col(DARK, 2).box(x + bw / 2 - .025, x + bw / 2 + .025, y + .95, y + 2.86, -.24, -.18, 'ktb'); if (R() < .3) cooler(q, x + .4, y + .22, R); }
      q.thing.col(fin, 1, 0).box(0, w.len, y + 2.92, y + 3.02, 0, .7, 'klr', .6);
    }
    for (b = 0; b <= n; b++) q.wall.box(Math.max(0, b * bw - .16), Math.min(w.len, b * bw + .16), GROUND, o.h + .5, 0, .5, 'kb', .9); q.wall.box(0, w.len, o.h, o.h + 1.1, -.2, .02, 'b'); q.thing.col(fin, 1, 0).box(0, w.len, o.h + 1.1, o.h + 1.2, -.24, .1, 'b');
  }

  function gothic(q, o, w, R) {   // red brick and pale stone: the New Market
    var n = w.bays, bw = w.len / n, f, b, st = [.74, .68, .56], ww = Math.min(1.3, bw - .9);
    for (f = 0; f < o.floors; f++) { var y = GROUND + f * FLOOR; for (b = 0; b < n; b++) { var x = b * bw, a = x + (bw - ww) / 2, e = a + ww, c = y + .7, d = y + 2.85; holed(q, x, x + bw, y, y + FLOOR, a, e, c, d, .3, 1.25); pane(q, a, e, c, d, -.24, R() < .7 ? 0 : 3, R(), 1.25); archTrim(q, a, e, d, 1.25, st); q.thingF.col(st, 1, 0).box(a - .15, e + .15, c - .16, c, 0, .16, 'k'); } q.thing.col(st, 1, 0).box(0, w.len, y - .14, y + .08, 0, .16, 'klr'); q.thingF.col(st, .95).box(0, w.len, y + 1.2, y + 1.32, 0, .03, 'klr'); }
    q.thing.col(st, 1, 0).box(0, w.len, o.h - .1, o.h + .2, 0, .4, 'k', .7); for (b = 0; b < n; b++) { x = (b + .5) * bw; q.wall.quad([x - bw * .46, o.h + .2, .1], [x + bw * .46, o.h + .2, .1], [x, o.h + 2.1, .1], [x, o.h + 2.1, .1], [0, 0, 1], [x - bw * .46, 0, x + bw * .46, 2]); q.thingF.col(st); q.thingF.rod([x - bw * .48, o.h + .2, .12], [x, o.h + 2.2, .12], .07); q.thingF.rod([x + bw * .48, o.h + .2, .12], [x, o.h + 2.2, .12], .07); } for (b = 0; b <= n; b++) { x = Math.min(w.len - .2, Math.max(.2, b * bw)); q.thing.col(st).box(x - .2, x + .2, .16, o.h + 1.0, 0, .3, 'kb'); q.thing.quad([x - .2, o.h + 1, .3], [x + .2, o.h + 1, .3], [x, o.h + 2.2, .1], [x, o.h + 2.2, .1], [0, .3, 1]); }
  }
  var FRONTS = [colonial, deco, flats, office, gothic];

  /* ---------- roofs ---------- */
  function roof(q, o, R) {
    var w = o.x1 - o.x0, d = o.z1 - o.z0, T = q.thing, F = q.thingF; q.at(o.x0, 0, o.z0, 1, 0); // here z runs towards the south, so depth is negative
    q.wall.col([.20, .19, .18], 1, 2).quad([0, o.h + .02, 0], [w, o.h + .02, 0], [w, o.h + .02, -d], [0, o.h + .02, -d], [0, 1, 0], [o.x0, o.z0, o.x1, o.z1]);
    var sx = R() * (w - 4), sz = -(3 + R() * (d - 8)); q.wall.col(o.base, .8, 0).box(sx, sx + 3.2, o.h, o.h + 2.5, sz - 3, sz, 'b'); if (!o.special) for (var i = 0; i < 1 + R() * 2.6; i++) { var x = 1.2 + R() * (w - 2.4), z = -(2 + R() * (d - 4)); T.col([.045, .05, .055], 1, 0).lathe(x, z, [[.72, o.h + .5], [.74, o.h + 1.5], [.55, o.h + 1.75], [.22, o.h + 1.85], [.2, o.h + 1.95], [0, o.h + 1.96]], 10); T.col([.3, .28, .26]).box(x - .7, x + .7, o.h, o.h + .5, z - .7, z + .7, 'b'); }
    if (R() < .6) { var ax = 1 + R() * (w - 2), az = -(1 + R() * 3), ah = 2.2 + R() * 1.6; F.col([.3, .3, .3], 1, 0).rod([ax, o.h, az], [ax, o.h + ah, az], .025); for (i = 0; i < 5; i++) F.rod([ax - .5 + i * .06, o.h + ah - .1 - i * .16, az - .5], [ax - .5 + i * .06, o.h + ah - .1 - i * .16, az + .5], .012); }
    if (R() < .45) { q.sheetF.col(S.WHITE).mat(0).ext(0, R(), 1, 0); var cx = 1 + R() * (w - 6); for (i = 0; i < 2; i++) q.sheetF.pic('wash' + i, cx + i * 2.2, cx + 2.1 + i * 2.2, o.h + 1.0, o.h + 2.1, -(d * .55)); q.sheetF.ext(0); }
    if (R() < .3) { q.bulb(sx + 1.6, o.h + 2.3, sz + .1, 1.0, [1, .66, .34], 1.1); }
  }

  /* ---------- one building ---------- */
  function build(q, o, plan) {
    var R = Plan.rng(o.id * 977 + 13), W = q.wall;
    o.faces.forEach(function (w) {
      q.at(w.ox, 0, w.oz, w.tx, w.tz); W.col(o.base, 1, o.style === 4 ? 1 : 0).ext(o.seed, .4 + .6 * R(), 0, 0); shops(q, o, w, R); FRONTS[o.style](q, o, w, R);
      // Upright signs hang out over the pavement.
      w.ups.forEach(function (u) {
        var h = 4.5, wd = 1.5, z0 = .55, y = u.y, T = q.sheet, uv = S.sheet('u' + u.k), x = u.s, s = R(); T.col(S.WHITE).mat(0).ext(.85, s > .86 ? s : 0, 0, 0); T.quad([x - .09, y, z0], [x - .09, y, z0 + wd], [x - .09, y + h, z0 + wd], [x - .09, y + h, z0], [-1, 0, 0], uv); T.quad([x + .09, y, z0 + wd], [x + .09, y, z0], [x + .09, y + h, z0], [x + .09, y + h, z0 + wd], [1, 0, 0], uv);
        q.thing.col(DARK, 1, 0).box(x - .10, x + .10, y - .07, y, z0 - .04, z0 + wd + .04, ''); q.thing.box(x - .10, x + .10, y + h, y + h + .07, z0 - .04, z0 + wd + .04, ''); q.thing.box(x - .10, x + .10, y, y + h, z0 + wd, z0 + wd + .05, 'kbt'); q.thingF.rod([x, y + h - .4, 0], [x, y + h - .4, z0], .035); q.thingF.rod([x, y + .4, 0], [x, y + .4, z0], .035); q.thingF.rod([x, y + h + 1.1, 0], [x, y + h, z0 + wd], .015);
        q.bulb(x, y + h / 2, z0 + wd / 2, 4.2, Plan.UPLIGHT[u.k], .16, -1);
      });
      // Wires along the front, sagging from hook to hook.
      for (var c = 0; c < 3; c++) for (var i = 0, m = Math.max(1, Math.round(w.len / 5)); i < m; i++) { var a = i / m * w.len, b = (i + 1) / m * w.len, y0 = 4.34 + c * .09, sag = .10 + R() * .16; q.thingF.col([.02, .02, .022], 1, 0).rod([a, y0, .22], [(a + b) / 2, y0 - sag, .24], .014); q.thingF.rod([(a + b) / 2, y0 - sag, .24], [b, y0, .22], .014); }
      if (o.drape) { var hue = Plan.HUE[(o.id + o.drape) % 4], two = Plan.HUE[(o.id + 1) % 4], x; for (x = .5; x < w.len - .2; x += .92) for (var y1 = o.h - .3, j = 0; y1 > 4.7; y1 -= .46, j++) q.bulb(x, y1, .62, .13, o.drape > 1 && j % 2 ? two : hue, 1.5, .1 + .8 * ((j * 7 + Math.round(x * 3)) % 11) / 11); }
    });
    // Walls nobody dresses: party walls and the courtyard side.
    [['n', o.x1, o.z1, -1, 0, o.x1 - o.x0], ['s', o.x0, o.z0, 1, 0, o.x1 - o.x0], ['e', o.x1, o.z0, 0, 1, o.z1 - o.z0], ['w', o.x0, o.z1, 0, -1, o.z1 - o.z0]].forEach(function (f) {
      if (o.faces.some(function (w) { return w.f === f[0]; })) return; q.at(f[1], 0, f[2], f[3], f[4]); W.col(o.base, .62, 3).ext(o.seed, 1, 0, 0).face(0, f[5], 0, o.h + 1, 0, .6, 1);
    });
    roof(q, o, R);
    if (o.bill) hoarding(q, o, R);
    W.mat(0);
  }

  // A painted hoarding on the roof, on a frame, lit from below.
  function hoarding(q, o, R) {
    var w = o.faces.filter(function (f) { return f.f === o.bill.f; })[0], L = Math.min(w.len - 1.5, 13), h = L / 2, x = (w.len - L) / 2, y = o.h + 1.7, i; q.at(w.ox, 0, w.oz, w.tx, w.tz);
    q.sheet.col(S.WHITE).mat(0).ext(.40, 0, 0, 0).pic('h' + o.bill.k, x, x + L, y, y + h, -.6); q.thing.col(DARK, 1.4, 0).box(x - .12, x + L + .12, y - .12, y + h + .12, -.85, -.62, 'f'); for (i = 0; i <= 5; i++) { var u = x + i * L / 5; q.thingF.col([.12, .12, .13], 1, 0).rod([u, o.h, -.8], [u, y + h, -.8], .06); q.thingF.rod([u, o.h, -3.4], [u, y + h * .7, -.85], .05); }
    for (i = 0; i < 5; i++) { u = x + (i + .5) * L / 5; q.thingF.rod([u, y - .1, -.6], [u, y - .35, .5], .03); q.thing.col([1, .94, .8], 1, 3).ext(.9).box(u - .18, u + .18, y - .4, y - .3, .4, .55, ''); q.thing.mat(0).ext(0); q.bulb(u, y - .25, .45, 1.1, [1, .92, .76], 1.1); }
  }

  root.Houses = { build: build, leaves: leaves, railing: railing, plants: plants, mix: mix, CLOTH: CLOTH, GROUND: GROUND, FLOOR: FLOOR };
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Houses;
