/* The rules of the city: how the taxi handles, what traffic, trams, people and
   dogs do, who wants a ride and which way is quickest. Nothing here draws or
   touches the page, so a test can drive the whole city in Node. */
(function (root) {
  'use strict';
  var Plan = root.Plan || (typeof require !== 'undefined' ? require('./plan.js') : null), TAU = Math.PI * 2;
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function turn(a) { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; }   // the short way round
  function mix(a, b, t) { return a + (b - a) * t; }

  // Length, width, usual speed, and how hard it is to shove (0 easy, 1 never).
  var KINDS = { amby: [4.3, 1.74, 8.4, .5], hatch: [3.7, 1.64, 9, .4], auto: [2.7, 1.3, 7, .25], bus: [8.8, 2.45, 7, .94], mini: [6.6, 2.2, 7.8, .88], tram: [11.6, 2.3, 6, 1] };
  var HULL = [1.32, 0, -1.32], WIDE = .84, BASE = 2.46;

  // Who is waiting, what they wear and what they say. to: a place, or one of SPOTS. The first five lead to the games and the studio.
  // say: more of it on the way, at a place [x, z, how near, what, what instead if the taxi does not pass there, 0 for nothing] or once so much of the ride is done [0 to 1, what].
  // a, b, c, d: shirt, legs, skin, second cloth. look: see dress() below.
  var FAIR = [.42, .235, .135], WHEAT = [.36, .19, .10], BROWN = [.27, .135, .068], DARK = [.19, .092, .046], CREAM = [.64, .60, .50], BLACK = [.022, .022, .028], GOLD = [.60, .42, .06];
  var RIDERS = [
    { who: 'Harun-da', kind: 'man', size: .99, a: [.60, .60, .57], b: [.09, .07, .05], c: BROWN, d: [.17, .02, .03], look: 4 + 128, to: 'last-fare', ask: 'My taxi died. Take me to the rank, I owe the city one more fare.', bye: 'Take mine out if you want. Mind the clutch.' },
    { who: 'Mishti', kind: 'miss', size: .88, a: [.60, .04, .17], b: BLACK, c: WHEAT, d: [.62, .42, .05], to: 'hue-drift', ask: 'The big wheel, please. Quick, before my mother calls.', say: [[8, -76, 16, 'There! I can see it turning from here!']], bye: 'Three rounds, then I am going home. Maybe four.' },
    { who: 'Captain Bose', kind: 'man', size: 1.02, a: CREAM, b: [.03, .04, .09], c: BROWN, d: [.02, .035, .11], look: 16 + 4 + 128, to: 'arrow-bay', ask: 'The pier. My barge is stuck behind eleven others.', say: [[26, -75, 9, 'My barge needs half a kilometre to stop. You are showing off.', 0], [-39, -36, 9, 'Across the Maidan? Good. I never trusted roads.', 'By road, then. I steer eleven barges and trust none of it.'], [-127, -43, 10, 'There she is, Howrah Bridge. Not one nut or bolt in her.']], bye: 'Come aboard if you like moving crates.' },
    { who: 'Tuku', kind: 'bag', size: .76, a: [.05, .22, .52], b: [.10, .08, .055], c: BROWN, d: [.60, .20, .02], to: 'kites', ask: 'College Street! The kite shop shuts at one.', say: [[.26, 'My record is nine kites in one evening.'], [.62, 'Ten, if the pigeon counts.']], bye: 'Cut any kite you see. That is the rule.' },
    { who: 'Mr Dutta', kind: 'kurta', size: .95, a: [.50, .44, .30], b: CREAM, c: WHEAT, d: [.24, .055, .04], look: 4 + 8 + 16 + 64 + 1024, to: 'studio', ask: 'My clock shop needs a website. Rohan builds them, end of Park Street.', say: [[.24, 'My nephew made the last one. It plays music and nobody can stop it.'], [.62, 'It still says Happy New Year 2019.']], bye: 'The house with the kite on the roof. Go in, he is always up.' }
  ];
  var MORE = [
    { who: 'Mrs Sen', kind: 'sari', size: .93, a: CREAM, c: FAIR, d: [.50, .02, .03], look: 16 + 8, ask: 'Careful, I am carrying sweets.', say: [[.36, 'Twelve rosogolla. I have counted them twice.']], bye: 'Not one broken. Keep the change.' }, { who: 'Bikram', kind: 'man', a: [.10, .20, .42], b: [.02, .02, .024], c: WHEAT, look: 8, ask: 'My train leaves in ten minutes.', say: [[.36, 'Nine minutes. I am perfectly calm.']], bye: 'You have saved my whole week.' },
    { who: 'Dr Chatterjee', kind: 'man', size: .97, a: CREAM, b: [.16, .15, .14], c: FAIR, d: [.15, .07, .04], look: 8 + 16 + 32 + 64, ask: 'No hurry. I only talk when it rains.', say: [[.36, 'Ah, rain. So. In 1974, on this very road…']], bye: 'Remind me to tell you the rest.' }, { who: 'Rukmini', kind: 'sari', size: .95, a: [.20, .03, .30], c: WHEAT, d: GOLD, ask: 'Take the long way if there are lights.', say: [[.36, 'See? The short way has no lights at all.']], bye: 'Worth every rupee.' },
    { who: 'Two students', kind: 'kurta', a: [.46, .10, .03], b: CREAM, c: BROWN, d: GOLD, look: 8, ask: 'We have forty rupees and an exam.', say: [[.36, 'Quick, what is the capital of Mongolia?']], bye: 'We will pass, thanks to you.' }, { who: 'The drummer', kind: 'bag', a: [.62, .56, .42], b: [.10, .08, .055], c: DARK, d: [.44, .10, .03], look: 4, ask: 'Mind the bumps, the drum is older than me.', say: [[.36, 'Hear that hum? That is the road, playing the drum.']], bye: 'Listen for me at midnight.' },
    { who: 'Aunt Leela', kind: 'sari', size: .92, a: [.03, .24, .17], c: WHEAT, d: [.56, .22, .03], look: 8 + 16 + 64, ask: 'You drive like my brother. That is not praise.', say: [[.36, 'He never looked left either.']], bye: 'Hm. Better than my brother.' }, { who: 'Night editor', kind: 'man', a: [.38, .42, .50], b: BLACK, c: WHEAT, d: [.12, .065, .04], look: 8 + 128, ask: 'The front page is not written yet. Go.', say: [[.36, 'Did anything happen tonight? Anything at all?']], bye: 'You are the headline now.' }
  ];
  // Only about while Park Street has its Christmas and New Year lights up.
  var FEAST = {
    christmas: [{ who: 'Father Christmas', kind: 'man', size: 1.03, a: [.50, .012, .025], b: [.50, .012, .025], c: WHEAT, d: CREAM, look: 16 + 4 + 256, kit: 1, ask: 'Eleven streets to go and the reindeer are stuck at Howrah.', say: [[.36, 'The beard is real. The belly is plum cake.']], bye: 'You are on the good list.' }, { who: 'Mrs D’Cruz', kind: 'sari', size: .94, a: [.05, .10, .34], c: FAIR, d: [.62, .60, .56], look: 16, ask: 'Twelve plum cakes on my lap, so no sudden brakes.', say: [[.36, 'Eleven. I had to be sure they were good.']], bye: 'Take a slice for the road.' }, { who: 'The tenor', kind: 'man', size: 1.04, a: BLACK, b: BLACK, c: BROWN, d: [.45, .02, .03], look: 8, ask: 'Midnight Mass, and I am the only tenor.', say: [[.36, 'Mind if I warm up? No? Then I shall hum.']], bye: 'If it sounds thin, blame the traffic.' }],
    newyear: [{ who: 'Mr Roy', kind: 'man', a: [.06, .10, .24], b: [.10, .08, .055], c: WHEAT, look: 4, kit: 1, ask: 'I am giving up taxis for the New Year. This is my last one.', say: [[.36, 'Last year I gave up sweets. I lasted till breakfast.']], bye: 'Same time tomorrow?' }, { who: 'Mrs D’Cruz', kind: 'sari', size: .94, a: [.05, .10, .34], c: FAIR, d: [.62, .60, .56], look: 16, ask: 'One plum cake left. Drive as if it were a baby.', say: [[.36, 'Nobody tell my sister there is one left.']], bye: 'Happy New Year. Have a slice.' }]
  };

  function create(P, opt) {
    opt = opt || {}; var rand = Plan.rng(opt.seed || 11), emit = opt.on || function () {}, calm = !!opt.calm, PLACES = Plan.PLACES;
    function r(a, b) { return a + (b - a) * rand(); } function pick(l) { return l[Math.floor(rand() * l.length)]; }
    var SPOTS = {}; PLACES.forEach(function (p) { SPOTS[p.key] = { key: p.key, name: p.spot, x: p.at[0], z: p.at[1], r: p.r, door: p.door }; });
    [['station', 'Howrah Station', -331, 60.4], ['memorial', 'the Victoria Memorial', -61, -160.6], ['market', 'New Market', 66, 8.2], ['coffee', 'the Coffee House', 112, 153.2], ['monument', 'the Monument', 4.6, 44], ['cinema', 'the cinema on Free School Street', 81.6, -118], ['books', 'the bookstalls', -14, 153.2], ['bridge', 'the bridge', -152, 71]].forEach(function (s) { SPOTS[s[0]] = { key: s[0], name: s[1], x: s[2], z: s[3], r: 10.5 }; });

    /* ---------- the hard edges of the city ---------- */
    var CELL = 10, grid = {}, none = [];
    P.solid.forEach(function (s) { var x0 = s.r ? s.x - s.r : s.x0, x1 = s.r ? s.x + s.r : s.x1, z0 = s.r ? s.z - s.r : s.z0, z1 = s.r ? s.z + s.r : s.z1; for (var i = Math.floor((x0 - 2) / CELL); i <= Math.floor((x1 + 2) / CELL); i++) for (var j = Math.floor((z0 - 2) / CELL); j <= Math.floor((z1 + 2) / CELL); j++) { var k = i * 4096 + j; (grid[k] || (grid[k] = [])).push(s); } });
    function solids(x, z) { return grid[Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)] || none; }
    // How far a circle is inside something: [push x, push z, depth, what], or null.
    function hit(s, x, z, rad) {
      if (s.r) { var a = x - s.x, b = z - s.z, d = Math.hypot(a, b) || .001, e = rad + s.r - d; return e > 0 ? [a / d, b / d, e, s.t] : null; }
      var cx = cl(x, s.x0, s.x1), cz = cl(z, s.z0, s.z1), u = x - cx, v = z - cz, q = Math.hypot(u, v); if (q > rad) return null; if (q > 1e-4) return [u / q, v / q, rad - q, s.t];
      var l = x - s.x0, w = s.x1 - x, m = z - s.z0, n = s.z1 - z, k = Math.min(l, w, m, n); return k === l ? [-1, 0, l + rad, s.t] : k === w ? [1, 0, w + rad, s.t] : k === m ? [0, -1, m + rad, s.t] : [0, 1, n + rad, s.t];
    }
    function free(x, z, rad) { return !solids(x, z).some(function (s) { return hit(s, x, z, rad); }); }
    var RAISED = P.blocks.map(function (b) { return [b.x0, b.x1, b.z0, b.z1, b.kind === 'city' ? 3.4 : b.kind === 'maidan' ? 4 : 0]; }).concat([[-300, -137, 64.4, 67, 0], [-300, -137, 83, 85.6, 0], [-341, -336, 41, 109, 0], [P.isle.x0, P.isle.x1, P.isle.z0, P.isle.z1, 1.5]]);
    function height(x, z) { for (var i = 0; i < RAISED.length; i++) { var b = RAISED[i]; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue; var k = b[4], dx = Math.max(b[0] + k - x, x - b[1] + k, 0), dz = Math.max(b[2] + k - z, z - b[3] + k, 0); return dx && dz && dx * dx + dz * dz > k * k ? 0 : .16; } return 0; }
    var M = P.maidan, F = P.pitch, WH = P.wheel, ME = P.memorial;
    function grass(x, z) { if (x < M.x0 + 2.6 || x > M.x1 - 2.6 || z < M.z0 + 2.6 || z > M.z1 - 2.6) return false; return !(Math.abs(z - WH.z) < 4.6 && x > WH.x + 5 || Math.abs(x - WH.x) < 13 && Math.abs(z - WH.z) < 11 || Math.abs(x - ME.x) < 34 && z < ME.z + 38 && z > ME.z - 21 || Math.abs(x - ME.x) < 3.5 && z > ME.z || Math.abs(z + 45) < 1.6 && x < -60); }

    /* ---------- the taxi ---------- */
    var T = { x: Plan.START ? Plan.START.x : 36, z: -69.7, h: Math.PI / 2, v: 0, s: 0, w: 0, steer: 0, y: 0, vy: 0, pitch: 0, roll: 0, vp: 0, vr: 0, wheel: 0, brake: 0, boost: 1, slip: 0, gas: 0, rough: 0, still: 0, air: 0 };
    // Is the taxi there? Its stop counts, and so does the front door where a place has one of its own.
    function there(x, z, r, door) { return Math.hypot(x - T.x, z - T.z) < r || !!door && Math.hypot(door[0] - T.x, door[1] - T.z) < r; }
    var W = { t: 0, taxi: T, SPOTS: SPOTS, PLACES: PLACES, RIDERS: RIDERS, near: null, auto: null, dist: 0, shake: 0 };
    // How far the front wheels will turn: all the way at walking pace, less and less the faster you go.
    function lockAt(v) { v = Math.abs(v); return mix(.62, .082, Math.pow(cl(v / 24, 0, 1), .62) * cl(v / 7, 0, 1)); }
    function step(I, dt) {
      var fx = Math.sin(T.h), fz = Math.cos(T.h), g = grass(T.x, T.z), top = (I.boost && T.boost > .02 ? 28 : 19.5) * (g ? .62 : 1), acc = 0, v = T.v;
      if (I.gas > 0) acc = v < -.2 ? 16 * I.gas : (I.boost && T.boost > .02 ? 13 : 8.6) * I.gas * Math.max(0, 1 - Math.pow(Math.max(0, v) / top, 2.2));
      if (I.brake > 0) acc -= v > .6 ? 17 * I.brake : 6.5 * I.brake * Math.max(0, 1 - Math.pow(Math.max(0, -v) / 6.5, 2)); if (I.hand) acc -= Math.sign(v) * Math.min(Math.abs(v) / dt, 7);
      T.boost = cl(T.boost + (I.boost && I.gas > 0 && v > 2 ? -.34 : .11) * dt, 0, 1); T.gas += (I.gas - T.gas) * Math.min(1, dt * 8);
      v += acc * dt; v -= v * (I.gas > 0 ? .06 : .42) * dt; if (g) v -= v * .55 * dt; if (v > top) v -= (v - top) * 1.6 * dt; if (!I.gas && !I.brake && Math.abs(v) < .25) v = 0;
      // The front wheels: less lock the faster you go, quick to straighten.
      var lock = lockAt(v) * (I.hand ? 1.35 : 1), want = cl(I.turn, -1, 1) * lock, rate = Math.abs(want) < Math.abs(T.steer) || want * T.steer < 0 ? 11 : 6.2; T.steer += (want - T.steer) * Math.min(1, dt * rate);
      var spin = v / BASE * Math.tan(T.steer), most = (I.hand ? 21 : 13.5) / Math.max(3, Math.abs(v)); spin = cl(spin, -most, most) * (I.hand && Math.abs(v) > 5 ? 1.45 : 1); T.w += (spin - T.w) * Math.min(1, dt * (I.hand ? 5.5 : 11)); T.h += T.w * dt;
      // What the body was doing before it turned is still what it wants to do: that is the slide.
      var s = T.s, a = T.w * dt, ca = Math.cos(a), sa = Math.sin(a), nv = v * ca + s * sa, ns = s * ca - v * sa, grip = I.hand ? 1.5 : g ? 3.6 : Math.abs(ns) > 3.2 ? 4.4 : 8.2, lost = ns * (1 - Math.exp(-grip * dt)); T.s = ns - lost; T.v = nv + Math.sign(nv || 1) * Math.abs(lost) * .30; T.slip = Math.abs(T.s);
      fx = Math.sin(T.h); fz = Math.cos(T.h); T.x += (fx * T.v + fz * T.s) * dt; T.z += (fz * T.v - fx * T.s) * dt; T.wheel = (T.wheel + T.v * dt / .325) % (TAU * 100);
      // Kerbs lift one wheel at a time.
      var hf = height(T.x + fx * 1.27, T.z + fz * 1.27), hb = height(T.x - fx * 1.21, T.z - fz * 1.21), hl = height(T.x - fz * .7, T.z + fx * .7), hr = height(T.x + fz * .7, T.z - fx * .7), ty = (hf + hb) / 2, dy = ty - T.y; T.vy += (dy * 260 - T.vy * 21) * dt; T.y += T.vy * dt; if (g) T.vy += Math.sin(T.x * 3.1 + T.z * 2.3) * Math.min(1, Math.abs(T.v) / 9) * 2.0 * dt * 8;
      var tp = (hb - hf) / 2.5 - acc * .0042 - T.load * .010, tr = (hr - hl) / 1.4 * .8 - T.w * T.v * .0062 + T.load * .016; T.vp += ((tp - T.pitch) * 130 - T.vp * 13) * dt; T.pitch += T.vp * dt; T.vr += ((tr - T.roll) * 95 - T.vr * 10) * dt; T.roll += T.vr * dt;
      T.brake = I.brake > 0 && T.v > .4 || I.hand ? 1 : 0; T.rough = g ? 1 : 0; W.dist += Math.abs(T.v) * dt;
    }
    // Pushes the taxi out of whatever it has run into, and says how hard.
    function shove(ox, oz, h, heavy) {
      T.x += h[0] * h[2]; T.z += h[1] * h[2]; var fx = Math.sin(T.h), fz = Math.cos(T.h), vx = fx * T.v + fz * T.s, vz = fz * T.v - fx * T.s, n = vx * h[0] + vz * h[1]; if (n >= 0) return 0;
      var k = 1 + .28 * heavy; vx -= h[0] * n * k * heavy; vz -= h[1] * n * k * heavy; vx *= .985; vz *= .985; T.v = fx * vx + fz * vz; T.s = fz * vx - fx * vz; T.w += cl((ox * h[1] - oz * h[0]) * n * -.10, -1.6, 1.6) * heavy; return -n;
    }
    // When the taxi drives itself, squeezing past a parked car is nothing to shout about.
    function crash(force, what, x, z) { if (force < (W.auto ? 3 : 1.1)) return; W.shake = Math.min(1, W.shake + force * .045); if (force > 1.6) emit('bump', { force: force, what: what, x: x, z: z }); }

    /* ---------- loops that traffic and people follow ---------- */
    function Track(p) { var n = p.length, L = [0], i; for (i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } this.p = p; this.L = L; this.len = L[n]; this.n = n; }
    Track.prototype.at = function (s, o) { s = (s % this.len + this.len) % this.len; var lo = 0, hi = this.n; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (this.L[m] <= s) lo = m; else hi = m; } var a = this.p[lo], b = this.p[(lo + 1) % this.n], t = (s - this.L[lo]) / (this.L[lo + 1] - this.L[lo] || 1); o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; return o; };
    var A = [0, 0], B = [0, 0];

    /* ---------- traffic ---------- */
    var cars = [], parked = [], PAINT = [[.74, .74, .75], [.34, .02, .03], [.05, .08, .20], [.02, .02, .025], [.35, .36, .38], [.62, .60, .52]];
    P.rings.forEach(function (g) { var t = new Track(g.path), n = g.n, i, l = []; for (i = 0; i < n; i++) { var u = rand(), k = u < .34 ? 'amby' : u < .60 ? 'hatch' : u < .80 ? 'auto' : u < .90 ? 'mini' : 'bus'; if ((g.id === 'bw' || g.id === 'be') && (k === 'bus' || k === 'mini')) k = 'auto'; if (g.id === 'bridge') k = ['amby', 'bus', 'hatch', 'amby', 'mini', 'amby', 'hatch', 'bus', 'amby', 'hatch', 'amby'][i % 11]; l.push({ kind: k, track: t, s: t.len * (i + .2 + .5 * rand()) / n, paint: pick(PAINT), seed: rand() }); } l.forEach(function (c, i) { c.next = l[(i + 1) % n]; ready(c); if (g.id === 'bridge') c.top *= 1.4; }); });
    var tt = new Track(P.tram.path), trams = []; for (var i = 0; i < P.tram.n; i++) { var lead = { kind: 'tram', track: tt, s: tt.len * i / P.tram.n, seed: i }, trail = { kind: 'tram', track: tt, s: tt.len * i / P.tram.n - 12.4, seed: i, lead: lead }; ready(lead); ready(trail); trams.push(lead, trail); } trams.forEach(function (t, i) { t.next = i % 2 ? t.lead : trams[(i + 3) % trams.length]; });
    function ready(c) { var k = KINDS[c.kind]; c.l = k[0]; c.wd = k[1]; c.top = k[2] * (.9 + .2 * (c.seed || 0)); c.heavy = k[3]; c.v = c.top; c.x = c.z = c.h = 0; c.ox = c.oz = c.oh = c.bx = c.bz = 0; c.wheel = 0; c.brake = 0; c.held = 0; c.hush = 0; follow(c, 0); if (c.kind !== 'tram') cars.push(c); }
    P.cars.forEach(function (q) { var k = KINDS[q.kind]; parked.push({ kind: q.kind, x: q.x, z: q.z, h: q.h, l: k[0], wd: k[1], heavy: k[3], vx: 0, vz: 0, w: 0, seed: q.seed, paint: pick(PAINT), still: true, wheel: 0, alarm: 0 }); });
    function follow(c, dt) { var g = c.kind === 'tram' ? 3.9 : c.l * .30; c.track.at(c.s + g, A); c.track.at(c.s - g, B); var h = Math.atan2(A[0] - B[0], A[1] - B[1]), o = c.out || 0; c.x = (A[0] + B[0]) / 2 + c.ox + Math.cos(h) * o; c.z = (A[1] + B[1]) / 2 + c.oz - Math.sin(h) * o; c.h = h + c.oh + (c.lean || 0); c.wheel += c.v * dt / (c.l > 6 ? .46 : c.kind === 'auto' ? .225 : .30); }
    // How much room there is in front of a car before something in the way.
    function room(c, o, len) { var dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz > 900) return 99; var s = Math.sin(c.h), k = Math.cos(c.h), f = dx * s + dz * k, side = Math.abs(dx * k - dz * s), a = Math.abs(Math.sin((o.h || 0) - c.h)); return f > 0 && side < c.wd / 2 + (o.wd || 1.74) / 2 + a * len * .35 + .18 ? f - c.l / 2 - (a > .7 ? 1.1 : len / 2) : 99; }
    // How far a car can roll along its own lane before it touches the taxi. When the taxi is waiting to get through, the stretch it needs next
    // (`claim`) is kept free too: whoever is in it drives on and out, everybody else stops short.
    function reach(c) {
      var dx = T.x - c.x, dz = T.z - c.z; if (dx * dx + dz * dz > 620) return 99;
      var need = c.wd / 2 + WIDE + .1, o = c.out || 0, nose = c.l / 2 - c.wd * .45, s = Math.sin(T.h), k = Math.cos(T.h), mine = W.auto && W.auto.claim, u, x, z;
      function at(u) { c.track.at(c.s + nose + u + .6, A); c.track.at(c.s + nose + u - .6, B); var h = Math.atan2(A[0] - B[0], A[1] - B[1]); x = (A[0] + B[0]) / 2 + c.ox + Math.cos(h) * o; z = (A[1] + B[1]) / 2 + c.oz - Math.sin(h) * o; }
      function on(p) { return Math.hypot(x - p[0], z - p[1]) < need; }
      if (mine) for (u = 0; u > c.wd * .9 - c.l - 1; u -= 1.2) { at(u); if (mine.some(on)) { mine = null; break; } }
      for (u = 0; u < 16; u += .8) { at(u); if (HULL.some(function (n) { return Math.hypot(x - T.x - s * n, z - T.z - k * n) < need; }) || mine && mine.some(on)) return u; } return 99;
    }
    // If you have stopped in the road, they pull out and go round you. Metres to the right of the lane.
    var stood = 0;
    function round(c, dt) {
      var h = c.h - (c.lean || 0), dx = T.x - c.x, dz = T.z - c.z, s = Math.sin(h), k = Math.cos(h), f = dx * s + dz * k, a = Math.abs(Math.sin(T.h - h)), aim = 0; if (stood > .5 && a < .6 && f > -c.l / 2 - 3.4 && f < 24) { var l = dx * k - dz * s + (c.out || 0), need = c.wd / 2 + 1.17 + a * 1.5, go = Math.abs(l) >= need ? 0 : l - need > -1.1 && Math.abs(l - need) < Math.abs(l + need) ? l - need : l + need; if (Math.abs(go) < 3.1) aim = go; }
      if (!aim && !c.out) { c.lean = 0; return; } var pace = Math.max(aim && c.v < 1 ? .7 : 0, Math.min(1.9, c.v * .34)), was = c.out || 0; c.out = was + cl(aim - was, -pace * dt, pace * dt); if (Math.abs(c.out) < .01 && !aim) c.out = 0; var lean = dt > 0 ? cl((c.out - was) / dt / Math.max(2.2, c.v), -.32, .32) : 0; c.lean = (c.lean || 0) + (lean - (c.lean || 0)) * Math.min(1, dt * 5);
    }
    // While the first picture is up nobody comes between the camera and the taxi: whatever was about to pass turns up round the next corner instead.
    var shy = null;
    function quiet(x) {
      shy = null; if (x === undefined) return; var c0 = cars.filter(function (c) { return c.kind !== 'tram' && c.track.p.some(function (p) { return Math.abs(p[0] - T.x) < 40 && Math.abs(p[1] - T.z) < 2.6; }); })[0]; if (!c0) return;
      var t = c0.track, a = 1e9, b = 1e9, s0 = 0, s1 = 0, s; for (s = 0; s < t.len; s++) { t.at(s, A); var e = Math.hypot(A[0] - x, A[1] - T.z); if (e < a) { a = e; s0 = s; } }
      for (s = s0; s < s0 + t.len; s++) { t.at(s, A); if (A[1] > T.z + 22) { s1 = s; break; } } shy = { t: t, from: s0, len: s1 - s0 };
      var l = [], c = c0; do { l.push(c); c = c.next; } while (c !== c0); l.forEach(function (c, i) { c.s = s1 + (t.len - shy.len) * (i + .35) / l.length; follow(c, 0); });
    }
    function drive(c, dt) {
      if (shy && c.track === shy.t && ((c.s - shy.from) % shy.t.len + shy.t.len) % shy.t.len < shy.len && ((c.next.s - shy.from - shy.len) % shy.t.len + shy.t.len) % shy.t.len > (c.l + c.next.l) / 2 + 3) c.s = shy.from + shy.len;
      var want = c.top, gap = ((c.next.s - c.s) % c.track.len + c.track.len) % c.track.len - (c.l + c.next.l) / 2; if (c.kind === 'tram' && c.lead) { c.s = c.lead.s - 12.4; c.v = c.lead.v; follow(c, dt); return; } if (c.next !== c) want = Math.min(want, Math.max(0, (gap - 1.8) * .9));
      c.track.at(c.s + 7, A); c.track.at(c.s + 1, B); var ahead = Math.abs(turn(Math.atan2(A[0] - B[0], A[1] - B[1]) - c.h)); if (ahead > .25) want = Math.min(want, c.l > 6 ? 4.2 : 5.2);
      // Two of them waiting for each other: after a while one goes.
      c.jam = c.v < .2 ? (c.jam || 0) + dt : 0; if (c.jam > 5 + (c.seed || 0) * 4) { c.jam = 0; c.pass = 3; } c.pass = Math.max(0, (c.pass || 0) - dt);
      var t = Math.min(c.kind === 'tram' ? room(c, T, 4.3) : reach(c), c.pass > 0 ? 99 : c.see || 99); if (t < 14) want = Math.min(want, Math.max(0, (t - 1.5) * .95)); c.held = t < 3.4 && Math.abs(c.v) < .8 ? c.held + dt : 0; c.hush -= dt; if (c.held > 1.1 && c.hush < 0) { c.hush = 2.6 + rand() * 4; emit('horn', { x: c.x, z: c.z, kind: c.kind }); }
      if (c.stun > 0) { c.stun -= dt; want = 0; } if (c.kind !== 'tram') { round(c, dt); if (c.out) want = Math.min(want, 5.4); }
      var dv = want - c.v; c.brake = dv < -.6 || want < .3 ? 1 : 0; c.v = Math.max(0, c.v + cl(dv, -13 * dt, 3.2 * dt)); c.s += c.v * dt;
      if (c.ox || c.oz || c.oh) { c.ox += c.bx * dt; c.oz += c.bz * dt; c.bx *= Math.exp(-4 * dt); c.bz *= Math.exp(-4 * dt); if (Math.hypot(T.x - c.x, T.z - c.z) > 5) { var b = Math.exp(-1.1 * dt); c.ox *= b; c.oz *= b; c.oh *= b; if (Math.abs(c.ox) + Math.abs(c.oz) < .01) c.ox = c.oz = c.oh = 0; } }
      follow(c, dt);
    }
    // The taxi against another body, circle by circle.
    function meet(c, moving) {
      var dx = c.x - T.x, dz = c.z - T.z, R = c.l / 2 + 3; if (dx * dx + dz * dz > R * R) return; var s = Math.sin(c.h), k = Math.cos(c.h), n = Math.max(2, Math.round(c.l / 1.5)), rad = c.wd / 2 * .96, best = null;
      for (var i = 0; i < n; i++) { var o = (i / (n - 1) - .5) * (c.l - c.wd * .9), x = c.x + s * o, z = c.z + k * o; for (var j = 0; j < 3; j++) { var hx = Math.sin(T.h) * HULL[j], hz = Math.cos(T.h) * HULL[j], a = T.x + hx - x, b = T.z + hz - z, d = Math.hypot(a, b) || .001, e = rad + WIDE - d; if (e > 0 && (!best || e > best[2])) best = [a / d, b / d, e, 3, hx, hz, o]; } }
      if (!best) return; var give = 1 - c.heavy, depth = best[2]; if (moving) { c.ox -= best[0] * depth * give; c.oz -= best[1] * depth * give; } else { c.x -= best[0] * depth * give; c.z -= best[1] * depth * give; } best[2] = depth * c.heavy + .002;
      var other = moving ? c.v * (s * best[0] + k * best[1]) : 0, f = shove(best[4], best[5], best, mix(.45, 1, c.heavy)); if (other > 0 && c.heavy > .8) { T.x += best[0] * .05; T.z += best[1] * .05; var fx = Math.sin(T.h), fz = Math.cos(T.h); T.v += (fx * best[0] + fz * best[1]) * other * .22; T.s += (fz * best[0] - fx * best[1]) * other * .22; }
      if (f > .8) { if (moving) { c.bx = -best[0] * f * give * .9; c.bz = -best[1] * f * give * .9; c.oh += cl(best[6] * (s * best[1] - k * best[0]) * f * give * .012, -.12, .12); c.stun = Math.max(c.stun || 0, .8 + f * .08); } else { c.vx -= best[0] * f * give * 1.1; c.vz -= best[1] * f * give * 1.1; c.w += cl(best[6] * (s * best[1] - k * best[0]) * f * give * .10, -1.5, 1.5); if (f > 4 && c.kind !== 'auto') c.alarm = 4; c.still = false; } crash(f, 'car', T.x + best[4], T.z + best[5]); }
    }
    function settle(c, dt) { // a parked car that has been nudged
      if (c.alarm > 0) c.alarm -= dt; if (c.still) return; c.x += c.vx * dt; c.z += c.vz * dt; c.h += c.w * dt; var k = Math.exp(-5.5 * dt); c.vx *= k; c.vz *= k; c.w *= k; [-1, 1].forEach(function (e) { var s = Math.sin(c.h) * e * (c.l / 2 - .8), q = Math.cos(c.h) * e * (c.l / 2 - .8); solids(c.x + s, c.z + q).forEach(function (o) { var h = hit(o, c.x + s, c.z + q, .8); if (h) { c.x += h[0] * h[2]; c.z += h[1] * h[2]; c.vx *= .5; c.vz *= .5; } }); }); if (Math.hypot(c.vx, c.vz) < .03 && Math.abs(c.w) < .02) c.still = true;
    }

    /* ---------- people, and a few dogs ---------- */
    var CLOTH = [[.52, .06, .05], [.58, .55, .48], [.05, .16, .34], [.52, .30, .04], [.05, .22, .12], [.38, .05, .20], [.09, .09, .11], [.24, .38, .50], [.56, .22, .05], [.40, .38, .10], [.03, .26, .27], [.46, .10, .28], [.10, .14, .42], [.36, .13, .06], [.30, .30, .32]], LEGS = [[.03, .035, .055], [.10, .08, .055], [.02, .02, .024], [.16, .15, .14]], TONE = [[.30, .15, .075], [.36, .19, .10], [.20, .10, .05], [.26, .13, .06]], EDGE = [[.60, .44, .05], [.55, .06, .05], [.70, .68, .62], [.06, .30, .20]];
    var WOOLS = [[.17, .02, .03], [.03, .05, .15], [.02, .09, .05], [.17, .17, .18], [.32, .18, .03], [.12, .065, .04], [.38, .33, .24], [.30, .20, .11]];
    // look: 4 moustache, 8 glasses, 16 grey hair, 32 a wool cap over the ears, 64 a shawl, 128 a sleeveless sweater, 256 a full beard, 1024 bald on top. Decided by the seed, so it costs no throws of the dice.
    function dress(q) {
      function odds(k) { return q.seed * k % 1; } var k = q.kind, l = 0, one = odds(3.7), two = odds(9.1), wool = WOOLS[Math.floor(odds(17.3) * WOOLS.length)]; if (k === 'dog') return q;
      if (k === 'miss') { q.b = WOOLS[Math.floor(odds(23.9) * 6)]; q.d = CLOTH[Math.floor(odds(41.7) * CLOTH.length)]; q.look = one < .12 ? 8 : 0; return q; }
      if (k === 'sari') { if (one < .30) { q.a = [.66, .62, .54]; q.d = [.50, .02, .03]; } q.look = (two < .16 ? 16 : 0) + (odds(5.3) < .16 ? 8 : 0); return q; }
      if (one < .20) l += odds(15.1) < .42 ? 16 + 1024 : 16; else if (odds(15.1) < .06) l += 1024; if (two < .42) l += 4; if (odds(5.3) < .24) l += 8;
      if (k === 'kurta') { q.b = [.56, .54, .48]; if (odds(12.7) < .36) { l += 64; q.d = wool; } } else if (k !== 'porter') { var w = odds(12.7); if (w < .34) l += 128; else if (w < .42) l += 32; else if (w < .50) l += 64; if (w < .50) q.d = wool; } q.look = l; return q;
    }
    function person(kind, x, z, h) { return { kind: kind, x: x, z: z, h: h, y: .16, size: kind === 'dog' ? r(.9, 1.15) : r(.90, 1.06), phase: rand() * TAU, go: 0, up: 0, a: pick(CLOTH), b: pick(LEGS), c: pick(TONE), d: pick(EDGE), dx: 0, dz: 0, seed: rand() }; }
    // One of the crowd: some of the sarees are young women in kurtas, and everybody dresses for a December night.
    function somebody(kind, x, z, h) { var q = person(kind, x, z, h); if (kind === 'sari' && q.seed * 7.3 % 1 < .42) q.kind = 'miss'; return dress(q); }
    var folk = [], DOGC = [[.30, .16, .07], [.06, .045, .035], [.42, .36, .28], [.20, .12, .07]];
    // One in three has an umbrella up: black mostly, and then every colour.
    var CLOTHS = [[.018, .018, .022], [.018, .018, .022], [.02, .04, .13], [.018, .018, .022], [.34, .02, .03], [.46, .26, .02], [.02, .17, .14], [.36, .06, .20]];
    function pick2(l, u) { return l[Math.floor(u * 977) % l.length]; }
    function shelter(q, k) { if (!P.party && q.kind !== 'dog' && q.kind !== 'bag' && q.kind !== 'porter' && q.seed < k) { q.brolly = true; q.look &= 28; q.d = CLOTHS[Math.floor(q.seed * 977) % CLOTHS.length]; } return q; }
    P.walks.forEach(function (w) { var t = new Track(w.path), n = calm ? Math.ceil(w.n / 2) : w.n; for (var i = 0; i < n; i++) { var dog = rand() < .045, q = somebody(dog ? 'dog' : pick(w.id === 'station' ? ['man', 'porter', 'bag', 'kurta', 'sari', 'porter', 'bag'] : ['man', 'man', 'kurta', 'sari', 'bag']), 0, 0, 0); q.track = t; q.s = t.len * (i + rand()) / n; q.dir = rand() < .5 ? -1 : 1; q.pace = dog ? r(1.3, 2.3) : r(.85, 1.55); q.off = r(-1.15, 1.15) * (/bridge|station/.test(w.id) ? .6 : 1); if (dog) { q.a = pick(DOGC); } if (q.kind === 'porter') { q.a = [.50, .025, .03]; q.b = [.44, .40, .32]; q.off = -.4; } folk.push(shelter(q, .36)); } });
    // Out for the evening on Park Street: friends, couples and families, walking in step. kit: 1 a red cap, 2 a balloon.
    var KID = [[.60, .05, .06], [.05, .22, .50], [.62, .42, .04], [.06, .36, .22], [.52, .12, .36], [.62, .60, .55]], AIR = [[.62, .03, .05], [.03, .18, .60], [.66, .44, .03], [.04, .42, .16], [.62, .12, .38], [.66, .24, .03]], OUT = [['man', 'sari'], ['man', 'sari', 'kid'], ['kurta', 'man', 'man'], ['man'], ['sari', 'kid'], ['kurta', 'man'], ['sari', 'sari'], ['man', 'kid', 'sari', 'kid'], ['kurta', 'sari']];
    (function () {
      var keep = rand; rand = Plan.rng(2612); P.crowds.forEach(function (w, k) {
        var t = new Track(w.path), n = calm ? Math.ceil(w.n / 2) : w.n;
        for (var i = 0; i < n; i++) { var s = t.len * (i + .15 + rand() * .7) / n, dir = rand() < .5 ? -1 : 1, pace = r(.62, 1.02), set = OUT[(i * 4 + k * 2 + 1) % OUT.length], mid = r(-.75, .75); set.forEach(function (m, j) { var kid = m === 'kid', q = somebody(kid ? pick(['man', 'kurta']) : m, 0, 0, 0); q.track = t; q.s = s + r(-.16, .16); q.dir = dir; q.pace = pace; q.off = mid + (j - (set.length - 1) / 2) * .56; if (kid) { q.size = r(.56, .70); q.a = pick(KID); q.kid = true; q.look = 0; if (q.seed * 11.9 % 1 < .5) { q.kind = 'miss'; q.d = pick2(KID, q.seed); } if (rand() < .6) { q.kit = 2; q.d = pick(AIR); } } folk.push(shelter(q, .3)); }); }
      });
      if (P.party) folk.forEach(function (q) { if (/dog|porter/.test(q.kind)) return; var near = Math.abs(q.track ? q.track.p[0][1] + 75 : 99) < 14; if (rand() < (q.kid ? .75 : near ? .38 : .09) * (P.party === 'christmas' ? 1 : .5)) q.kit = (q.kit || 0) + 1; });
      P.props.forEach(function (p) { if (p.kind !== 'balloons') return; var x = p.x + p.nz * .62 + p.nx * .1, z = p.z - p.nx * .62 + p.nz * .1, q = somebody(pick(['man', 'kurta']), x, z, Math.atan2(p.nx, p.nz)); q.home = [x, z]; q.off = 0; if (p.caps) q.kit = 1; folk.push(q); }); rand = keep;
    })();
    P.props.forEach(function (p) { if ((p.kind === 'stall' || p.kind === 'fair') && rand() < (p.kind === 'fair' ? .95 : .52)) { var n = p.kind === 'fair' ? 2 : rand() < .3 ? 2 : 1; for (var i = 0; i < n; i++) { var u = (i - (n - 1) / 2) * .8 + r(-.2, .2), px = p.nx || 0, pz = p.nz || 0, x = p.x + px * 1.55 + pz * u, z = p.z + pz * 1.55 - px * u, q = somebody(pick(['man', 'kurta', 'sari', 'sari', 'man']), x, z, Math.atan2(-px, -pz)); if (!free(x, z, .25)) continue; q.home = [x, z]; q.off = 0; folk.push(shelter(q, .12)); } } });
    function walk(q, dt, fast) {
      var px, pz, h = q.h; if (q.track) { q.s += q.dir * q.pace * dt * (1 + q.up); q.track.at(q.s, A); q.track.at(q.s + q.dir * .8, B); var dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1; px = A[0] + dz / l * q.off * q.dir; pz = A[1] - dx / l * q.off * q.dir; h = Math.atan2(dx, dz); q.go = 1; q.phase += dt * q.pace * (q.kind === 'dog' ? 7.2 : 4.6) * (1 + q.up); } else { px = q.home[0]; pz = q.home[1]; q.go = 0; }
      // Nobody gets hurt here: they see you coming and hop out of the way.
      var ax = q.x - T.x, az = q.z - T.z, d2 = ax * ax + az * az, reach = 3.0 + Math.abs(T.v) * .34;
      if (d2 < reach * reach && Math.abs(T.v) > 1.2 || d2 < 6) { var fx = Math.sin(T.h) * Math.sign(T.v || 1), fz = Math.cos(T.h) * Math.sign(T.v || 1), along = ax * fx + az * fz, side = ax * fz - az * fx; if (along > -3 && Math.abs(side) < 2.5) { var e = side >= 0 ? 1 : -1, k = (2.7 - Math.abs(side)) * 5.2; if (!q.up) emit('dodge', { x: q.x, z: q.z, kind: q.kind }); q.up = 1; q.dx += e * fz * k * dt * 2; q.dz -= e * fx * k * dt * 2; q.phase += dt * 9; } }
      else if (q.up > 0) q.up = Math.max(0, q.up - dt * 1.4); if (!q.up && (q.dx || q.dz)) { var b = Math.exp(-1.3 * dt); q.dx *= b; q.dz *= b; if (Math.abs(q.dx) + Math.abs(q.dz) < .01) q.dx = q.dz = 0; }
      var nx = px + q.dx, nz = pz + q.dz; if ((q.dx || q.dz) && !fast) solids(nx, nz).forEach(function (s) { var c = hit(s, nx, nz, .28); if (c) { nx += c[0] * c[2]; nz += c[1] * c[2]; } }); q.x = nx; q.z = nz; q.y = height(nx, nz); q.h += turn(h - q.h) * Math.min(1, dt * 7);
      if (d2 < 9) for (var j = 0; j < 3; j++) { var gx = q.x - T.x - Math.sin(T.h) * HULL[j], gz = q.z - T.z - Math.cos(T.h) * HULL[j], g = Math.hypot(gx, gz) || .01; if (g < 1.22) { q.dx += gx / g * (1.22 - g); q.dz += gz / g * (1.22 - g); q.x += gx / g * (1.22 - g); q.z += gz / g * (1.22 - g); } }
    }

    /* ---------- the football on the Maidan ---------- */
    var ball = { x: F.x + 8, y: .62, z: F.z, vx: 0, vy: 0, vz: 0, r: .46, turn: 0, h: 0, rest: 0 };
    function roll(dt) {
      var b = ball; b.vy -= 17 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; var g = height(b.x, b.z) + b.r; if (b.y < g) { b.y = g; if (b.vy < 0) b.vy = b.vy < -1.4 ? -b.vy * .58 : 0; var k = Math.exp(-.85 * dt); b.vx *= k; b.vz *= k; }
      for (var j = 0; j < 3; j++) { var x = b.x - T.x - Math.sin(T.h) * HULL[j], z = b.z - T.z - Math.cos(T.h) * HULL[j], d = Math.hypot(x, z) || .01, e = b.r + WIDE + .06 - d; if (e > 0 && b.y < 1.7) { x /= d; z /= d; b.x += x * e; b.z += z * e; var n = (Math.sin(T.h) * T.v - b.vx) * x + (Math.cos(T.h) * T.v - b.vz) * z; if (n > 0) { b.vx += x * n * 1.65; b.vz += z * n * 1.65; b.vy += Math.min(6.5, n * .42); b.rest = 0; if (n > 2) emit('kick', { force: n, x: b.x, z: b.z }); } } }
      solids(b.x, b.z).forEach(function (s) { var h = s.t === 3 ? null : hit(s, b.x, b.z, b.r); if (h && b.y < 7) { b.x += h[0] * h[2]; b.z += h[1] * h[2]; var n = b.vx * h[0] + b.vz * h[1]; if (n < 0) { b.vx -= h[0] * n * 1.6; b.vz -= h[1] * n * 1.6; } } });
      var v = Math.hypot(b.vx, b.vz); if (v > .05) { b.h = Math.atan2(b.vx, b.vz); b.turn += v * dt / b.r; } b.rest += dt;
      if (!b.goal && Math.abs(b.z - F.z) < 3 && Math.abs(Math.abs(b.x - F.x) - F.w / 2 - .2) < 1.0 && b.y < 2.5) { b.goal = 2.4; W.goals = (W.goals || 0) + 1; emit('goal', { n: W.goals, x: b.x, z: b.z }); }
      if (b.goal) { b.vx *= Math.exp(-5 * dt); b.vz *= Math.exp(-5 * dt); b.goal -= dt; if (b.goal <= 0) home(); } else if (Math.abs(b.x - F.x) > F.w / 2 + 16 || Math.abs(b.z - F.z) > F.d / 2 + 14 || b.rest > 60 && Math.hypot(b.x - F.x, b.z - F.z) > 12) if (b.rest > 5) home();
    }
    function home() { ball.x = F.x + 6; ball.z = F.z; ball.y = 6; ball.vx = ball.vy = ball.vz = 0; ball.goal = 0; ball.rest = 0; }

    /* ---------- the quickest way there ---------- */
    var EDGES = []; P.nodes.forEach(function (n) { n.next.forEach(function (e) { if (n.i < e.to.i) EDGES.push({ a: n, b: e.to, d: e.d, road: e.road }); }); });
    function onto(x, z) { var best = null; EDGES.forEach(function (e) { var ax = e.a.x, az = e.a.z, bx = e.b.x - ax, bz = e.b.z - az, t = cl(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1), px = ax + bx * t, pz = az + bz * t, d = Math.hypot(x - px, z - pz); if (!best || d < best.off - .01) best = { e: e, t: t, x: px, z: pz, off: d }; }); return best; }
    function lane(x, z) { return x > WH.x && x < M.x1 - 2 && Math.abs(z - WH.z) < 7; }   // the way in to the fair
    // The lamp-lit path over the Maidan, from the wheel to the river. Every taxi takes it when nobody is looking. Corners cut twice, so it is one smooth line.
    var ACROSS = [[-30.2, -44.7], [-33.8, -42.6], [-35.6, -38.6], [-39.8, -35.3], [-46.5, -34.6], [-52.5, -37.4], [-57, -41.6], [-63, -44.8], [-70, -45], [-117, -45]], TO = [[-125, -44.4], [-130.6, -41.4], [-133.2, -35.5]], FRO = [[-124, -44.6], [-126.4, -41.6], [-126.8, -36]];
    function round2(l) { for (var n = 0; n < 2; n++) { var o = [l[0]]; for (var i = 0; i + 1 < l.length; i++) { var a = l[i], b = l[i + 1]; o.push([mix(a[0], b[0], .25), mix(a[1], b[1], .25)], [mix(a[0], b[0], .75), mix(a[1], b[1], .75)]); } o.push(l[l.length - 1]); l = o; } return l; }
    // A line of points no more than four metres apart. len: how long it is, end: which way it points at the end, across: it stops on the other side of the street.
    function lay(out) { var line = [out[0]], tot = 0; for (var i = 1; i < out.length; i++) { var m = line[line.length - 1], e = Math.hypot(out[i][0] - m[0], out[i][1] - m[1]); if (e < .8) continue; var cuts = Math.ceil(e / 4); for (var j = 1; j <= cuts; j++) line.push([m[0] + (out[i][0] - m[0]) * j / cuts, m[1] + (out[i][1] - m[1]) * j / cuts]); tot += e; } line.len = tot; var z = line[line.length - 1], y = line[line.length - 2] || out[0], n = Math.hypot(z[0] - y[0], z[1] - y[1]) || 1; line.end = out.end || [(z[0] - y[0]) / n, (z[1] - y[1]) / n]; line.across = !!out.across; return line; }
    function join() { var parts = [].slice.call(arguments), last = parts[parts.length - 1], out = [].concat.apply([], parts); out.end = last.end; out.across = last.across; return lay(out); }
    // From the far side of the Maidan the way through the fair counts too, if it is shorter. over: stop at the very spot, even on the wrong side of the street.
    function route(x0, z0, x1, z1, h, over) {
      var road = roads(x0, z0, x1, z1, h, over), gate = [M.x1 - 8, WH.z], way = null; if (Math.max(Math.abs(z0 - WH.z), Math.abs(z1 - WH.z)) > 150) return road;
      if (x0 > M.x1 && x1 < M.x0) way = join(roads(x0, z0, gate[0], gate[1], h), round2(ACROSS.concat(TO)), roads(TO[2][0], TO[2][1], x1, z1, undefined, over));
      else if (x0 < M.x0 && x1 > M.x1) way = join(roads(x0, z0, FRO[2][0], FRO[2][1], h, true), round2(ACROSS.concat(FRO)).reverse(), roads(gate[0], gate[1], x1, z1, undefined, over));
      return way && way.len < road.len * .85 ? way : road;
    }
    function roads(x0, z0, x1, z1, h, over) {
      if (lane(x0, z0) && x1 < M.x0) return join([[x0, z0]], round2(ACROSS.concat(TO)).filter(function (p) { return p[0] < x0 - 1.5; }), roads(TO[2][0], TO[2][1], x1, z1, undefined, over));
      if (lane(x1, z1) && x0 < M.x0 && Math.abs(z0 - WH.z) < 70) return join(roads(x0, z0, FRO[2][0], FRO[2][1], h, true), round2(ACROSS.concat(FRO)).reverse().filter(function (p) { return p[0] < x1 - 1.5; }), [[x1, z1]]);
      var S = onto(x0, z0), E = onto(x1, z1), pts = [[S.x, S.z, S.e.road]], i; function back(nx, nz) { if (h === undefined) return 0; var dx = nx - x0, dz = nz - z0, l = Math.hypot(dx, dz); return l > 6 && (dx * Math.sin(h) + dz * Math.cos(h)) / l < -.3 ? 46 : 0; }
      if (S.e === E.e) pts.push([E.x, E.z, E.e.road]); else {
        var D = P.nodes.map(function () { return 1e9; }), from = [], done = []; D[S.e.a.i] = S.t * S.e.d + back(S.e.a.x, S.e.a.z); D[S.e.b.i] = (1 - S.t) * S.e.d + back(S.e.b.x, S.e.b.z);
        for (;;) { var n = -1; for (i = 0; i < D.length; i++) if (!done[i] && D[i] < 1e9 && (n < 0 || D[i] < D[n])) n = i; if (n < 0) break; done[n] = 1; P.nodes[n].next.forEach(function (e) { var d = D[n] + e.d; if (d < D[e.to.i]) { D[e.to.i] = d; from[e.to.i] = { n: n, road: e.road }; } }); }
        // From one end of its block a place is on the taxi's own side of the street, from the other it is across it. The right side is worth going a little out of the way for.
        var eb = E.e.b, ea = E.e.a, to = ((x1 - E.x) * (eb.z - ea.z) - (z1 - E.z) * (eb.x - ea.x)) / Math.hypot(eb.x - ea.x, eb.z - ea.z), far = Math.abs(to) > 1 && Math.abs(to) < E.e.road.hw + 2 ? 60 : 0;
        var da = D[ea.i] + E.t * E.e.d + (to > 0 ? far : 0), db = D[eb.i] + (1 - E.t) * E.e.d + (to < 0 ? far : 0), k = da < db ? E.e.a.i : E.e.b.i, l = [], road = E.e.road; l.push([E.x, E.z, road]); while (k !== undefined) { l.push([P.nodes[k].x, P.nodes[k].z, road, P.nodes[k]]); var f = from[k]; road = f ? f.road : S.e.road; k = f ? f.n : undefined; } l.reverse(); for (i = 0; i < l.length; i++) pts.push([l[i][0], l[i][1], i ? l[i][2] : S.e.road, l[i][3]]);
      }
      // Keep to the left of each street, and round the corners.
      var legs = []; for (i = 0; i + 1 < pts.length; i++) { var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .5) continue; dx /= L; dz /= L; var o = b[2].hw * .46; legs.push({ ax: a[0] - dz * o, az: a[1] + dx * o, bx: b[0] - dz * o, bz: b[1] + dx * o, dx: dx, dz: dz, L: L, hw: b[2].hw }); }
      // The end of the last street: draw in to the kerb over fourteen metres. A place across the street is as good as reached from this side of it.
      function last(g) {
        var off = (x1 - g.bx) * g.dz - (z1 - g.bz) * g.dx, near = off > -4 && off < 2.5, draw = near ? Math.min(14, g.L * .4) : 0; if (!near && !over && off > 0 && off < g.hw * 1.5 + 1) { x1 = g.bx; z1 = g.bz; out.across = near = true; }
        out.push([g.bx - g.dx * draw, g.bz - g.dz * draw]); if (near) out.end = [g.dx, g.dz];
      }
      var out = [], len = legs.length; for (i = 0; i < len; i++) {
        var g = legs[i], q = legs[i + 1], start = i && legs[i - 1].cut || 0; g.cut = 0; if (!i) out.push([g.ax, g.az]); if (!q) { last(g); break; } var c = g.dx * q.dz - g.dz * q.dx; if (Math.abs(c) < .2) { if (g.dx * q.dx + g.dz * q.dz > 0) continue; out.push([g.bx, g.bz], [q.ax, q.az]); continue; }
        // Where the two lanes cross.
        var u = ((q.ax - g.ax) * q.dz - (q.az - g.az) * q.dx) / c, X = g.ax + g.dx * u, Z = g.az + g.dz * u, k0 = Math.min(7.5, u * .45, g.L * .45), k1 = Math.min(7.5, q.L * .4), s0 = [X - g.dx * k0, Z - g.dz * k0], s1 = [X + q.dx * k1, Z + q.dz * k1]; for (var j = 0; j <= 5; j++) { var t = j / 5, w = 1 - t; out.push([w * w * s0[0] + 2 * w * t * X + t * t * s1[0], w * w * s0[1] + 2 * w * t * Z + t * t * s1[1]]); }
      }
      out.push([x1, z1]); if (lane(x0, z0)) out.unshift([x0 + 3, WH.z], [M.x1 + 1, WH.z]); if (lane(x1, z1)) out.splice(out.length - 1, 0, [M.x1 + 3, WH.z]); return lay(out);
    }
    // Where along a line the taxi has got to; k remembers the last answer.
    function along(line, k, x, z) { var b = k, bd = 1e9; for (var i = Math.max(0, k - 2); i < Math.min(line.length, k + 14); i++) { var d = Math.hypot(line[i][0] - x, line[i][1] - z); if (d < bd) { bd = d; b = i; } } return [b, bd]; }

    /* ---------- being driven ---------- */
    // The way to a place, or to its front door when the stop itself would be across the street.
    function wayTo(q) { var l = route(T.x, T.z, q.x, q.z, T.h); return l.across && q.door ? route(T.x, T.z, q.door[0], q.door[1], T.h) : l; }
    function plot(a) { var l = a.line = a.spot ? wayTo(a.spot) : route(T.x, T.z, a.to[0], a.to[1], T.h, a.key === 'fare'), e = l[l.length - 1]; a.x = e[0]; a.z = e[1]; a.k = 0; return l; }
    function go(x, z, name, key) { var q = SPOTS[key]; W.auto = { to: [x, z], spot: q && Math.hypot(q.x - x, q.z - z) < 1 ? q : null, name: name || '', key: key, stuck: 0, back: 0 }; plot(W.auto); return W.auto; }
    // Is there room for the nose (1) or the tail (-1) to move on by m metres?
    function clear(way, m) { var s = Math.sin(T.h) * way, c = Math.cos(T.h) * way; for (var o = 1.4; o <= 1.5 + m; o += .5) for (var e = -.34; e < .4; e += .68) { var x = T.x + s * o + c * e, z = T.z + c * o - s * e; if (!free(x, z, .72)) return false; } return !(W.slip > 0 ? parked : parked.concat(cars, trams)).some(function (k) { var dx = k.x - T.x, dz = k.z - T.z; if (dx * dx + dz * dz > 90) return false; var ks = Math.sin(k.h), kc = Math.cos(k.h); return [1.6, 1.6 + m].some(function (o) { var px = T.x + s * o - k.x, pz = T.z + c * o - k.z; return Math.abs(px * ks + pz * kc) < k.l / 2 + .8 && Math.abs(px * kc - pz * ks) < k.wd / 2 + .8; }); }); }
    // Parked cars ahead: how far to the first one truly in the way, and how far to bear right (or left, if less than nothing) to pass the rest without scraping.
    function skirt() {
      var gap = 99, bear = 0, s = Math.sin(T.h), k = Math.cos(T.h); parked.forEach(function (c) {
        var dx = c.x - T.x, dz = c.z - T.z, f = dx * s + dz * k; if (f < -2 || f > 16) return; var r = dx * k - dz * s, a = Math.abs(Math.sin(c.h - T.h)), need = .87 + c.wd / 2 * (1 - a) + c.l / 2 * a, over = need + .5 - Math.abs(r); if (over <= 0) return;
        if (f > 0) bear = Math.abs(over) > Math.abs(bear) ? (r > 0 ? -over : over) : bear; if (Math.abs(r) < need + .03 && f > 0) gap = Math.min(gap, f - 1.15 - (a > .7 ? 1.1 : c.l / 2));
      }); return [gap, cl(bear * 1.5, -1.6, 1.6)];
    }
    function roomy(e) { var n = 0; for (var o = 2; o < 11; o += 1) { if (!free(T.x + Math.cos(T.h) * e * o, T.z - Math.sin(T.h) * e * o, .8)) break; n++; } return n; }
    // Would the nose (1) or the tail (-1) be over the kerb, so many metres from the middle of the taxi, when the taxi itself stands on the road?
    function edge(way, m) { return !height(T.x, T.z) && height(T.x + Math.sin(T.h) * way * m, T.z + Math.cos(T.h) * way * m) > 0; }
    // How fast the road ahead can be taken, braking in good time for each bend, and how far it is to the first one.
    function curve(l, k) {
      var v = l.len > 240 ? 18.4 : 16.5, far = 99, h0 = null, q = 0; for (var j = k; j + 1 < l.length && q < 100; j++) { var x = l[j + 1][0] - l[j][0], z = l[j + 1][1] - l[j][1], h = Math.atan2(x, z), b = h0 === null ? 0 : Math.abs(turn(h - h0)); if (b > .14) { far = Math.min(far, q); var u = b > .5 ? 6 : b > .24 ? 7.2 : 9; v = Math.min(v, Math.sqrt(u * u + 2 * 4.2 * Math.max(0, q - 4))); } h0 = h; q += Math.hypot(x, z); } return [v, Math.min(far, q)];
    }
    // Slow traffic in front is passed on the right, the way every taxi in the city does it: only where the road runs straight on for `far` metres and nothing is coming. Metres to the right of the lane.
    function past(a, l, far, dt) {
      var i = Math.min(l.length - 2, a.k), sx = l[i + 1][0] - l[i][0], sz = l[i + 1][1] - l[i][1], n = Math.hypot(sx, sz) || 1, h = Math.atan2(sx, sz), aim = 0, end = 0, slow = [], v = Math.max(9, Math.abs(T.v)), quick = Math.max(13, v), gone = a.off > .3; sx /= n; sz /= n;
      function ahead(c) { return (c.x - T.x) * sx + (c.z - T.z) * sz; } function right(c) { return (c.x - l[i][0]) * sz - (c.z - l[i][1]) * sx; }
      var all = cars.concat(trams); all.forEach(function (c) { var f = ahead(c); if (Math.cos(c.h - h) < .8 || f < -c.l / 2 - 4.2 || f > (gone ? 26 : 17) + c.l / 2 || c.v > 11 || c.stun > 0) return; var r = right(c), need = r + c.wd / 2 + 1.45; if (Math.abs(r) > 3 || need < .4 || need > 5.4) return;
        // Going past takes more road the faster the other one drives. Not enough of it left: stay behind, or fall in behind again.
        var e = f + c.l / 2 + 7; if (far < (gone && f < c.l / 2 + 3 ? e + 4 : e * quick / Math.max(3, quick - c.v) + 6)) return; slow.push(c); aim = Math.max(aim, need); end = Math.max(end, e); });
      var secs = end / Math.max(4, v - 6); if (Math.cos(T.h - h) < .9) aim = 0;
      if (aim && all.some(function (o) { if (slow.indexOf(o) >= 0) return false; var f = ahead(o), k = Math.cos(o.h - h), a = Math.abs(k); if (f < -6 || Math.abs(right(o) - aim) > (o.wd * a + o.l * (1 - a)) / 2 + 1.05) return false; return f < (k > .5 ? end + 6 : k < -.5 ? end + secs * (o.v + 2) : end + 4) * (gone ? .7 : 1); })) aim = 0;
      if (aim) for (var d = 3; d < end; d += 2.5) if (!free(T.x + sx * d + sz * (aim - right(T)), T.z + sz * d - sx * (aim - right(T)), 1)) { aim = 0; break; }
      var most = Math.min(3.4, Math.abs(T.v) * .30) * dt; a.off = (a.off || 0) + cl(aim - (a.off || 0), -most, most); return a.off;
    }
    // How far the taxi can follow its line, `side` metres to the right of it, before it touches somebody, and who that is.
    // Whoever is crossing, or coming the other way, counts where they will be by the time the taxi gets there, not where they are now.
    function open(list, l, k, side) {
      var i = Math.min(l.length - 2, k), sx, sz, n, near = list.filter(function (c) { return Math.hypot(c.x - T.x, c.z - T.z) < 23 + c.l / 2; }).map(function (c) { return [c, Math.sin(c.h), Math.cos(c.h), c.l / 2 - c.wd / 2, c.wd * .48 + WIDE + .16]; }), pace = Math.max(4, Math.abs(T.v)); if (!near.length) return [99];
      function leg() { sx = l[i + 1][0] - l[i][0]; sz = l[i + 1][1] - l[i][1]; n = Math.hypot(sx, sz) || .01; sx /= n; sz /= n; } leg();
      var u = (T.x - l[i][0]) * sx + (T.z - l[i][1]) * sz + HULL[0], r0 = (T.x - l[i][0]) * sz - (T.z - l[i][1]) * sx;
      for (var d = 0; d < 22; d += .8, u += .8) {
        while (u > n && i + 2 < l.length) { u -= n; i++; leg(); } var r = mix(r0, side, Math.min(1, d / 8)), x = l[i][0] + sx * u + sz * r, z = l[i][1] + sz * u - sx * r;
        for (var j = 0; j < near.length; j++) {
          var c = near[j], o = c[0], crossing = o.track && o.v > 1 && c[1] * sx + c[2] * sz < .75, a = crossing ? Math.floor(d / pace * 2) : 0;
          for (var e = 0; e < (crossing ? 2 : 1); e++) { var q = crossing ? soon(o, a + e) : o, qs = crossing ? q.s : c[1], qk = crossing ? q.k : c[2], dx = x - q.x, dz = z - q.z, f = dx * qs + dz * qk; if (Math.hypot(f - cl(f, -c[3], c[3]), dx * qk - dz * qs) < c[4]) return [d, o]; }
        }
      }
      return [99];
    }
    // Rolling on at walking pace with the wheel held so (-1 to 1): how many metres before the taxi touches a parked car, a post or a wall. Looks six metres ahead.
    function creep(wheel) {
      var x = T.x, z = T.z, h = T.h, st = T.steer, near = parked.filter(function (c) { return Math.hypot(c.x - x, c.z - z) < 11; });
      for (var d = 0; d < 6; d += .3) {
        st += (wheel * .6 - st) * .45; h += .3 / BASE * Math.tan(st); x += Math.sin(h) * .3; z += Math.cos(h) * .3;
        for (var j = 0; j < 3; j++) { var hx = x + Math.sin(h) * HULL[j], hz = z + Math.cos(h) * HULL[j]; if (!free(hx, hz, WIDE) || near.some(function (c) { var s = Math.sin(c.h), k = Math.cos(c.h), dx = hx - c.x, dz = hz - c.z, f = dx * s + dz * k, e = c.l / 2 - c.wd * .45; return Math.hypot(f - cl(f, -e, e), dx * k - dz * s) < c.wd / 2 + WIDE + .05; })) return d; }
      }
      return 99;
    }
    // Where a car will be so many half seconds from now if it keeps going as it is. Worked out once a frame.
    function soon(c, n) {
      if (c.soonAt !== W.t) { c.soonAt = W.t; c.soon = []; } if (c.soon[n]) return c.soon[n];
      var g = c.kind === 'tram' ? 3.9 : c.l * .30, s = c.s + c.v * n * .5; c.track.at(s + g, A); c.track.at(s - g, B); var h = Math.atan2(A[0] - B[0], A[1] - B[1]), o = c.out || 0;
      return c.soon[n] = { x: (A[0] + B[0]) / 2 + c.ox + Math.cos(h) * o, z: (A[1] + B[1]) / 2 + c.oz - Math.sin(h) * o, s: Math.sin(h), k: Math.cos(h) };
    }
    // The few metres of road the taxi needs next: along its line, or all round it while it turns on the spot.
    function ahead(l, k, round) {
      var o = [], s = Math.sin(T.h), c = Math.cos(T.h); for (var i = k, d = 0; i + 1 < l.length && d < 9; i++) { var n = Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]); for (var u = 0; u < n && d < 9; u += 1.8, d += 1.8) { var x = mix(l[i][0], l[i + 1][0], u / n), z = mix(l[i][1], l[i + 1][1], u / n); if ((x - T.x) * s + (z - T.z) * c > 0 || round) o.push([x, z]); } }
      if (round) [[2.6, 0], [-2.6, 0], [0, 2.4], [0, -2.4], [2, 2], [2, -2]].forEach(function (e) { o.push([T.x + s * e[0] + c * e[1], T.z + c * e[0] - s * e[1]]); }); return o;
    }
    function pilot(dt) {
      var a = W.auto, l = a.line, p = along(l, a.k, T.x, T.z), I = { gas: 0, brake: 0, turn: 0, hand: false, boost: false }, end = Math.hypot(a.x - T.x, a.z - T.z), short = (a.x - T.x) * l.end[0] + (a.z - T.z) * l.end[1]; a.k = p[0]; if (end < 1.6 || a.k >= l.length - 3 && end < 9 && short < 1 + T.v * T.v / 24) { if (Math.abs(T.v) < .6) { W.auto = null; emit('there', a); return I; } I.brake = 1; return I; }
      if (p[1] > 14 && !a.back) { l = plot(a); a.best = 1e9; }
      // Held up for half a second, the taxi is let through. If it still gets no nearer, it slips past the cars around it rather than keep anybody waiting.
      a.wait = cl((a.wait || 0) + (Math.abs(T.v) < 2.6 ? dt : -dt * .5), 0, 2); a.claim = a.wait > .5 ? ahead(l, a.k, a.way) : null;
      var rest = (l.length - 1 - a.k) * 3.5; if (!(rest > a.best - 3)) { a.best = rest; a.idle = 0; } else a.idle = (a.idle || 0) + dt * (a.way ? .5 : 1); if (a.idle > 4.4 && Math.abs(T.v) < 2.4) { a.idle = 0; W.slip = 3; }
      // It aims a little way ahead on its line, and at the end of it a little beyond, so that it stops along the kerb and not across it.
      var far = 4.2 + Math.abs(T.v) * .52, i = a.k, d = 0; while (i + 1 < l.length && d < far) { d += Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]); i++; } var over = i === l.length - 1 ? Math.max(0, far - d) : 0, bends = curve(l, a.k), by1 = past(a, l, bends[1], dt), near = skirt(), side = near[1] + by1, gx = l[i][0] + l.end[0] * over + Math.cos(T.h) * side, gz = l[i][1] + l.end[1] * over - Math.sin(T.h) * side, ang = turn(Math.atan2(gx - T.x, gz - T.z) - T.h), dist = Math.max(2, Math.hypot(gx - T.x, gz - T.z)), steer = Math.atan(2 * BASE * Math.sin(ang) / dist);
      // Facing the wrong way: turn on the spot, forwards and backwards, as a driver does in a lane. Once it is backing it backs far enough to be worth it.
      if (Math.abs(ang) > (a.way ? a.rev && a.gone < 2.4 ? .2 : .8 : 1.05)) {
        if (!a.way) { a.way = Math.abs(ang) > 2 ? roomy(1) >= roomy(-1) - 2 ? 1 : -1 : Math.sign(ang); a.rev = 0; } steer = a.way * .7;
        if (Math.abs(T.v) < 4.6) { if (!a.rev && (!clear(1, .5 + Math.abs(T.v) * .45) || edge(1, 2.5 + Math.abs(T.v) * .22))) { a.rev = 1; a.gone = 0; } else if (a.rev && ((a.gone += Math.abs(T.v) * dt) > 4.4 || !clear(-1, .45 + Math.abs(T.v) * .4) || a.gone > .8 && edge(-1, 2.3))) a.rev = 0; if (a.rev) { if (T.v > .3) { I.brake = 1; I.turn = 0; return I; } I.brake = T.v > -2.4 ? .7 : 0; I.turn = -a.way; return I; } if (T.v < -.3) { I.gas = 1; I.turn = 0; return I; } }
      } else a.way = a.rev = 0; var lock = lockAt(T.v); I.turn = cl(steer / lock * 1.15, -1, 1);
      var left = end + Math.max(0, (l.length - 1 - a.k) * 3.4 - end) * .5, want = Math.min(bends[0], Math.sqrt(2 * 6 * Math.max(.2, left - .8)), Math.abs(ang) > .8 ? 3.4 : Math.abs(ang) > .5 ? 5.2 : Math.abs(ang) > .32 ? 7.2 : 99);
      var on = l[Math.min(l.length - 1, a.k + 1)], was = l[Math.max(0, Math.min(l.length - 1, a.k + 1) - 1)], skew = Math.abs(turn(Math.atan2(on[0] - was[0], on[1] - was[1]) - T.h)); if (skew > .4) want = Math.min(want, 5.4);
      var road = W.slip > 0 || a.way ? [99] : open(cars.concat(trams), l, a.k, side), gap = a.way ? 99 : skew > .3 ? open(parked, l, a.k, side)[0] : near[0], block;
      // Close to a parked car, the wheel is turned as far as it takes to squeeze by.
      if (gap < 5 && Math.abs(T.v) < 6) { var best = creep(I.turn), as = I.turn; if (best < 6) [1, -1, .5, -.5].forEach(function (w) { var m = creep(w) - Math.abs(w - as) * .3; if (m > best) { best = m; I.turn = w; } }); gap = best > 6 ? 99 : best + 1.2; want = Math.min(want, 4.4); if (best < 1 && Math.abs(T.v) < .7) a.stuck += 1; }
      block = Math.min(road[0], gap); a.horn = Math.max(0, (a.horn || 0) - dt); if (block < 21) want = Math.min(want, Math.max(0, (block - 1.2) * .87));
      if (Math.abs(T.v) < .5) a.stuck += dt * (want > 1 || gap < 4 ? 1 : .8); else { a.stuck = Math.max(0, a.stuck - dt); if (T.v > 7) a.tries = 0; }
      // Somebody in the way: a blast on the horn. Two noses against each other: the taxi backs off and lets the other one out.
      if (a.stuck > .7 && road[1] && !a.horn) { a.horn = 5; emit('horn', { x: T.x, z: T.z, kind: 'me' }); }
      if (a.stuck > 1.4 && (!road[1] || gap < road[0] || road[0] < 1.6 && reach(road[1]) < 1.8)) { a.stuck = 0; a.back = 1.2; a.tries = (a.tries || 0) + 1; if (a.tries > 2) W.ghost = 3; } if (a.back > 0) { a.back -= dt; I.brake = 1; I.turn = -Math.sign(ang || 1) * .9; return I; }
      var dv = want - T.v; if (dv > .2) I.gas = cl(dv * .5, .12, .95); else if (dv < -.8) I.brake = cl(-dv * .16, .1, 1); return I;
    }

    /* ---------- passengers ---------- */
    // met: which of the five in RIDERS have had their ride. The rest come in order, but a new evening should open with a short ride,
    // so whoever comes back after the big wheel meets Mr Dutta first: the studio is at the end of this very street.
    var met = (opt.met || []).slice(), todo = RIDERS.map(function (R, i) { return i; }).filter(function (i) { return met.indexOf(i) < 0; }), story = met.length, KERB = []; // KERB: spots on the pavement where somebody can stand and wave
    if (story && todo[0] > 1 && todo.indexOf(4) > 0) todo.unshift(todo.splice(todo.indexOf(4), 1)[0]);
    P.roads.forEach(function (q) { if (q.id === 'lane' || q.id === 'strand') return; for (var u = q.from + 22; u < q.to - 18; u += 9) [-1, 1].forEach(function (s) { var x = q.v ? q.at + s * (q.hw + .75) : u, z = q.v ? u : q.at + s * (q.hw + .75); if (x > -118 && P.nodes.every(function (n) { return Math.hypot(n.x - x, n.z - z) > 17; }) && free(x, z, .5) && height(x, z) > 0 && P.cars.every(function (c) { return Math.hypot(c.x - x, c.z - z) > 4.2; })) KERB.push({ x: x, z: z, h: Math.atan2(q.v ? -s : 0, q.v ? 0 : -s) }); }); });
    // Where a taxi going past makes a picture, which way it has to be heading, and how far up to tip the camera: the wheel, Howrah Bridge and the two ends of Park Street behind it.
    var SIGHTS = [[-74, -45, -Math.PI / 2, .16], [-104, 78.7, Math.PI / 2, .13], [40, -78.1, -Math.PI / 2, .16], [98, -71.9, Math.PI / 2, .13]];
    W.fare = null; W.waiting = []; W.leaving = []; T.door = T.want = T.load = 0;
    var STEP = [-1.36, -.76], SEAT = [-.30, -.80, .61];   // where they stand to get in and where they sit, in the taxi's own axes: x to the right, z forward
    function by(x, z) { var s = Math.sin(T.h), c = Math.cos(T.h); return [T.x + c * x + s * z, T.z - s * x + c * z]; }
    function ease(a, b, v) { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
    function wait(R, k) { var q = person(R.kind, k.x, k.z, k.h); q.y = height(k.x, k.z); q.size = R.size || 1; q.look = R.look || 0; ['a', 'b', 'c', 'd'].forEach(function (n) { q[n] = R[n] || q[n]; }); q.who = R.who; q.ask = R.ask; q.bye = R.bye; q.say = R.say; q.to = R.to; q.kerb = k; q.wave = 1; q.kit = R.kit; q.story = !!R.key; q.i = R.i; W.waiting.push(q); return q; }
    function places(x, z, lo, hi) { return KERB.filter(function (k) { var d = Math.hypot(k.x - x, k.z - z); return d > lo && d < hi && W.waiting.every(function (w) { return Math.hypot(w.x - k.x, w.z - k.z) > 20; }); }); }
    function other(k, short) { for (var n = 0; n < 40; n++) { var R = Object.assign({}, FEAST[P.party] && rand() < .5 ? pick(FEAST[P.party]) : pick(MORE)); if (!W.waiting.some(function (w) { return w.who === R.who; }) && !(W.fare && W.fare.who === R.who) && R.who !== W.lastWho) break; } var far = Object.keys(SPOTS).filter(function (s) { var d = Math.hypot(SPOTS[s].x - k.x, SPOTS[s].z - k.z); return d > 90 && !(short && d > 170); }); R.to = pick(far); return R; }
    // Keeps four people waiting about the city, one of them the next in the story. At the very start that one stands by the taxi.
    function call(first) {
      if (first) { var d = by(-2.05, -1.25), R0 = todo.length ? Object.assign({ key: 1, i: todo[0] }, RIDERS[todo[0]]) : other({ x: T.x, z: T.z }, true); wait(R0, { x: d[0], z: d[1], h: T.h + .9 }).still = true; }
      while (W.waiting.length < 4) { var led = W.waiting.some(function (w) { return w.story; }) || W.fare && W.fare.story, R, k; if (!led && todo.length) { R = Object.assign({ key: 1, i: todo[0] }, RIDERS[todo[0]]); var ahead = places(T.x, T.z, 30, 110); k = ahead.length ? pick(ahead) : pick(KERB); } else { var ks = places(T.x, T.z, 45, 400); if (!ks.length) return; k = pick(ks); R = other(k); } wait(R, k); }
    }
    // The next passenger does not wait to be found: they come over to the taxi. close: they are nearly there already.
    W.come = function (close) {
      if (W.fare) return W.fare; if (!W.waiting.length) call(); var f = W.next(); if (!f) return null; W.waiting.splice(W.waiting.indexOf(f), 1);
      if (Math.hypot(f.x - T.x, f.z - T.z) > 11) { var best = null, D = by(STEP[0], STEP[1]); (close ? [4.5, 3, 2] : [9, 7.5, 6, 4.5, 3, 2]).some(function (r) { return [-1.9, -2.3, -1.5, -2.7, -1.1].some(function (a) { var x = STEP[0] + Math.sin(a) * r, z = STEP[1] + Math.cos(a) * r, p = by(x, z), ok = x < -1.2; for (var t = 0; ok && t < 1; t += .34 / r) { var u = D[0] + (p[0] - D[0]) * t, v = D[1] + (p[1] - D[1]) * t; ok = free(u, v, .24) && !parked.concat(cars).some(function (c) { return Math.hypot(c.x - u, c.z - v) < c.l * .5 + .3; }); } if (ok) best = p; return ok; }); }); best = best || by(STEP[0] - .8, STEP[1]); f.x = best[0]; f.z = best[1]; f.y = height(f.x, f.z); }
      board(f); if (!close) f.ran = true; return f;
    };
    // Puts the taxi in the lane by a place, pointing the way a ride to somewhere else begins.
    W.face = function (x, z, to) { var l = route(x, z, to.x, to.z), a = l[0], b = l[Math.min(3, l.length - 1)]; W.put(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])); };
    // Whoever was half in or half out goes back to the pavement.
    W.clear = function () { var f = W.fare; if (!f || f.state === 'ride') return; f.sit = f.lean = 0; if (f.state === 'board') { f.state = ''; f.y = height(f.x, f.z); W.waiting.push(f); } W.fare = null; T.door = T.want = T.load = 0; W.hold = false; call(); };
    // Who that will be, without sending for them yet: the next of the story, or whoever is nearest, but nobody who wants to go where the taxi already is.
    W.next = function () {
      function going(q) { var s = SPOTS[q.to]; return Math.hypot(s.x - T.x, s.z - T.z) > 45; } var l = W.waiting.slice().sort(function (a, b) { return Math.hypot(a.x - T.x, a.z - T.z) - Math.hypot(b.x - T.x, b.z - T.z); }), told = l.filter(function (q) { return q.story; });
      return told.filter(going)[0] || !W.fare && l.filter(going)[0] || told[0] || !W.fare && l[0] || null;
    };
    function board(f) { W.fare = f; f.state = 'board'; f.t = f.in = 0; f.still = false; f.sit = f.lean = 0; W.hail = null; emit('stop', f); }
    // 0 standing by the open door, 1 sitting on the back seat.
    function pose(f, k) { var e = ease(0, 1, k), p = by(mix(STEP[0], SEAT[0], e), mix(STEP[1], SEAT[1], e)); f.x = p[0]; f.z = p[1]; f.y = mix(height(p[0], p[1]), T.y + SEAT[2] - .86 * f.size, ease(.22, .85, k)); f.sit = ease(.30, 1, k); f.lean = Math.sin(Math.PI * Math.min(1, k * 1.04)) * .78; f.h = T.h + Math.PI / 2 * (1 - ease(.35, 1, k)); f.up = f.go = 0; }
    function fares(dt) {
      var f = W.fare, D = by(STEP[0], STEP[1]), here = f && f.state;
      W.waiting.forEach(function (q) { q.phase += dt * 5; q.up = q.still ? 0 : .55 + .45 * Math.sin(q.phase * .5); if (!q.still) q.h += turn(Math.atan2(T.x - q.x, T.z - q.z) - q.h) * Math.min(1, dt * 3); });
      if (!f) { var best = null; W.waiting.forEach(function (q) { var d = Math.hypot(q.x - T.x, q.z - T.z); if (d < 7.5 && !q.still && (!best || d < best.d)) best = { q: q, d: d }; }); W.hail = best ? best.q : null; if (best && Math.abs(T.v) < 1.4) { W.waiting.splice(W.waiting.indexOf(best.q), 1); board(best.q); } }
      else if (here === 'board') {
        f.t += dt; f.up = 0; if (!f.in) {
          var dx = D[0] - f.x, dz = D[1] - f.z, d = Math.hypot(dx, dz) || .001; if (Math.abs(T.v) > 3.5) { f.state = ''; f.kerb = { x: f.x, z: f.z }; W.fare = null; T.want = 0; W.waiting.push(f); return; }
          f.go = d > .2 ? 1 : .3; f.phase += dt * 8.4; f.h += turn(Math.atan2(dx, dz) - f.h) * Math.min(1, dt * 9); var k = Math.min(1, dt * 3.1 / d); f.x += dx * k; f.z += dz * k; f.y = height(f.x, f.z); if (d < 1.7 && !T.want) { T.want = 1; emit('latch', f); } if (d < .10 && T.door > .55 || f.t > 9) f.in = .001;
        } else { f.in += dt / .86; pose(f, f.in); T.load = ease(.35, .8, f.in); if (f.in > .82 && T.want) T.want = 0; if (f.in >= 1 && T.door < .04) { f.sit = f.lean = 0; f.state = 'ride'; f.t = 0; f.spot = SPOTS[f.to]; f.line = wayTo(f.spot); f.k = 0; f.far = f.line.len; f.meter = 30; f.from = W.dist; f.now = f.ask; f.nowT = -4; f.said = []; f.shot = 0; f.say = (f.say || []).map(function (n, i, l) { return n.length > 2 && !f.line.some(function (p) { return Math.hypot(n[0] - p[0], n[1] - p[1]) < n[2]; }) ? n[4] === 0 ? null : [(i + 1) / (l.length + 1), n[4] || n[3]] : n; }).filter(Boolean); emit('ride', f); } }
      } else if (here === 'ride') {
        f.t += dt; f.meter = 30 + Math.floor((W.dist - f.from) * .16) + Math.floor(f.t * .5); var p = along(f.line, f.k, T.x, T.z); f.k = p[0]; if (p[1] > 16 && (f.again = (f.again || 0) + dt) > .6) { f.again = 0; f.line = wayTo(f.spot); f.k = 0; }
        f.left = (f.line.length - 1 - f.k) * 3.6; f.say.forEach(function (n, i) { if (f.said[i] || f.t - f.nowT < 4.2 || !(n.length > 2 ? Math.hypot(n[0] - T.x, n[1] - T.z) < n[2] : f.t > 3 && f.left < f.far * (1 - n[0]))) return; f.said[i] = true; f.now = n.length > 2 ? n[3] : n[1]; f.nowT = f.t; emit('says', f); });
        // Driving itself past something worth a picture, once a ride.
        if (!f.shot && W.auto && T.v > 6) SIGHTS.forEach(function (q) { if (!f.shot && Math.hypot(q[0] - T.x, q[1] - T.z) < 5 && Math.cos(T.h - q[2]) > .94) { f.shot = 1; emit('sight', q); } });
        // Nobody gets out on a pavement or inside a shop: it has to be the road, or the fair's own lane.
        var come = there(f.spot.x, f.spot.z, f.spot.r, f.spot.door) && Math.abs(T.v) < 1.6; W.kerbed = come && height(T.x, T.z) > 0 && !height(f.spot.x, f.spot.z); if (come && !W.kerbed) { var par = f.far / 9 + 9, tip = f.t < par ? 40 : f.t < par * 1.6 ? 20 : 0; f.pay = Math.round((30 + f.far * .22) / 5) * 5; f.tip = tip; f.state = 'off'; f.in = 1; W.auto = null; T.want = 1; if (f.story) { met.push(f.i); todo = todo.filter(function (i) { return i !== f.i; }); story = met.length; } W.story = story; W.lastWho = f.who; emit('paid', f); }
      } else if (here === 'off') {
        if (T.door > .5 && f.in > 0) { f.in = Math.max(0, f.in - dt / .74); pose(f, f.in); T.load = ease(.35, .8, f.in); if (!f.in) T.want = 0; } else if (f.in > 0) pose(f, 1);
        if (!f.in && T.door < .5) { f.sit = f.lean = 0; f.state = 'gone'; f.off = 0; f.go = 1; f.leave = 7; f.dir = T.h - Math.PI / 2 - .5; W.leaving.push(f); W.fare = null; call(); }
      }
      // The door swings on its own hinge, and shuts harder than it opens.
      var was = T.door; T.door = cl(was + cl(T.want - was, -dt * 5.2, dt * 3.6), 0, 1); if (was > 0 && !T.door) { T.vy -= .28; T.vr += .22; emit('slam', { x: T.x, z: T.z }); } if (!W.fare) T.load += (0 - T.load) * Math.min(1, dt * 5);
      W.hold = !!(W.fare && (W.fare.in > 0 && W.fare.state !== 'ride'));
      W.leaving = W.leaving.filter(function (q) { q.leave -= dt; q.phase += dt * 6; q.up = q.leave > 5.4 ? Math.min(1, (q.leave - 5.4) * 2) : 0; var x = q.x + Math.sin(q.dir) * 1.3 * dt, z = q.z + Math.cos(q.dir) * 1.3 * dt; if (q.leave > 5.8) q.go = 0; else if (free(x, z, .3)) { q.x = x; q.z = z; q.go = 1; } else { q.dir += dt * 3; } q.h += turn((q.leave > 5.4 ? Math.atan2(T.x - q.x, T.z - q.z) : q.dir) - q.h) * Math.min(1, dt * 7); q.y = height(q.x, q.z); return q.leave > 0; });
    }

    /* ---------- coins in the street ---------- */
    var coins = [], id = 0; P.roads.forEach(function (q) { if (q.id === 'lane') return; q.stops.forEach(function (n, i) { var m = q.stops[i + 1]; if (!m) return; var a = q.v ? n.z : n.x, b = q.v ? m.z : m.x, L = b - a; if (L < 40) return; var s = (id % 2 ? 1 : -1) * (q.v ? -1 : 1), o = q.hw * .46 * s, at = a + L * (.34 + .3 * rand()); for (var j = 0; j < 5; j++) coins.push({ i: id++, x: q.v ? q.at + o : at + j * 3.2, z: q.v ? at + j * 3.2 : q.at + o, got: 0 }); }); });
    coins = coins.filter(function (c) { return Math.hypot(c.x - P.title.x + 11.3, c.z - P.title.z - 2.5) > 7; });   // none under the taxi before you have set off
    function collect() { for (var i = 0; i < coins.length; i++) { var c = coins[i]; if (c.got) continue; var dx = c.x - T.x, dz = c.z - T.z; if (dx * dx + dz * dz < 5.4) { c.got = W.t || .01; emit('coin', c); } } }

    /* ---------- a hand on the wheel ---------- */
    // Which way the nearest street runs, whichever of its two ways is closer to h.
    function street(h) { var e = onto(T.x, T.z).e, a = e.road.v ? 0 : Math.PI / 2; return Math.abs(turn(a - h)) < Math.PI / 2 ? a : a + Math.PI; }
    function helped(I, dt) {
      var o = W.out; if (o) {
        o.t += dt; var d = turn(o.to - T.h); if (o.t < 1.5 && Math.abs(d) > .16 && (o.bold || o.t < .35 || clear(-1, .7)) || o.t < .5) return { gas: 0, brake: .85, turn: cl(-d * 1.8, -1, 1), hand: false, boost: false };
        if (o.t < 2.7 && Math.abs(d) > .10 && (I.gas || I.brake)) { if (T.v < -.6) return { gas: 1, brake: 0, turn: 0 }; return { gas: .7, brake: 0, turn: cl(d * 1.9, -1, 1), hand: false, boost: false }; } W.out = null;
      }
      // With the wheel let go the taxi lines itself up with the street, the way a car does on a cambered road.
      if (Math.abs(I.turn) < .06 && !I.hand && T.v > 3 && !grass(T.x, T.z)) { d = turn(street(T.h) - T.h); if (Math.abs(d) < .45) { var k = {}; Object.keys(I).forEach(function (n) { k[n] = I[n]; }); k.turn = cl(d * 1.3, -.34, .34); return k; } } return I;
    }

    /* ---------- one tick ---------- */
    var spare = 0, idle = { gas: 0, brake: 0, turn: 0 };
    W.step = function (dt, I) { stood = Math.abs(T.v) < 1 ? stood + dt : 0;
      dt = Math.min(dt, .1); I = I || idle; if (W.hold) { I = { gas: 0, brake: T.v > .15 ? 1 : 0, turn: 0, hand: true }; } else if (W.auto) { if (I.gas || I.brake || Math.abs(I.turn) > .3 || I.hand) { if (I.gas || I.brake || I.hand || (W.auto.grab = (W.auto.grab || 0) + dt) > .12) { W.auto = null; emit('mine'); } } else { W.auto.grab = 0; I = pilot(dt); } } else I = helped(I, dt);
      spare += dt; var n = 0; while (spare >= 1 / 120 && n++ < 14) {
        spare -= 1 / 120; W.t += 1 / 120; step(I, 1 / 120); for (var j = 0; j < 3; j++) { var ox = Math.sin(T.h) * HULL[j], oz = Math.cos(T.h) * HULL[j], l = solids(T.x + ox, T.z + oz); for (var i = 0; i < l.length; i++) { if (W.ghost > 0 && l[i].t !== 1 && l[i].t !== 4) continue; var h = hit(l[i], T.x + ox, T.z + oz, WIDE); if (h) crash(shove(ox, oz, h, 1), l[i].t === 1 ? 'wall' : l[i].t === 2 ? 'post' : l[i].t === 3 ? 'stall' : 'edge', T.x + ox, T.z + oz); } }
        if (!(n & 1)) continue; if (!(W.slip > 0)) { cars.forEach(function (c) { meet(c, true); }); trams.forEach(function (c) { meet(c, true); }); } parked.forEach(function (c) { meet(c, false); });
      } if (n >= 14) spare = 0;
      // Up against a shop: after a second the taxi backs out by itself and points its nose along the street. If something is behind it too, it slips out.
      W.slip = W.auto ? Math.max(0, (W.slip || 0) - dt) : 0; W.ghost = Math.max(0, (W.ghost || 0) - dt); if ((I.gas > .2 || I.brake > .2) && Math.abs(T.v) < .5 && !W.hold && !W.out) { W.wedge = (W.wedge || 0) + dt; if (W.wedge > .9) { W.wedge = 0; if (I.gas > .2) { W.out = { t: 0, to: street(T.h), bold: !clear(-1, 1.2) }; if (W.out.bold) W.ghost = 2.4; emit('stuck', T); } else W.ghost = 2.2; } } else W.wedge = Math.max(0, (W.wedge || 0) - dt * .5);
      // Cars also watch for trams and for parked cars that have been pushed into the road.
      var loose = parked.filter(function (c) { return !c.still || c.moved; }); parked.forEach(function (c) { if (!c.still) c.moved = true; settle(c, dt); }); cars.forEach(function (c) { c.see = 99; trams.forEach(function (o) { c.see = Math.min(c.see, room(c, o, o.l)); }); loose.forEach(function (o) { c.see = Math.min(c.see, room(c, o, o.l)); }); drive(c, dt); }); trams.forEach(function (c) { c.see = 99; if (!c.lead) cars.forEach(function (o) { if (o.track !== c.track) c.see = Math.min(c.see, room(c, o, o.l)); }); drive(c, dt); });
      for (var q = 0; q < folk.length; q++) walk(folk[q], dt); roll(dt); fares(dt); collect(); W.shake = Math.max(0, W.shake - dt * 1.7);
      var near = null; PLACES.forEach(function (p) { if (there(p.at[0], p.at[1], p.r, p.door) && Math.abs(T.v) < 9) near = p; }); if (near !== W.near) { W.near = near; emit('near', near); }
    };
    W.go = go; W.quiet = quiet; W.stop = function () { W.auto = null; }; W.route = route; W.along = along; W.call = call; W.free = free; W.height = height; W.grass = grass; W.solids = solids; W.hit = hit; W.cars = cars; W.trams = trams; W.parked = parked; W.folk = folk; W.ball = ball; W.coins = coins; W.kerb = KERB; W.story = story; W.met = met;
    W.put = function (x, z, h) { T.x = x; T.z = z; T.h = h; T.v = T.s = T.w = T.steer = 0; T.y = height(x, z); T.vy = T.pitch = T.roll = T.vp = T.vr = 0; W.auto = null; };
    T.y = height(T.x, T.z); call(true); return W;
  }
  root.Sim = { create: create, KINDS: KINDS, RIDERS: RIDERS, MORE: MORE, FEAST: FEAST, turn: turn };
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Sim;
