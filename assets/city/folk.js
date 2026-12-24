/* The people of the city. Bodies and clothes are skins pulled over hoops; heads,
   hair and hands are modelled in clay. What is drawn on them (eyes, hairlines,
   buttons, checks, folds, saree borders) is worked out per pixel in look.js, so it
   stays sharp however close you stand. No page and no WebGL needed. */
(function (root) {
  'use strict';
  var S = root.Shapes || (typeof require !== 'undefined' ? require('./shapes.js') : null), cross = S.cross, unit = S.unit, melt = S.melt, limb = S.limb, egg = S.egg, W1 = [1, 1, 1], TAU = 6.28319, RED = [.50, .012, .025], WOOL = [.74, .72, .68];
  // What a surface is. The colours come with each person: shirt, legs, skin and a second cloth.
  var OWN = 0, SHIRT = 1, LEG = 2, SKIN = 3, SECOND = 4, HIS = 5, HERS = 6, HAIR = 7, SAREE = 8, KURTA = 9, SLEEVE = 10, SHAWL = 11, BLOUSE = 12, SHORT = 13, FULL = 14, THREE = 15, SCREEN = 16;   // 13 to 15: sleeves of a blouse, a kurta and a girl's kurti
  function mix(a, b, t) { return a + (b - a) * t; } function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; } function ease(t) { t = cl(t); return t * t * (3 - 2 * t); }

  /* ---------- skins ----------
     A hoop is [x, y, z, half width, half depth, squareness, shade], and stands square to the line through the middles. */
  function more(H, k) {   // hoops between the given ones, on a curve through them
    var out = []; for (var i = 0; i + 1 < H.length; i++) { var a = H[Math.max(0, i - 1)], b = H[i], c = H[i + 1], d = H[Math.min(H.length - 1, i + 2)]; for (var j = 0; j < k; j++) { var t = j / k; out.push([0, 1, 2, 3, 4, 5, 6].map(function (q) { var e = q === 5 ? 2 : q === 6 ? 1 : 0, A = a[q] || e, B = b[q] || e, C = c[q] || e, D = d[q] || e, v = .5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t), lo = Math.min(B, C), hi = Math.max(B, C), s = (hi - lo) * .15; return Math.max(lo - s, Math.min(hi + s, v)); })); } } out.push(H[H.length - 1]); return out;
  }
  function pull(m, H, n, o) {
    o = o || {}; var N = H.length, P = [], u = o.side || [1, 0, 0], i, j;
    for (j = 0; j < N; j++) {
      var h = H[j], a = H[Math.max(0, j - 1)], b = H[Math.min(N - 1, j + 1)], t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2], e = 2 / (h[5] || 2), r = []; u = unit([u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d]); var w = cross(t, u);
      for (i = 0; i < n; i++) { var q = i / n * TAU, c = Math.cos(q), s = Math.sin(q), x = Math.sign(c) * Math.pow(Math.abs(c), e) * h[3], y = Math.sign(s) * Math.pow(Math.abs(s), e) * h[4]; r.push([h[0] + u[0] * x + w[0] * y, h[1] + u[1] * x + w[1] * y, h[2] + u[2] * x + w[2] * y]); } P.push(r);
    }
    var G = P.map(function (r, j) {
      var up = P[Math.min(N - 1, j + 1)], dn = P[Math.max(0, j - 1)], h = H[j], k = H[j === 0 ? 1 : j === N - 1 ? N - 2 : j], end = [(h[0] - k[0]) * 9, (h[1] - k[1]) * 9, (h[2] - k[2]) * 9];
      return r.map(function (p, i) { var a = r[(i + 1) % n], b = r[(i + n - 1) % n], c = up[i], d = dn[i], v = cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - d[0], c[1] - d[1], c[2] - d[2]]), l = Math.hypot(v[0], v[1], v[2]), o = [p[0] - h[0] + end[0], p[1] - h[1] + end[1], p[2] - h[2] + end[2]]; if (l < 1e-9) return unit(o); return v[0] * o[0] + v[1] * o[1] + v[2] * o[2] < 0 ? [-v[0] / l, -v[1] / l, -v[2] / l] : [v[0] / l, v[1] / l, v[2] / l]; });
    });
    for (j = 0; j + 1 < N; j++) for (i = 0; i < n; i++) [[j, i], [j, i + 1], [j + 1, i + 1], [j + 1, i]].forEach(function (k) { var p = P[k[0]][k[1] % n], g = G[k[0]][k[1] % n], t = o.uv ? o.uv(p) : [0, 1]; m.v(p[0], p[1], p[2], g[0], g[1], g[2], t[0], t[1], H[k[0]][6] || 1); });
  }
  // Cloth laid over somebody: f(across -1 to 1, along 0 to 1) gives the spot, and how far it is from the edge and from the end.
  function drape(m, f, nu, nv) {
    var P = [], i, j; for (j = 0; j <= nv; j++) { P.push([]); for (i = 0; i <= nu; i++) P[j].push(f(i / nu * 2 - 1, j / nv)); }
    function face(j, i) { var a = P[j][Math.min(nu, i + 1)].p, b = P[j][Math.max(0, i - 1)].p, c = P[Math.min(nv, j + 1)][i].p, d = P[Math.max(0, j - 1)][i].p, v = unit(cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - d[0], c[1] - d[1], c[2] - d[2]])), p = P[j][i].p; return v[0] * p[0] + v[1] * .06 + v[2] * p[2] < 0 ? [-v[0], -v[1], -v[2]] : v; }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) [[j, i], [j, i + 1], [j + 1, i + 1], [j + 1, i]].forEach(function (k) { var c = P[k[0]][k[1]], g = face(k[0], k[1]); m.v(c.p[0], c.p[1], c.p[2], g[0], g[1], g[2], c.u, c.v, 1); });
  }
  function lump(m, f, lo, hi, step) { var c = S.clay(f, lo, hi, step); c.q.forEach(function (q) { q.forEach(function (i) { var p = c.p[i], n = c.n[i]; m.v(p[0], p[1], p[2], n[0], n[1], n[2], 0, 1, c.a[i]); }); }); }

  /* ---------- heads and hands ---------- */
  function skull(her) {
    return function (x, y, z) {
      var X = Math.abs(x), k = her ? .94 : 1, d = melt(egg(x, y, z, [0, 1.648, -.014], [.0765, .090, .097]), egg(x, y, z, [0, 1.585, .018], [.0600 * k, .082, .068]), .05);
      d = melt(d, limb(X, y, z, [.030 * k, 1.523, .032], [.054 * k, 1.566, -.006], .016, .018), .03); d = melt(d, egg(x, y, z, [0, 1.517, .054], [.022 * k, .017, .019]), .03);   // jaw, chin
      d = melt(d, limb(X, y, z, [.012, 1.6425, .0815], [.045, 1.6405, .0640], .0085, .008), .022); d = -melt(-d, egg(X, y, z, [.0325, 1.6215, .1010], [.020, .0115, .0170]), .014); d = melt(d, egg(X, y, z, [.0315, 1.6205, .0735], [.0135, .0118, .0125]), .006);   // brow, socket, eye
      d = melt(d, limb(x, y, z, [0, 1.628, .0835], [0, 1.588, .0990], .0068, .0112 * k), .013); d = melt(d, egg(X, y, z, [.0105, 1.584, .0905], [.0078, .0076, .0100]), .009);   // nose
      d = melt(d, limb(X, y, z, [0, 1.5535, .0868], [.017, 1.5510, .0795], .0068, .0040), .010); d = melt(d, limb(X, y, z, [0, 1.5445, .0862], [.014, 1.5470, .0800], .0074, .0045), .009);   // lips
      d = melt(d, egg(X, y, z, [.0785, 1.606, -.012], [.0085, .030, .019]), .010); d = melt(d, limb(x, y, z, [0, 1.400, -.022], [0, 1.545, -.012], her ? .044 : .053, her ? .042 : .049), .035);   // ears, neck
      if (her) return melt(d, egg(x, y, z, [0, 1.6655, -.0215], [.0820, .0890, .1000]), .010);   // hair drawn back from a parting
      d = melt(d, egg(x, y, z, [0, 1.6690, -.0205], [.0840, .0890, .1020]), .010); return melt(d, egg(x, y, z, [.016, 1.7360, .0260], [.050, .021, .050]), .020);   // hair cut short, brushed to one side
    };
  }
  function bun(x, y, z) { return egg(x, y, z, [0, 1.612, -.137], [.045, .043, .035]); }
  function tress(x, y, z) { var X = Math.abs(x); return melt(melt(egg(x, y, z, [0, 1.600, -.062], [.080, .105, .066]), egg(x, y, z, [0, 1.420, -.108], [.082, .165, .034]), .06), limb(X, y, z, [.079, 1.610, .012], [.092, 1.420, .052], .016, .009), .03); }
  function palm(s) {
    return function (x, y, z) { x *= s; var d = egg(x, y, z, [.2375, .842, .0535], [.0135, .044, .0340]), i; d = melt(d, limb(x, y, z, [.2365, .890, .0420], [.2370, .860, .0490], .0210, .0190), .02); for (i = 0; i < 4; i++) { var a = .0800 - i * .0165, l = [.047, .054, .050, .038][i]; d = melt(d, limb(x, y, z, [.2380, .812, a], [.2310, .812 - l * .55, a + .004], .0082, .0078), .006); d = melt(d, limb(x, y, z, [.2310, .812 - l * .55, a + .004], [.2220, .812 - l, a + .003], .0078, .0066), .004); } return melt(d, limb(x, y, z, [.2300, .858, .0800], [.2170, .812, .0930], .0100, .0078), .010); };
  }

  /* ---------- measurements ---------- */
  var HIM = [[0, .772, .004, .155, .102, 2.2, .45], [0, .780, .004, .178, .122, 2.3, .8], [0, .870, .003, .170, .118, 2.4], [0, .970, 0, .158, .110, 2.4], [0, 1.070, -.002, .155, .108, 2.4], [0, 1.170, .003, .164, .115, 2.5], [0, 1.270, .006, .177, .121, 2.6], [0, 1.345, 0, .183, .110, 2.6], [0, 1.392, -.008, .163, .092, 2.4], [0, 1.425, -.012, .112, .074, 2.2], [0, 1.450, -.012, .069, .063, 2], [0, 1.464, -.012, .054, .055, 2, .7]];
  var HER = [[0, .930, 0, .150, .112, 2.1], [0, 1.000, 0, .132, .100, 2.2], [0, 1.070, -.002, .124, .095, 2.2], [0, 1.140, .002, .130, .102, 2.2], [0, 1.210, .010, .141, .121, 2.3], [0, 1.270, .010, .147, .123, 2.3], [0, 1.330, 0, .150, .102, 2.4], [0, 1.378, -.008, .136, .083, 2.3], [0, 1.412, -.012, .094, .068, 2.1], [0, 1.440, -.012, .056, .055, 2], [0, 1.455, -.012, .047, .049, 2, .7]];
  var ARM = [[.108, 1.384, -.008, .030, .032], [.142, 1.374, -.008, .045, .045], [.172, 1.348, -.009, .052, .052], [.191, 1.298, -.012, .051, .054], [.207, 1.220, -.018, .047, .051], [.221, 1.115, -.022, .041, .044], [.229, 1.020, .004, .040, .042], [.234, .930, .030, .033, .035], [.236, .882, .044, .029, .031], [.2365, .874, .046, .021, .024, 2, .55]];
  var HAND = [[.2365, .900, .040, .023, .018], [.2380, .850, .052, .036, .015], [.2385, .815, .060, .038, .015], [.2350, .782, .067, .030, .013], [.2300, .756, .070, .010, .006]];
  var THIGH = [[.070, .930, -.004, .078, .088], [.080, .860, -.002, .086, .096], [.084, .750, 0, .080, .090], [.086, .620, .002, .069, .078], [.087, .520, .004, .061, .068], [.087, .460, .006, .057, .063], [.087, .425, .006, .036, .040, 2, .8]];
  var SHIN = [[.087, .500, .004, .038, .042, 2, .8], [.087, .465, .005, .057, .063], [.087, .360, 0, .054, .062], [.087, .240, -.004, .050, .058], [.087, .120, -.006, .051, .061], [.087, .072, -.006, .054, .067], [.087, .066, -.006, .038, .048, 2, .45]];
  var SHOE = [[.087, .045, -.080, .016, .026, 2.4], [.087, .050, -.062, .032, .046, 2.6], [.087, .050, -.020, .036, .048, 2.6], [.087, .046, .030, .038, .044, 2.6], [.088, .037, .085, .044, .035, 2.8], [.089, .030, .135, .042, .028, 2.8], [.089, .025, .170, .030, .022, 2.4], [.089, .023, .186, .010, .011, 2]];
  var SKIRT = [[0, 1.052, 0, .1335, .1040], [0, 1.045, 0, .1400, .1090], [0, .960, 0, .150, .1160], [0, .870, 0, .166, .130], [0, .740, .002, .176, .142], [0, .550, .006, .178, .152], [0, .350, .010, .184, .166], [0, .160, .014, .196, .186], [0, .055, .016, .205, .201], [0, .047, .016, .185, .180, 2, .4]];
  var TUNIC = [[0, 1.020, 0, .157, .111, 2.3], [0, .900, .002, .169, .121, 2.3], [0, .760, .004, .181, .143, 2.2], [0, .620, .006, .191, .163, 2.1], [0, .505, .008, .198, .177, 2.1], [0, .498, .008, .180, .160, 2.1, .4]];
  var KURTI = [[0, 1.020, 0, .131, .101, 2.2], [0, .920, 0, .154, .118, 2.2], [0, .800, .002, .172, .142, 2.1], [0, .680, .004, .184, .160, 2.1], [0, .600, .005, .191, .170, 2.1], [0, .593, .005, .172, .152, 2.1, .4]];
  var WRAP = [[0, 1.463, -.012, .064, .062, 2, .7], [0, 1.455, -.012, .080, .076], [0, 1.428, -.010, .136, .100], [0, 1.388, -.008, .207, .124], [0, 1.300, -.004, .247, .144], [0, 1.150, .002, .268, .161], [0, .980, .006, .280, .173], [0, .845, .008, .285, .181], [0, .838, .008, .262, .160, 2, .4]];
  function side(H, s, k, dx) { return H.map(function (h) { var a = h.slice(); a[0] = (h[0] + (dx || 0)) * s; a[3] *= k; a[4] *= k; return a; }); }
  function girth(H, y) { for (var i = 1; i < H.length - 1 && H[i][1] < y; i++); var a = H[i - 1], b = H[i], t = cl((y - a[1]) / (b[1] - a[1])); return [mix(a[3], b[3], t), mix(a[4], b[4], t), mix(a[2], b[2], t)]; }
  var ROUND = SKIRT.slice(1, 9).reverse().filter(function (h) { return h[1] < .95; }).concat(HER.slice(1));
  // The loose end of a saree: from the right hip across to the left shoulder, over it and down the back.
  function pallu(u, v) {
    var k, x, y, z, hw, px, py, g, e, end; if (v < .42) { k = v / .42; x = mix(.110, -.100, k); y = mix(1.010, 1.394, Math.pow(k, .92)); hw = mix(.150, .058, Math.pow(k, .8)); px = .843; py = .537; end = 1.6 - k * .5; }
    else if (v < .56) { k = (v - .42) / .14; x = mix(-.100, -.106, k); y = 1.394 + Math.sin(k * 3.1416) * .036; hw = .058; px = mix(.843, 1, k); py = mix(.537, -.30, k); end = 1.1 - k * .2; } else { k = (v - .56) / .44; x = mix(-.106, -.040, ease(k)); y = mix(1.394, .56, k); hw = mix(.058, .155, Math.pow(k, .75)); px = 1; py = -.30 * (1 - k); end = (1 - k) * .90; }
    x += px * hw * u; y += py * hw * u; g = girth(ROUND, y); e = Math.max(-.995, Math.min(.995, x / (g[0] + .012)));
    if (v < .42) { x = e * (g[0] + .012); z = g[2] + (g[1] + .013) * Math.sqrt(1 - e * e); } else { var f = g[2] + (g[1] + .013) * Math.sqrt(1 - e * e), b = -.012 - (Math.max(g[1], .098) + .014 + (v > .56 ? .030 * k : 0)) * Math.sqrt(Math.max(.2, 1 - x * x * 14)); z = v < .56 ? mix(f, b, ease(k)) : b; }
    return { p: [x, y, z], u: (1 - Math.abs(u)) * hw, v: end };
  }

  /* ---------- somebody ----------
     lod 2: close enough to look in the eye; 1: across the street; 0: down the road. */
  function few(H, k) { if (k >= H.length) return H; var out = []; for (var i = 0; i < k; i++) out.push(H[Math.round(i / (k - 1) * (H.length - 1))]); return out; }
  function maker(lod) {
    var m = new S.Mesh(4096); m.tx = 1; m.tz = 0; m.nx = 0; m.nz = 1;
    return { m: m, n: [6, 10, 16][lod], thin: [4, 6, 10][lod], step: [.058, .033, .0132][lod], part: function (q, y, z) { m.ext((q + .2) / 255, (y || 0) / 2, (z || 0) / 2, 0); }, mat: function (q, c) { m.col(c || W1, 1, q); },
      trunk: function (H) { return lod === 2 ? more(H, 2) : lod ? H : few(H, 6); }, rod: function (H, a, b) { return few(H, [b, a, 99][lod]); } };
  }
  function person(kind, lod, brolly) {
    var K = maker(lod), m = K.m, part = K.part, mat = K.mat, trunk = K.trunk, rod = K.rod, n = K.n, thin = K.thin, step = K.step, her = kind === 'sari' || kind === 'miss', sari = kind === 'sari', long = kind === 'kurta' || kind === 'miss', k = her ? .84 : 1, dx = her ? -.030 : 0, cuff = sari ? SHORT : kind === 'miss' ? THREE : long ? FULL : SLEEVE;
    part(0); mat(her ? HERS : HIS); lump(m, skull(her), [-.105, 1.425, -.150], [.105, 1.790, .130], step); if (sari) { mat(HAIR); lump(m, bun, [-.055, 1.555, -.185], [.055, 1.670, -.085], step * [.8, 1, 1.2][lod]); } if (kind === 'miss') { mat(HAIR); lump(m, tress, [-.115, 1.240, -.155], [.115, 1.715, .080], step * 1.5); }
    // The body, and what hangs from it.
    mat(sari ? BLOUSE : long ? KURTA : SHIRT); pull(m, trunk(her ? HER : kind === 'kurta' ? HIM.slice(3) : HIM), n);
    if (sari) { part(7, .42); mat(SAREE); pull(m, trunk(SKIRT), n + 2, { uv: function (p) { return [p[1] - .05, 1.8]; } }); part(0); drape(m, pallu, [2, 2, 6][lod], [7, 12, 28][lod]); }
    else if (long) { part(7, .30); mat(KURTA); pull(m, her ? KURTI : TUNIC, n + 2); part(0); }
    if (kind === 'miss') { mat(SECOND); pull(m, rod([[-.082, .930, .118, .040, .008, 3], [-.086, 1.080, .124, .042, .012], [-.090, 1.250, .140, .040, .016], [-.092, 1.375, .078, .034, .020], [-.066, 1.432, -.030, .026, .024], [0, 1.448, -.076, .026, .024], [.066, 1.432, -.030, .026, .024], [.092, 1.375, .078, .034, .020], [.088, 1.250, .140, .040, .016], [.080, 1.060, .122, .044, .012], [.076, .840, .140, .042, .008, 3]], 11, 7), lod ? 6 : 4); }
    if (lod && !her && !long) { mat(SHIRT); [-1, 1].forEach(function (s) { m.quad([s * .003, 1.462, .052], [s * .054, 1.483, .022], [s * .072, 1.446, .046], [s * .026, 1.424, .082], [s * .3, .4, .86]); }); pull(m, [[0, 1.446, -.013, .069, .066], [0, 1.480, -.016, .059, .058], [0, 1.481, -.016, .0565, .0555, 2, .5]], n); } else if (kind === 'kurta' && lod) { mat(KURTA); pull(m, [[0, 1.446, -.013, .068, .065], [0, 1.487, -.015, .058, .057], [0, 1.488, -.0155, .0560, .0550, 2, .5]], n); }
    // Legs, each in two pieces that bend at the knee.
    [-1, 1].forEach(function (s, i) {
      if (!sari) { mat(LEG); part(1 + i, .86, 0); pull(m, rod(side(THIGH, s, k), 4, 3), thin); part(5 + i); pull(m, rod(side(SHIN, s, her ? .74 : 1), 5, 3), thin); } else part(5 + i);
      if (sari || kind === 'porter') { mat(SKIN); pull(m, rod(side(SHOE, s, .86), 5, 3), thin); if (sari && lod) pull(m, side([[.087, .070, -.030, .026, .032], [.087, .200, -.030, .030, .036]], s, 1), thin); } else { mat(OWN, her ? [.16, .05, .03] : [.028, .020, .017]); pull(m, rod(side(SHOE, s, her ? .88 : 1), 5, 3), thin); }
    });
    if (brolly) {   // held in the left hand, a little forward, the way you walk into rain
      part(0); var grip = [-.150, 1.225, .205], top = [-.095, 2.075, .110], N = [6, 8, 8][lod], at = function (a, r, y) { return [top[0] + Math.cos(a) * r, y, top[2] + Math.sin(a) * r]; };
      if (lod) { mat(cuff); pull(m, rod([[-.120, 1.408, -.008, .030, .034], [-.150, 1.402, -.008, .050, .052], [-.178, 1.372, -.008, .056, .058], [-.205, 1.290, .008, .052, .054], [-.240, 1.190, .040, .046, .048], [-.248, 1.150, .070, .044, .046], [-.222, 1.170, .125, .039, .041], [-.180, 1.205, .180, .032, .034], [-.176, 1.208, .185, .022, .024, 2, .6]], 9, 5), thin, { side: [0, 0, 1] }); mat(SKIN); lump(m, function (x, y, z) { return melt(egg(x, y, z, [grip[0] - .010, grip[1], grip[2] - .004], [.030, .042, .034]), limb(x, y, z, [-.182, 1.200, .178], [-.160, 1.215, .196], .022, .022), .02); }, [-.215, 1.165, .145], [-.105, 1.280, .255], lod === 2 ? .014 : .034); }
      mat(OWN, [.10, .10, .11]); m.rod(grip, [top[0], top[1] + .07, top[2]], lod ? .010 : .014);
      for (var q = 0; q < N; q++) { var a0 = q / N * TAU, a1 = (q + 1) / N * TAU, am = (a0 + a1) / 2, up = [Math.cos(am) * .42, .9, Math.sin(am) * .42]; mat(SECOND, q % 2 ? W1 : [.93, .93, .93]); m.quad(at(a0, .001, top[1]), at(a1, .001, top[1]), at(a1, .33, top[1] - .062), at(a0, .33, top[1] - .062), up); m.quad(at(a0, .33, top[1] - .062), at(a1, .33, top[1] - .062), at(a1, .57, top[1] - .205), at(a0, .57, top[1] - .205), [Math.cos(am) * .75, .66, Math.sin(am) * .75]); }
    }
    (brolly && lod ? [1] : [-1, 1]).forEach(function (s) { part(s > 0 ? 4 : 3, 1.385, 0); mat(cuff); pull(m, rod(side(ARM, s, k, dx), 6, 4), thin, { side: [0, 0, 1] }); mat(SKIN); if (lod === 2) { var f = palm(s), lx = her ? -.030 * s : 0; lump(m, her ? function (x, y, z) { return f(x - lx, y, z); } : f, [(s > 0 ? .200 : -.262) + lx, .745, .010], [(s > 0 ? .262 : -.200) + lx, .915, .112], .0105); } else pull(m, lod ? side(few(HAND, 4), s, k, dx) : side([HAND[0], HAND[4]], s, k, dx), 4, { side: [0, 0, 1] }); });
    // The telephone some of them read while they stand about, in the right hand. Hidden the rest of the time.
    if (lod && !brolly && /man|kurta|miss/.test(kind)) { part(10, 1.385, 0); mat(SCREEN); var px = her ? .184 : .214; m.box(px, px + .010, .742, .872, .040, .106); }
    if (kind === 'bag') {
      part(0); mat(SECOND); pull(m, rod([[-.238, .500, .010, .040, .120, 3, .6], [-.238, .510, .010, .058, .150, 4], [-.234, .700, .010, .056, .152, 4], [-.216, .830, .010, .030, .140, 4], [-.214, .832, .010, .008, .110, 4, .5]], 5, 3), lod ? 12 : 8);
      if (lod) pull(m, rod([[-.200, .820, .110, .019, .005, 3], [-.150, .960, .114, .019, .005, 3], [-.040, 1.140, .124, .019, .005, 3], [.060, 1.320, .124, .019, .005, 3], [.096, 1.425, .030, .019, .005, 3], [.092, 1.415, -.060, .019, .005, 3], [.040, 1.290, -.122, .019, .005, 3], [-.080, 1.080, -.116, .019, .005, 3], [-.190, .830, -.090, .019, .005, 3]], 9, 9), 4, { side: [.85, -.52, 0] });
    }
    if (kind === 'porter') {   // a red cloth wound round the head, and somebody's whole holiday on top of it
      part(0); mat(OWN, [.46, .02, .03]); m.lathe(0, 0, [[.10, 1.70], [.125, 1.74], [.115, 1.79], [.001, 1.80]], n, undefined, 1.1); mat(SECOND); m.box(-.34, .34, 1.80, 2.02, -.23, .23); mat(OWN, [.16, .09, .05]); m.box(-.29, .27, 2.02, 2.20, -.20, .20); if (lod) { mat(OWN, [.55, .42, .16]); [-.18, .18].forEach(function (x) { m.box(x - .012, x + .012, 1.795, 2.205, -.236, .236); }); }
    } return m;
  }
  // Things some people wear or carry, put on over the same body: a red cap for December, a balloon on a string, a shawl.
  function extra(what, lod) {
    var K = maker(lod), m = K.m, n = K.n + 2; if (what === 'cap') { K.part(8); K.mat(OWN, RED); m.lathe(0, -.01, [[.104, 1.69], [.097, 1.76], [.074, 1.83], [.046, 1.88], [.001, 1.90]], n, undefined, 1.08); pull(m, [[.005, 1.865, -.020, .046, .046], [.050, 1.872, -.085, .034, .034], [.085, 1.845, -.135, .016, .016]], K.thin); K.mat(OWN, WOOL); m.lathe(0, -.012, [[.106, 1.655], [.122, 1.665], [.122, 1.715], [.102, 1.725]], n, undefined, 1.08); m.lathe(.09, -.145, [[.001, 1.80], [.036, 1.82], [.036, 1.855], [.001, 1.875]], 6); }
    if (what === 'balloon') { K.part(9); K.mat(OWN, [.40, .40, .40]); m.rod([.255, .90, .06], [.30, 2.02, -.02], .006); K.mat(SECOND); m.lathe(.30, -.02, [[.02, 2.0], [.17, 2.12], [.27, 2.27], [.29, 2.42], [.235, 2.57], [.12, 2.66], [.001, 2.69]], n); }
    if (what === 'shawl') { K.part(0); K.mat(SHAWL); pull(m, K.trunk(WRAP), n + 2, { uv: function (p) { return [p[1] - .84, 1.8]; } }); } return m;
  }
  root.Folk = { person: person, extra: extra, pull: pull, lump: lump, skull: skull, more: more, side: side };
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Folk;
