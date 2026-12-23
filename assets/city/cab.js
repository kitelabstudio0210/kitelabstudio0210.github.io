/* The driver's seat: the inside of the cab, the hands on the wheel, the dials,
   the meter and the mirror. Same axes as the taxi: x to the right, y up, z
   forward, in metres, with the driver on the right as in every car in India. */
(function (root) {
  'use strict';
  var node = typeof require !== 'undefined' && typeof module !== 'undefined', S = root.Shapes || (node ? require('./shapes.js') : null), M = root.Movers || (node ? require('./movers.js') : null), unit = S.unit, cross = S.cross, melt = S.melt, limb = S.limb, TAU = Math.PI * 2;
  // Pictures on the dashboard sheet (_art/dash.html), 1024 x 512: [x, y, w, h].
  var CELL = { speed: [0, 0, 256, 256], fuel: [256, 0, 128, 128], temp: [256, 128, 128, 128], radio: [384, 0, 512, 112], hire: [896, 0, 128, 112], meter: [0, 256, 384, 128], card: [384, 112, 640, 288], digit: [0, 400, 80, 112] };
  // Materials: 0 dull, 1 skin, 2 chrome, 3 lamp, 4 printed, 5 dial, 6 number, 7 mirror, 8 cloth, 9 paint, 10 radio, 11 bakelite, 12 windscreen.
  var RUBBER = [.016, .016, .018], VINYL = [.034, .030, .028], YELLOW = [.82, .43, .03], CREAM = [.62, .55, .42], CHROME = [.62, .62, .64], SKIN = [.33, .165, .085], KHAKI = [.36, .27, .14], IVORY = [.66, .58, .42];
  var A = [0, .469, -.883], Y = [0, .883, .469], HUB = [.34, .98, .50], R = .205;   // the wheel: which way it faces, its up, its middle, its radius
  // What can turn, and about which point: 1 wheel, 2 left hand, 3 right hand, 4 hanging things, 5 to 7 needles, 8 and 9 wipers, 10 the horse's head.
  var TILT = unit([0, .40, -.92]), UPD = unit([0, .92, .40]), DIALS = { speed: [.34, 1.006, .624, .062], fuel: [.240, .992, .618, .034], temp: [.440, .992, .618, .034] }, HOOK = [.085, 1.525, .425];
  var PIVOT = [[0, 0, 0], HUB, HUB, HUB, HOOK, DIALS.speed, DIALS.fuel, DIALS.temp, [-.30, 1.05, .975], [.30, 1.05, .975], [-.345, 1.118, .775], [0, 0, 0]].map(function (p) { return p.slice(0, 3); });

  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; } function mix(a, b, t) { return a + (b - a) * t; } function mix3(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  function glass(u, v) { return [u * mix(.700, .625, v), 1.045 + .50 * v, .975 - .515 * v - .055 * u * u]; }   // the windscreen: -1 to 1 across, 0 to 1 up
  var ONLY = 0;   // 1/255 for things that only wide screens get, 2/255 for upright phones
  // A round pipe along a line of points, as thick as r says on the way; w gives how much of a turn each end takes part in.
  function pipe(m, pts, r, seg, closed, part, w, flat) {
    var n = pts.length, p = null, rings = [], i, j; for (i = 0; i < n + (closed ? 1 : 0); i++) {
      var o = pts[i % n], a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], d = unit(add(b, a, -1)), t = i / (n - 1); if (!p) p = unit(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); var k = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; p = unit(add(p, d, -k)); var q = cross(p, d), rr = typeof r === 'function' ? r(t) : r, ring = [];
      for (j = 0; j <= seg; j++) { var c = Math.cos(j / seg * TAU), s = Math.sin(j / seg * TAU); ring.push({ p: add(add(o, p, c * rr), q, s * rr * (flat || 1)), n: unit(add([p[0] * c, p[1] * c, p[2] * c], q, s / (flat || 1))), t: t, u: j / seg }); } rings.push(ring);
    }
    for (i = 0; i + 1 < rings.length; i++) for (j = 0; j < seg; j++) [rings[i][j], rings[i + 1][j], rings[i + 1][j + 1], rings[i][j + 1]].forEach(function (k) { if (part) m.ext(part / 255, w ? w(k.t) : 1, part === 4 ? 1 : 0, ONLY); M.put(m, k.p, k.n, [k.u, k.t], 1); });
    if (part) m.ext(0, 0, 0, 0);
  }
  function ball(m, c, r, n, sq) { for (var i = 0; i < n; i++) for (var j = 0; j < n + 2; j++) [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].forEach(function (q) { var a = q[0] / n * Math.PI, b = q[1] / (n + 2) * TAU, e = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; M.put(m, [c[0] + e[0] * r, c[1] + e[1] * r * (sq || 1), c[2] + e[2] * r], e, [j / n, i / n], 1); }); }
  // Rows of points with a normal worked out between them. rows[i][j]; ao(i, j) shades it.
  function skin(m, rows, flip, uv, ao) {
    function nor(i, j) { var a = rows[Math.max(0, i - 1)][j], b = rows[Math.min(rows.length - 1, i + 1)][j], c = rows[i][Math.max(0, j - 1)], d = rows[i][Math.min(rows[i].length - 1, j + 1)], n = unit(cross(add(b, a, -1), add(d, c, -1))); return flip ? [-n[0], -n[1], -n[2]] : n; }
    for (var i = 0; i + 1 < rows.length; i++) for (var j = 0; j + 1 < rows[i].length; j++) [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].forEach(function (q) { var p = rows[q[0]][q[1]]; M.put(m, p, nor(q[0], q[1]), uv ? uv(q[0], q[1]) : [p[0], p[2]], ao ? ao(q[0], q[1]) : 1); });
  }
  // A picture from the sheet on a flat card: middle, half width, half height, which way is right and up.
  function print(m, cell, c, w, h, right, up, flip) { var n = cross(up, right), x = [-1, 1, 1, -1], y = [-1, -1, 1, 1]; if (n[2] > 0) n = [-n[0], -n[1], -n[2]]; for (var i = 0; i < 4; i++) M.put(m, add(add(c, right, x[i] * w), up, y[i] * h), n, [(cell[0] + 1 + (x[i] * (flip ? -1 : 1) * .5 + .5) * (cell[2] - 2)) / 1024, (cell[1] + 1 + (.5 - y[i] * .5) * (cell[3] - 2)) / 512], 1); }
  function disc(m, cell, c, r, right, up) { var n = cross(up, right), e = function (a, k) { return [add(add(c, right, Math.cos(a) * r * k), up, Math.sin(a) * r * k), [(cell[0] + (.5 + Math.cos(a) * .497 * k) * cell[2]) / 1024, (cell[1] + (.5 - Math.sin(a) * .497 * k) * cell[3]) / 512]]; }; if (n[2] > 0) n = [-n[0], -n[1], -n[2]]; for (var i = 0; i < 40; i++) [e(0, 0), e(i / 40 * TAU, 1), e((i + 1) / 40 * TAU, 1), e(0, 0)].forEach(function (q) { M.put(m, q[0], n, q[1], 1); }); }
  function ringAt(c, r, a0, a1, n, X, Yy, k) { var o = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; o.push(add(add(c, X, Math.sin(a) * r), Yy, Math.cos(a) * r * (k || 1))); } return o; }

  /* ---------- a hand that holds the wheel ----------
     The left one, palm down: x towards the thumb, y the back of the hand, z towards the fingertips. */
  var BETA = .60, PSI = .86, GRIP = [.006, -.0275, .095];
  function grip(x, f, r) { var a = f * Math.PI / 180, z = GRIP[2] + (x - GRIP[0]) * Math.tan(BETA); return [x, GRIP[1] + Math.cos(a) * r, z + Math.sin(a) * r / Math.cos(BETA * .6)]; }
  var FINGERS = [[.0275, 1, .0090], [.0085, 1.05, .0094], [-.0105, 1, .0090], [-.0280, .84, .0080]].map(function (q, i) { var x = q[0], l = q[1]; return { r: q[2], k: grip(x, -16 + i * 3, .0335), j: [grip(x, -16 + i * 3, .0335), grip(x * .98, 58, .0365 * l), grip(x * .96, 108, .0282), grip(x * .95, 158, .0242)] }; });
  function hand(x, y, z) {
    var d = 9, i, f, g; for (i = 0; i < 4; i++) d = melt(d, limb(x, y, z, [.013 - i * .0085, -.004, .004], FINGERS[i].k, .0135, .0112), .012);
    d = melt(d, limb(x, y, z, [.0, -.003, .012], [.002, -.002, -.060], .0215, .0205), .016); d = melt(d, limb(x, y, z, [.010, -.003, .012], [.012, -.003, -.060], .0190, .0185), .012); d = melt(d, limb(x, y, z, [.014, -.011, .016], [.041, -.013, .052], .0165, .0135), .014);
    f = melt(limb(x, y, z, [.041, -.013, .052], [.0545, -.0095, .083], .0128, .0108), limb(x, y, z, [.0545, -.0095, .083], [.0625, -.0100, .110], .0108, .0088), .003); d = melt(d, f, .007);
    for (i = 0; i < 4; i++) { var q = FINGERS[i], j = q.j, r = q.r; g = melt(limb(x, y, z, j[0], j[1], r * 1.08, r), limb(x, y, z, j[1], j[2], r * 1.03, r * .94), .003); g = melt(g, limb(x, y, z, j[2], j[3], r * .94, r * .82), .002); d = melt(d, g, .0045); } return d;
  }
  function arms(m) {
    var c = S.clay(hand, [-.050, -.070, -.060], [.078, .030, .140], .0043), sb = Math.sin(BETA), cb = Math.cos(BETA), sp = Math.sin(PSI), cp = Math.cos(PSI);
    [-1, 1].forEach(function (s) {
      var th = s * .90, X = [1, 0, 0], N = add([X[0] * Math.sin(th), 0, 0], Y, Math.cos(th)), T = add([X[0] * Math.cos(th) * -s, 0, 0], Y, Math.sin(th) * s), o = add(HUB, N, R), part = s < 0 ? 2 : 3;
      function way(q) { var u = q[0] * cb + q[2] * sb, e = q[2] * cb - q[0] * sb; return add(add([T[0] * u, T[1] * u, T[2] * u], A, q[1] * cp - e * sp), N, q[1] * sp + e * cp); }   // from the hand's own axes to the cab's
      function place(q) { return add(o, way([q[0] - GRIP[0], q[1] - GRIP[1], q[2] - GRIP[2]]), 1); }
      var P = c.p.map(place), Q = c.n.map(way); m.ext(part / 255, 1, 0, 0);
      c.q.forEach(function (f) { f.forEach(function (i) { var q = c.p[i], n = c.n[i], nail = Math.hypot((q[0] - .0635) / .0062, (q[2] - .1105) / .0085) < 1 && n[1] > .35, joint = 0; FINGERS.forEach(function (g) { joint = Math.max(joint, 1 - Math.hypot(q[0] - g.k[0], q[1] - g.k[1] - .010, q[2] - g.k[2]) / .013, 1 - Math.hypot(q[0] - g.j[1][0], q[1] - g.j[1][1] - .007, q[2] - g.j[1][2] - .005) / .011); }); m.col(nail ? [.50, .29, .20] : [SKIN[0] * (1 - .20 * joint), SKIN[1] * (1 - .30 * joint), SKIN[2] * (1 - .32 * joint)], 1, 1); M.put(m, P[i], Q[i], [q[0] * 9, q[2] * 9], c.a[i]); }); });
      // The forearm, down to an elbow that stays where it is, with the sleeve of a khaki shirt rolled up to it.
      var w0 = place([.004, -.003, -.034]), w1 = place([.005, -.003, -.062]), elbow = [.34 + s * .285, .865, .14], line = [w0, w1], i; for (i = 1; i <= 9; i++) { var t = i / 9, p = mix3(w1, elbow, t); p[1] -= Math.sin(t * Math.PI) * .018; line.push(p); }
      function weight(t) { t = Math.min(1, t * 1.05); return 1 - t * t * (3 - 2 * t); } m.col(SKIN, .97, 1); pipe(m, line, function (t) { return .0232 + .0165 * Math.sin(Math.min(1, t * 1.25) * 1.5708); }, 16, false, part, weight, .86);
      m.col(KHAKI, 1, 8); pipe(m, line.slice(5), function (t) { return .0455 + .012 * t + .0025 * Math.sin(t * 40); }, 16, false, part, function (t) { return weight(.45 + t * .55); }, .92); pipe(m, [mix3(line[5], line[4], .30), line[5], mix3(line[5], line[6], .5)], function (t) { return .0480 + .0035 * Math.sin(t * Math.PI); }, 16, false, part, function (t) { return weight(.42 + t * .06); }, .92);
      if (s < 0) { // a steel watch on the left wrist
        var d = unit(add(line[2], line[1], -1)), wc = mix3(line[1], line[2], .55), fw = weight(.13), up = unit(add(N, A, .75)), k = up[0] * d[0] + up[1] * d[1] + up[2] * d[2]; up = unit(add(up, d, -k)); m.col(CHROME, .9, 2); pipe(m, [add(wc, d, -.0085), wc, add(wc, d, .0085)], .0268, 18, false, part, function () { return fw; }, .90); m.ext(part / 255, fw, 0, 0); var f0 = add(wc, up, .0255), sd = cross(up, d); m.col(CHROME, 1, 2); pipe(m, [add(f0, up, -.004), add(f0, up, .005)], .0165, 18, false, part, function () { return fw; }); m.ext(part / 255, fw, 0, 0); m.col([.86, .84, .76], 1, 11);
        for (i = 0; i < 18; i++) { var a0 = i / 18 * TAU, a1 = (i + 1) / 18 * TAU, top = add(f0, up, .0051); [[0, 0], [a0, 1], [a1, 1], [a1, 1]].forEach(function (q) { M.put(m, q[1] ? add(add(top, d, Math.cos(q[0]) * .0150), sd, Math.sin(q[0]) * .0150) : top, up, [0, 0], 1); }); }
        m.col([.02, .02, .02], 1, 0); [[.9, .0085, .0011], [3.6, .0115, .0008]].forEach(function (q) { var dir = add([d[0] * Math.cos(q[0]), d[1] * Math.cos(q[0]), d[2] * Math.cos(q[0])], sd, Math.sin(q[0])), sidew = cross(dir, up), top = add(f0, up, .0057); [[0, -1], [0, 1], [1, 1], [1, -1]].forEach(function (e) { M.put(m, add(add(top, dir, e[0] * q[1]), sidew, e[1] * q[2]), up, [0, 0], 1); }); }); m.ext(0, 0, 0, 0);
      } else { // a red thread round the right one
        m.col([.55, .02, .03], 1, 8); pipe(m, ringRound(line[1], line[2], .45, .0262), .0021, 6, true, part, function () { return weight(.12); }); m.col([.85, .50, .04], 1, 8); pipe(m, ringRound(line[1], line[2], .58, .0266), .0019, 6, true, part, function () { return weight(.13); });
      }
    });
    function ringRound(a, b, t, r) { var d = unit(add(b, a, -1)), p = unit(cross(d, [0, 1, 0])), q = cross(p, d), c = mix3(a, b, t), o = []; for (var i = 0; i < 16; i++) { var k = i / 16 * TAU; o.push(add(add(c, p, Math.cos(k) * r), q, Math.sin(k) * r * .87)); } return o; }
  }

  /* ---------- the wheel ---------- */
  function wheel(m) {
    var X = [1, 0, 0]; m.col(IVORY, 1, 11); pipe(m, ringAt(HUB, R, 0, TAU, 63, X, Y).slice(0, -1), .0128, 12, true, 1);
    var low = add(HUB, A, -.035); [Math.PI * .5, Math.PI, Math.PI * 1.5].forEach(function (a) { [-1, 1].forEach(function (e) { var side = add([X[0] * Math.cos(a) * .011 * e, 0, 0], Y, -Math.sin(a) * .011 * e), dir = add([X[0] * Math.sin(a), 0, 0], Y, Math.cos(a)); m.col(CHROME, .95, 2); pipe(m, [add(add(low, dir, .03), side, 1), add(add(add(low, dir, .12), side, .8), A, .012), add(add(HUB, dir, R - .004), side, .6)], .0048, 8, false, 1); }); });
    m.col(CHROME, 1, 2); var ring = ringAt(add(HUB, A, -.004), .118, 1.75, TAU - 1.75, 26, X, Y); pipe(m, ring, .0050, 8, false, 1); [ring[0], ring[26], ring[13]].forEach(function (p) { pipe(m, [p, add(mix3(p, low, .7), A, .016)], .0042, 6, false, 1); });
    m.col(IVORY, .94, 11); pipe(m, [add(HUB, A, -.060), add(HUB, A, -.022), add(HUB, A, -.004), add(HUB, A, .004)], function (t) { return t < .5 ? .044 : t < .9 ? .040 : .030; }, 22, false, 1); m.col(CHROME, 1, 2); pipe(m, ringAt(add(HUB, A, .002), .0325, 0, TAU, 24, X, Y).slice(0, -1), .0032, 6, true, 1);
    m.ext(1 / 255, 1, 0, 0); var c = add(HUB, A, .0055), K = [[0, .024], [.018, .004], [0, -.024], [-.018, .004]].map(function (q) { return add(add(c, X, q[0]), Y, q[1]); }), mid = add(c, Y, .004); [[0, [.80, .03, .05]], [1, [.90, .55, .02]], [2, [.80, .03, .05]], [3, [.90, .55, .02]]].forEach(function (q) { m.col(q[1], 1, 11); [mid, K[q[0]], K[(q[0] + 1) % 4], mid].forEach(function (p) { M.put(m, p, A, [0, 0], 1); }); }); m.ext(0, 0, 0, 0);
    m.col(VINYL, 1.2, 0); pipe(m, [add(HUB, A, -.05), [.34, .84, .76]], .030, 14, false); m.col(CHROME, .9, 2); pipe(m, [[.325, .905, .60], [.24, .955, .575], [.10, 1.000, .565]], .0055, 8, false); m.col([.02, .02, .02], 1, 11); ball(m, [.092, 1.003, .564], .0150, 9); m.col(CHROME, .9, 2); pipe(m, [[.355, .905, .60], [.43, .950, .585], [.505, .985, .578]], .0038, 6, false); m.col([.02, .02, .02], 1, 11); ball(m, [.511, .988, .577], .0088, 8);
  }

  /* ---------- the dashboard ---------- */
  function dash(m) {
    var bend = function (x) { return -.075 * x * x; }, xs = [], i; for (i = 0; i <= 26; i++) xs.push(-.78 + i * .06); xs.push(.176, .179, .501, .504); xs.sort(function (a, b) { return a - b; });   // it steps back behind the dials
    function run(prof, mat, c, ao) { m.col(c, 1, mat); skin(m, prof.map(function (p) { return xs.map(function (x) { return [x, p[0], p[1] + bend(x) + (p[0] > .92 && p[1] < .70 && Math.abs(x - .34) < .1625 ? .060 : 0)]; }); }), true, function (a, b) { return [xs[b] * 2, a * .12]; }, ao); }
    run([[1.030, 1.02], [1.050, .93], [1.058, .84], [1.060, .75], [1.056, .69], [1.047, .652], [1.032, .632], [1.012, .626], [.996, .634]], 0, VINYL); m.col(CHROME, 1, 2); [-1, 1].forEach(function (s) { pipe(m, xs.filter(function (x) { return s < 0 ? x < .177 : x > .503; }).map(function (x) { return [x, .994, .632 + bend(x)]; }), .0048, 8, false); });
    run([[.990, .640], [.930, .647], [.865, .656], [.850, .652], [.836, .660]], 9, YELLOW); m.col(CHROME, .9, 2); pipe(m, xs.map(function (x) { return [x, .845, .650 + bend(x)]; }), .0036, 6, false); run([[.836, .662], [.820, .70], [.70, .84], [.38, .90], [.20, .88], [.17, .60], [.17, -.90]], 0, [.012, .011, .011]);   // down under the dash and back along the floor: a tall screen sees that far
    // A hood over the dials in front of the driver.
    var hood = function (z, w, h, y) { var o = []; for (var k = 0; k <= 22; k++) { var a = Math.PI * (1.06 - 1.12 * k / 22); o.push([.34 + Math.cos(a) * w, y + Math.sin(a) * h, z - Math.pow(Math.abs(Math.cos(a)), 3) * .012]); } return o; }; m.col(VINYL, 1.15, 0);
    skin(m, [hood(.84, .140, .072, .985), hood(.72, .158, .104, .985), hood(.600, .168, .116, .985), hood(.585, .167, .115, .985), hood(.580, .161, .110, .985), hood(.586, .157, .106, .985), hood(.66, .150, .098, .985)], true, null, function (a) { return a > 4 ? .45 : 1; });
    var plate = add([.34, .994, .626], TILT, -.004); m.col([.030, .028, .028], 1, 0); for (i = 0; i < 20; i++) { var p0 = Math.PI * (1.08 - 1.16 * i / 20), p1 = Math.PI * (1.08 - 1.16 * (i + 1) / 20), rimAt = function (a) { return add(add(plate, [1, 0, 0], Math.cos(a) * .155), UPD, -.010 + Math.sin(a) * .098); }; [add(plate, UPD, -.045), rimAt(p0), rimAt(p1), add(plate, UPD, -.045)].forEach(function (q) { M.put(m, q, TILT, [q[0] * 4, q[1] * 4], .8); }); }
    m.col(VINYL, 1.05, 0); box(m, [.34, .945, .640], .150, .030, .030, UPD, TILT);
    [['speed', 5], ['fuel', 6], ['temp', 7]].forEach(function (d) {
      var c = DIALS[d[0]], r = c[3]; m.col([1, 1, 1], 1, 5); disc(m, CELL[d[0]], c, r, [1, 0, 0], UPD); m.col(CHROME, 1, 2); pipe(m, ringAt(add(c, TILT, .003), r * 1.01, 0, TAU, 32, [1, 0, 0], UPD).slice(0, -1), r * .055, 8, true);
      m.col([1, .16, .05], 1, 3); m.ext(d[1] / 255, 1, 0, 0); var at = add(c, TILT, .004); [[-.030, -.20], [.030, -.20], [.012, .80], [-.012, .80]].forEach(function (q) { M.put(m, add(add(at, [1, 0, 0], q[0] * r), UPD, q[1] * r), TILT, [0, 0], 1); }); m.ext(0, 0, 0, 0); m.col([.02, .02, .02], 1, 11); pipe(m, [add(c, TILT, .002), add(c, TILT, .008)], r * .13, 12, false);
    });
    // The radio, in the middle, with a chrome frame and two knobs; the fare meter over it.
    var FACE = unit([0, .10, -.99]), FUP = unit([0, .99, .10]), slide = function (k) { m.ext(0, 0, k, 0); };
    // The meter and the driver's card stand elsewhere on an upright phone, where there is less room across: `only` 1 is wide screens, 2 upright ones.
    [[1, [.24, .20, -.95], [.080, 1.096, .745]], [2, [.12, .30, -.94], [.022, 1.036, .628]]].forEach(function (k) { var only = k[0] / 255, MF = unit(k[1]), MU = unit(add([0, 1, 0], MF, -MF[1])), MR = [-MF[2], 0, MF[0]], mc = k[2]; MR = unit(MR); m.ext(0, 0, 0, only); m.col([.018, .018, .02], 1, 0); box(m, mc, .088, .032, .026, MU, MF, MR); m.col(CHROME, .8, 2); box(m, add(mc, MU, -.036), .060, .005, .020, MU, MF, MR); m.col([1, 1, 1], 1, 4); print(m, CELL.meter, add(mc, MF, .0268), .0845, .0286, MR, MU); m.col([1, 1, 1], 1, 6); for (i = 0; i < 5; i++) { m.ext(11 / 255, i / 255, 0, only); print(m, CELL.digit, add(add(add(mc, MF, .0282), MR, -.060 + i * .0300), MU, .0080), .0128, .0150, MR, MU); } }); slide(1);
    m.col(CHROME, 1, 2); box(m, [-.02, .925, .640], .110, .027, .012, FUP, FACE); m.col([1, 1, 1], 1, 10); print(m, CELL.radio, [-.02, .925, .6265], .078, .0172, [1, 0, 0], FUP); [-1, 1].forEach(function (s) { m.col(IVORY, .9, 11); pipe(m, [[-.02 + s * .094, .925, .632], [-.02 + s * .094, .925, .610]], .0115, 14, false); ball(m, [-.02 + s * .094, .925, .610], .0113, 8, 1); });
    m.ext(0, 0, 0, 0); m.col([.05, .05, .055], 1, 0); box(m, [-.42, .925, .640], .170, .050, .004, FUP, FACE); m.col(CHROME, 1, 2); ball(m, [-.42, .957, .632], .010, 8);   // the glove box
    // The driver's card, standing on the dash.
    [[1, -.165, -.20], [2, -.034, -.12]].forEach(function (k) { var CU = unit([.10, .955, .28]), CR = unit([.955, 0, k[2]]), cc = [k[1], 1.113, .800]; m.ext(0, 0, 0, k[0] / 255); m.col([1, 1, 1], 1, 4); print(m, CELL.card, cc, .112, .0504, CR, CU); m.col([.30, .19, .08], 1, 0); box(m, add(cc, [k[2], .1, .97], .006), .117, .0554, .004, CU, unit([k[2], .28, -.94]), CR); }); m.ext(0, 0, 0, 0);
    // The windscreen's rubber, the wipers at rest and the sun strip.
    var edge = []; for (i = 0; i < 72; i++) { var a = i / 72 * TAU, u = Math.cos(a), v = Math.sin(a), k = Math.pow(Math.pow(Math.abs(u), 9) + Math.pow(Math.abs(v), 7), -1 / 8); edge.push(glass(Math.max(-1, Math.min(1, u * k)), .5 + .5 * Math.max(-1, Math.min(1, v * k)))); } m.col(RUBBER, 1, 0); pipe(m, edge, .0125, 8, true); m.col(CHROME, .8, 2); pipe(m, edge.map(function (p) { return [p[0] * 1.022, p[1] + (p[1] - 1.295) * .045, p[2] - .008]; }), .0042, 6, true);
    [[8, -.30], [9, .30]].forEach(function (w) { var p = PIVOT[w[0]], q = add(p, [-.46, .055, -.055], 1); m.col([.02, .02, .02], 1, 0); pipe(m, [add(p, [0, 0, .012], 1), add(mix3(p, q, .5), [0, .012, .016], 1), add(q, [0, .012, .014], 1)], .0032, 6, false, w[0]); pipe(m, [add(mix3(p, q, .22), [0, .002, .008], 1), add(mix3(p, q, 1.12), [0, .006, .008], 1)], .0040, 6, false, w[0]); });
  }
  function box(m, c, w, h, d, up, face, right) { // a small block that faces you: half sizes
    var r = right || unit(cross(up, face)); if (r[0] < 0) r = [-r[0], -r[1], -r[2]]; [[face, r, up, w, h, d], [r, face, up, d, h, w], [[-r[0], -r[1], -r[2]], face, up, d, h, w], [up, r, face, w, d, h], [[-up[0], -up[1], -up[2]], r, face, w, d, h]].forEach(function (f) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { M.put(m, add(add(add(c, f[0], f[5]), f[1], q[0] * f[3]), f[2], q[1] * f[4]), f[0], [q[0], q[1]], 1); }); });
  }

  /* ---------- pillars, roof, doors ---------- */
  function shell(m) {
    var n = 12, i, rows; [-1, 1].forEach(function (s) {
      function side(v) { return [s * mix(.750, .672, v), mix(1.02, 1.535, v), mix(.815, .425, v)]; } rows = [0, .12, .28, .5, .72, .88, 1].map(function (t) { var o = []; for (i = 0; i <= n; i++) { var v = -.06 + i / n * 1.12, p = mix3(glass(s, v), side(v), t), k = Math.pow(Math.sin(t * Math.PI), .6) * .026; p[0] -= s * k * .8; p[2] -= k * .6; o.push(p); } return o; }); m.col(YELLOW, .72, 9); skin(m, rows, s < 0, function (a, b) { return [a * .3, b * .1]; }, function (a) { return [.30, .62, .92, 1, .88, .55, .28][a]; });
      // The door: a painted sill, a dark panel, the window's frame and the little vent window in front.
      var sill = [[.752, 1.02], [.735, 1.030], [.712, 1.026], [.700, 1.005]]; m.col(YELLOW, .9, 9); skin(m, sill.map(function (p) { return [.84, .5, .2, -.1, -.45].map(function (z) { return [s * p[0], p[1], z]; }); }), s > 0); m.col([.075, .030, .024], 1, 0); skin(m, [[.700, 1.005], [.694, .86], [.700, .55]].map(function (p) { return [.84, .5, .2, -.1, -.45].map(function (z) { return [s * p[0], p[1], z]; }); }), s > 0); m.col(CHROME, .9, 2); pipe(m, [[s * .694, .93, .60], [s * .690, .93, -.40]], .0045, 6, false);
      var win = [[.752, 1.030, .805], [.672, 1.530, .430], [.660, 1.548, .30], [.660, 1.553, -.36], [.750, 1.030, -.40]].map(function (p) { return [s * p[0], p[1], p[2]]; }), pts = []; win.forEach(function (p, j) { var q = win[(j + 1) % 5]; for (var k = 0; k < 6; k++) pts.push(mix3(p, q, k / 6)); }); m.col(RUBBER, 1, 0); pipe(m, pts, .0105, 7, true); m.col(CHROME, .85, 2); pipe(m, [[s * .750, 1.030, .435], [s * .706, 1.30, .408], [s * .661, 1.545, .385]], .0068, 8, false);
      m.col(CHROME, .85, 2); pipe(m, [[s * .705, .93, .36], [s * .672, .932, .355], [s * .664, .895, .30]], .0060, 8, false); m.col([.02, .02, .02], 1, 11); ball(m, [s * .656, .892, .298], .013, 8);   // the winder
      // The mirror on the wing, outside.
      m.col(CHROME, 1, 2); pipe(m, [[s * .83, 1.03, .66], [s * .945, 1.10, .63]], .008, 8, false); (function () { for (var j = 0; j < 20; j++) { var a0 = j / 20 * TAU, a1 = (j + 1) / 20 * TAU, c = [s * .955, 1.135, .60], f = [-s * .42, .05, -.90], rr = unit(cross([0, 1, 0], f)), uu = cross(f, rr), e = function (a, k, z) { return add(add(add(c, rr, Math.cos(a) * .074 * k), uu, Math.sin(a) * .055 * k), f, z); }; m.col([.8, .85, .9], 1, 7); [[c, 0, 0], [e(a0, .9, 0), Math.cos(a0), Math.sin(a0)], [e(a1, .9, 0), Math.cos(a1), Math.sin(a1)], [c, 0, 0]].forEach(function (q) { M.put(m, q[0], f, [.5 + s * .30 - q[1] * .16 * (rr[0] < 0 ? 1 : -1), .52 + q[2] * .40], 1); }); m.col(CHROME, .8, 2); [e(a0, .9, 0), e(a1, .9, 0), e(a1, 1.02, .006), e(a0, 1.02, .006)].forEach(function (q) { M.put(m, q, f, [0, 0], 1); }); [e(a0, 1.02, .006), e(a1, 1.02, .006), e(a1, .8, -.04), e(a0, .8, -.04)].forEach(function (q) { M.put(m, q, unit(add(q, c, -1)), [0, 0], 1); }); } })();
    });
    // Roof lining: cream cloth, a seam over the glass, two sun boards folded away.
    var top = []; [[1.552, .468], [1.572, .432], [1.592, .36], [1.604, .22], [1.610, 0], [1.606, -.35], [1.58, -.80], [1.53, -1.12]].forEach(function (p) { var o = []; for (i = 0; i <= 14; i++) { var u = i / 7 - 1; o.push([u * mix(.635, .675, Math.min(1, (.47 - p[1]) * 3)), p[0] - Math.pow(Math.abs(u), 4) * .045, p[1] - .055 * u * u]); } top.push(o); }); m.col(CREAM, .62, 8); skin(m, top, false, function (a, b) { return [b * .4, a * .4]; }); m.col(VINYL, 1.4, 0); pipe(m, [-1, -.6, -.2, .2, .6, 1].map(function (u) { return [u * .632, 1.560 - Math.pow(Math.abs(u), 4) * .04, .452 - .055 * u * u]; }), .013, 8, false);
    [-1, 1].forEach(function (s) { m.col(CREAM, .42, 8); box(m, [s * .315, 1.566, .355], .195, .010, .052, unit([0, .93, .36]), unit([0, .36, -.93])); m.col(CHROME, .8, 2); pipe(m, [[s * .11, 1.578, .405], [s * .52, 1.572, .400]], .0045, 6, false); });
  }

  /* ---------- small things that make it somebody's taxi ---------- */
  function trinkets(m) {
    // The mirror and what hangs from it: marigolds, and a paper kite on a string.
    var F = unit([.34, -.06, -.94]), U = unit([.02, .998, -.06]), Rr = unit(cross(U, F)); if (Rr[0] < 0) Rr = [-Rr[0], -Rr[1], -Rr[2]]; U = unit(cross(F, Rr)); if (U[1] < 0) U = [-U[0], -U[1], -U[2]]; var c = [.085, 1.496, .430], o = [], i, a, k; m.ext(0, 0, 1, 0); m.col(CHROME, .9, 2); pipe(m, [[.085, 1.585, .455], [.085, 1.535, .448], add(c, F, -.018)], .0065, 8, false); m.ext(0, 0, 1, 0);
    var rim = function (g, z) { var q = []; for (var j = 0; j < 40; j++) { var t = j / 40 * TAU, x = Math.cos(t), y = Math.sin(t), kk = Math.pow(Math.pow(Math.abs(x), 5) + Math.pow(Math.abs(y), 3.2), -1 / 4.4); q.push(add(add(add(c, Rr, x * kk * (.094 + g)), U, y * kk * (.0285 + g)), F, z)); } return q; }, r0 = rim(0, 0), r1 = rim(.0045, -.002), r2 = rim(.0005, -.024);
    for (i = 0; i < 40; i++) { a = (i + 1) % 40; m.ext(0, 0, 1, 0); m.col([1, 1, 1], 1, 7); [c, r0[i], r0[a], c].forEach(function (p) { var d = add(p, c, -1); M.put(m, p, F, [.5 + (d[0] * Rr[0] + d[1] * Rr[1] + d[2] * Rr[2]) / .196, .5 + (d[0] * U[0] + d[1] * U[1] + d[2] * U[2]) / .0625], 1); }); m.col(CHROME, .8, 2); [r0[i], r0[a], r1[a], r1[i]].forEach(function (p) { M.put(m, p, unit(add(F, add(p, c, -1), 4)), [0, 0], 1); }); m.col([.03, .03, .034], 1, 0); [r1[i], r1[a], r2[a], r2[i]].forEach(function (p) { M.put(m, p, unit(add(p, c, -1)), [0, 0], 1); }); }
    for (i = 0; i < 29; i++) { a = (i / 28 - .5) * Math.PI; k = Math.pow(Math.abs(Math.cos(a)), .62); k = [HOOK[0] + Math.sign(a) * Math.pow(Math.abs(Math.sin(a)), .80) * .1135, HOOK[1] + .012 - k * .104, HOOK[2] - .018 + k * .008]; m.ext(4 / 255, .25 + .55 * Math.cos(a), 1, 0); m.col(i % 3 === 1 ? [1, .62, .03] : [1, .30, .010], 1, 13); ball(m, k, .0100 + .001 * (i % 2), 7, .84); }   // a garland round the mirror, as round a picture on a wall
    [[1, 0, .135, 1], [2, -.121, .070, .72]].forEach(function (v) { var z = v[3], from = add(HOOK, [v[1], 0, 0], 1); ONLY = v[0] / 255; m.col([.8, .8, .75], 1, 0); pipe(m, [from, add(from, [0, -v[2], .012], 1)], .0009, 4, false, 4); m.ext(4 / 255, 1, 1, ONLY); var kc = add(from, [0, -v[2] - .045 * z, .012], 1), q = [[0, .045], [.037, .006], [0, -.043], [-.037, .006]].map(function (e) { return add(kc, [e[0] * z, e[1] * z, 0], 1); }), mid = add(kc, [0, .006 * z, 0], 1); [[0, [.86, .03, .05]], [1, [.95, .60, .02]], [2, [.86, .03, .05]], [3, [.95, .60, .02]]].forEach(function (e) { m.col(e[1], 1, 13); [mid, q[e[0]], q[(e[0] + 1) % 4], mid].forEach(function (p) { M.put(m, p, [0, 0, -1], [p[0] * 6, p[1] * 6], 1); }); }); m.col([.86, .03, .05], 1, 8); for (i = 0; i < 5; i++) pipe(m, [add(kc, [0, -.043 * z, 0], 1), add(kc, [(i - 2) * .0052 * z, -.086 * z, (i % 2) * .004], 1)], .0011 * z, 4, false, 4); }); ONLY = 0; m.ext(0, 0, 0, 0);
    // A clay horse from Bankura on the dash. Its head nods.
    var H = [-.345, 1.058, .775]; function horse(x, y, z) { var d = limb(x, y, z, [0, .038, -.020], [0, .040, .022], .0125, .0130); [[-.007, -.019], [.007, -.019], [-.007, .021], [.007, .021]].forEach(function (l) { d = melt(d, limb(x, y, z, [l[0], .034, l[1]], [l[0] * 1.1, 0, l[1] * 1.05], .0056, .0050), .006); }); return melt(d, limb(x, y, z, [0, .043, .022], [0, .066, .030], .0100, .0090), .010); }
    function head(x, y, z) { var d = limb(x, y, z, [0, .056, .028], [0, .098, .037], .0088, .0074); d = melt(d, limb(x, y, z, [0, .102, .036], [0, .092, .062], .0080, .0046), .006); return Math.min(d, limb(x, y, z, [-.004, .106, .034], [-.0072, .130, .030], .0034, .0012), limb(x, y, z, [.004, .106, .034], [.0072, .130, .030], .0034, .0012)); }
    [[horse, [-.02, -.007, -.04], [.02, .082, .05], 0], [head, [-.018, .044, .012], [.018, .134, .072], 10]].forEach(function (h) { var cl = S.clay(h[0], h[1], h[2], .0042); cl.q.forEach(function (f) { f.forEach(function (i) { var p = cl.p[i], band = Math.abs(p[1] - .062) < .004 || Math.abs(p[1] - .084) < .003 || Math.abs(p[2]) < .004 && p[1] > .03 && p[1] < .056; m.ext(h[3] / 255, 1, 0, 0); m.col(band ? [.75, .55, .30] : [.46, .13, .045], 1, 0); M.put(m, [H[0] + p[0] * Math.cos(.5) + p[2] * Math.sin(.5), H[1] + .007 + p[1], H[2] - p[0] * Math.sin(.5) * -1 - p[2] * Math.cos(.5)], [cl.n[i][0] * Math.cos(.5) + cl.n[i][2] * Math.sin(.5), cl.n[i][1], cl.n[i][0] * Math.sin(.5) - cl.n[i][2] * Math.cos(.5)], [0, 0], cl.a[i]); }); }); }); m.ext(0, 0, 0, 0);
  }

  // The windscreen itself, drawn after the street: dust, rain and what the wipers leave.
  function pane() { var m = M.mesh(), rows = []; for (var i = 0; i <= 8; i++) { var o = []; for (var j = 0; j <= 14; j++) o.push(glass(j / 7 - 1, i / 8)); rows.push(o); } m.col([1, 1, 1], 1, 12); skin(m, rows, true, function (a, b) { return [b / 7 - 1, a / 8]; }); return m; }
  // What the mirror shows of the car itself: the back window, the pillars, the back of the seat.
  function back() {
    var m = M.mesh(), i, hole = [], out = []; for (i = 0; i <= 40; i++) { var a = i / 40 * TAU, u = Math.cos(a), v = Math.sin(a), k = Math.pow(Math.pow(Math.abs(u), 5) + Math.pow(Math.abs(v), 4), -1 / 4.6), p = [u * k * (.52 - .05 * v * k), 1.295 + v * k * .160, -1.34 + v * k * .20 + .10 * u * u]; hole.push(p); out.push([Math.max(-.80, Math.min(.80, u * k * 1.0)), 1.295 + v * k * .52, p[2] + .05]); } m.col(CREAM, .40, 8); skin(m, [hole, out], false); m.col(RUBBER, 1, 0); pipe(m, hole.slice(0, -1), .016, 8, true);
    m.col([.10, .022, .018], 1, 0); box(m, [0, .82, -1.08], .66, .27, .07, [0, 1, 0], [0, 0, 1], [1, 0, 0]); m.col([.05, .045, .04], 1, 0); m.box(-.62, .62, 1.10, 1.125, -1.52, -1.10); [-1, 1].forEach(function (s) { m.col(YELLOW, .5, 9); pipe(m, [[s * .74, 1.0, -.36], [s * .665, 1.56, -.36]], .045, 8, false); pipe(m, [[s * .73, 1.0, -1.02], [s * .64, 1.52, -.98]], .050, 8, false); m.box(Math.min(s * .70, s * .80), Math.max(s * .70, s * .80), .5, 1.03, -1.3, .7); }); return m;
  }

  function make() { var m = M.mesh(); shell(m); dash(m); wheel(m); trinkets(m); arms(m); return m; }
  function cut(m) { return { buf: m.buf.slice(0, m.n * S.STRIDE), n: m.n }; }
  root.Cab = { build: function () { return { cab: cut(make()), pane: cut(pane()), back: cut(back()) }; }, PIVOT: PIVOT, AXIS: A, DIAL: TILT, HUB: HUB, CELL: CELL, glass: glass };
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Cab;
