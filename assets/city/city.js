/* The site: a small Kolkata at night that you drive a taxi around. Places in it open the games.
   Hand-written WebGL 2, no libraries. Shapes come from kit.js; menus and frames are in ../hub.js.
   World units are metres: x east, y up, z north. The camera always looks north and down.
   The picture is drawn in this order: the city upside down, the wet ground laid over it part see-through, then the city. */
window.KLCity = (function () {
  'use strict';
  const K = window.KLKit, Mesh = K.Mesh, HUES = K.HUES;
  const QUARTERS = [[1, .78, .16], [.86, .84, .80], [.26, .38, 1], [.10, .80, .42]];   // Hue Drift's wheel: yellow, white, blue, green
  const AMBER = [1, 0.6, 0.26], WARM = [1, 0.74, 0.4];

  /* ---------- the plan ---------- */
  // Streets: avenues run north at an x, roads run east at a z.
  const AV = [-48, 12, 66, 116], RD = [-80, -24, 34, 84], HALF = 6.5, WALL = 9.4;
  const EAST = 116, WEST = -48, SOUTH = -80, NORTH = 84, BRIDGE = { z: 34, x0: -140, x1: -57 };
  const PLACES = [
    { id: 'last-fare', x: 66, z: -50, name: 'Last Fare', bn: 'শেষ ভাড়া', at: [66, 17, -46] },
    { id: 'hue-drift', x: -18, z: -80, name: 'Hue Drift', bn: 'রঙের চাকা', at: [-18, 33, -58] },
    { id: 'arrow-bay', x: -48, z: -26, name: 'Arrow Bay', bn: 'ঘাট', at: [-68, 9, -26] },
    { id: 'kites', x: 39, z: 34, name: 'Bhokatta!', bn: 'ভোকাট্টা', at: [39, 22, 52] },
    { id: 'studio', x: 91, z: -24, name: 'The studio', bn: 'কাইট ল্যাব', at: [91, 15, -12] }
  ];
  // Things the taxi cannot drive through: [x0, z0, x1, z1].
  const SOLID = [];
  function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ---------- the city as triangles ---------- */
  function build() {
    const m = new Mesh(), rand = rng(41), R = (a, b) => a + (b - a) * rand(), P = l => l[Math.floor(rand() * l.length)];
    const pools = [];   // light on the ground: x, z, radius, colour, strength
    const bridge = new Mesh(), memo = new Mesh(), wheel = new Mesh(), extra = new Mesh();
    const BRICK = [[.72, .60, .46], [.70, .44, .38], [.62, .62, .60], [.74, .66, .50], [.42, .55, .52], [.66, .52, .42], [.55, .40, .50]];
    const pool = (x, z, r, c, k) => pools.push([x, z, r, c, k]);

    const line = (g, a, b, n, sag, kinds, r) => { for (let i = 0; i <= n; i++) { const t = i / n, s = 4 * t * (1 - t) * sag; g.bulb(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - s, a[2] + (b[2] - a[2]) * t, r || .34, HUES[kinds[i % kinds.length]], 1.7, .1 + .8 * ((i * 7 % 11) / 11)); } };
    // A house: walls with lit windows, roof, parapet, a water tank.
    function house(x0, z0, x1, z1, h, opt) {
      opt = opt || {}; const base = opt.base || P(BRICK), seed = rand(), off = Math.floor(R(0, 14)) * 2.7;
      const wall = (a, b, n, l) => m.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], n, base, 3, [[off, 0], [off + l, 0], [off + l, h], [off, h]], seed);
      wall([x0, z0], [x1, z0], [0, 0, -1], x1 - x0); wall([x1, z1], [x0, z1], [0, 0, 1], x1 - x0); wall([x0, z1], [x0, z0], [-1, 0, 0], z1 - z0); wall([x1, z0], [x1, z1], [1, 0, 0], z1 - z0);
      m.quad([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0, 1, 0], P([[.42, .34, .30], [.36, .36, .38], [.46, .32, .26], [.34, .38, .34]]), 14);
      const t = .35, p = base.map(v => v * .8);
      m.box(x0 - .15, x1 + .15, h, h + .7, z0 - .15, z0 + t, p); m.box(x0 - .15, x1 + .15, h, h + .7, z1 - t, z1 + .15, p); m.box(x0 - .15, x0 + t, h, h + .7, z0, z1, p); m.box(x1 - t, x1 + .15, h, h + .7, z0, z1, p);
      m.box(x0 - .25, x1 + .25, 3.9, 4.2, z0 - .3, z0, p);
      // Life on the roof: tank, stair house, washing, plants, a string of bulbs.
      const mx = () => R(x0 + 2.2, x1 - 2.2), mz = () => R(z0 + 2.5, z1 - 1.8);
      if (!opt.bare) {
        const cx = mx(), cz = mz();
        if (rand() < .6) { m.lathe(cx, cz, [[1, h], [1, h + 1.7], [.8, h + 2], [0, h + 2.1]], 10, P([[.12, .13, .15], [.12, .13, .15], [.15, .3, .5]]), 0); }
        const sx = Math.max(x0 + 1.8, Math.min(x1 - 1.8, cx + (cx > (x0 + x1) / 2 ? -5 : 5))); m.box(sx - 1.5, sx + 1.5, h, h + 2.4, z1 - 3.4, z1 - .6, p); m.quad([sx - .5, h + .1, z1 - 3.45], [sx + .5, h + .1, z1 - 3.45], [sx + .5, h + 1.9, z1 - 3.45], [sx - .5, h + 1.9, z1 - 3.45], [0, 0, -1], rand() < .5 ? [.75, .52, .25] : [.10, .24, .20], rand() < .5 ? 4 : 0); m.bulb(sx, h + 2.2, z1 - 3.7, 1.7, WARM, .9);
      }
      if (rand() < .55) { const lz = mz(), n = Math.floor((x1 - x0 - 3) / 1.25), c = [[.75, .22, .28], [.9, .8, .5], [.25, .45, .75], [.85, .85, .8], [.2, .55, .42], [.9, .5, .2]]; m.bar([x0 + 1, h + 2, lz], [x1 - 1, h + 2, lz], .02, [.6, .6, .6]); for (let i = 0; i < n; i++) if (rand() < .72) { const a = x0 + 1.4 + i * 1.25, l = R(.8, 1.5); m.quad([a, h + 2 - l, lz - .25], [a + .95, h + 2 - l, lz - .25], [a + .95, h + 2, lz], [a, h + 2, lz], [0, .4, -1], P(c), 0); } }
      for (let i = 0; i < 3; i++) if (rand() < .5) { const a = mx(), b = R(z0 + .9, z0 + 1.6); m.box(a - .35, a + .35, h, h + .5, b - .35, b + .35, [.55, .25, .15]); m.lathe(a, b, [[.2, h + .5], [.6, h + 1.1], [.1, h + 1.6]], 6, [.16, .38, .16], 0); }
      if (rand() < .22) { const k = Math.floor(rand() * 4); line(m, [x0 + .3, h + 2.2, z0 + .3], [x1 - .3, h + 2.2, z0 + .3], 12, .8, [k, (k + 1) % 4], .3); }
      return seed;
    }
    // Shop signs on a south wall, and an upright one sticking out.
    function signs(x0, x1, z, up) {
      let x = x0 + .8;
      while (x < x1 - 5) { const w = R(5, 6.8), i = 8 + Math.floor(rand() * 6), h = w / 4; if (x + w > x1 - .4) break; m.quad([x, 4.25, z - .35], [x + w, 4.25, z - .35], [x + w, 4.25 + h, z - .2], [x, 4.25 + h, z - .2], [0, .2, -1], [1, 1, 1], 2, K.signUV(i), rand() * .9); m.bulb(x + w / 2, 4.9, z - 1, 3.6, K.SIGNC[i], .20, -1); pool(x + w / 2, z - 3.4, 6, K.SIGNC[i], .34); x += w + R(.5, 3); }
      if (up) { const i = Math.floor(rand() * 8), a = R(x0 + 1, x1 - 3); m.quad([a, 5.8, z - .5], [a + 1.8, 5.8, z - .5], [a + 1.8, 11.2, z - .5], [a, 11.2, z - .5], [0, 0, -1], [1, 1, 1], 2, K.signUV(i), rand()); m.box(a - .06, a + 1.86, 5.7, 11.3, z - .46, z - .1, [.1, .1, .12]); m.bulb(a + .9, 8.5, z - 1.1, 4.6, K.SIGNC[i], .22, -1); pool(a + .9, z - 3.6, 7, K.SIGNC[i], .36); }
    }
    function awnings(x0, x1, z) { for (let x = x0 + .6; x < x1 - 4; x += R(5, 9)) if (rand() < .7) { const w = Math.min(x1 - x, R(3.4, 5)), c = P([[.75, .16, .2], [.9, .65, .15], [.1, .45, .32], [.15, .3, .62]]); m.quad([x, 3.7, z], [x + w, 3.7, z], [x + w, 3, z - 1.9], [x, 3, z - 1.9], [0, .9, -.4], c, 0); pool(x + w / 2, z - 1.6, 4.5, WARM, .55); } }
    /* A block of houses. The row on its south edge faces the road below it, so it stands tall with signs;
       the row on its north edge stays low, so it never hides the road behind it. */
    function block(x0, z0, x1, z1, o) {
      o = o || {}; SOLID.push([x0, z0, x1, z1]);
      const d = Math.min(13, (z1 - z0) / 2);
      if (!o.noFront) for (let x = x0; x < x1 - 1;) { let w = Math.min(x1 - x, P([11, 13.5, 16])); if (x1 - x - w < 7) w = x1 - x; house(x, z0, x + w - .3, z0 + d - .3, R(o.lo || 9, o.hi || 15)); signs(x, x + w - .3, z0, rand() < .75); awnings(x, x + w - .3, z0); x += w; }
      for (let z = z0 + d; z < z1 - 3; z += 11) { const e = Math.min(z1, z + 11), last = z + 11 >= z1 - 3; for (let x = x0; x < x1 - 1;) { let w = Math.min(x1 - x, P([10, 13, 15])); if (x1 - x - w < 6) w = x1 - x; if (last || rand() < .85) house(x, z, x + w - .3, (last ? z1 : e) - .3, last ? R(4.5, 6.2) : R(6, 10)); x += w; } }
    }
    function tree(x, z, h, r) {
      const br = [.14, .11, .09]; m.bar([x, 0, z], [x + R(-.4, .4), h * .7, z + R(-.4, .4)], .2, br);
      for (let i = 0; i < 20; i++) {
        const a = R(0, 6.28), q = Math.sqrt(rand()) * r, cy = h + R(-.25, .5) * r * (1.2 - q / r * .6), cx = x + Math.cos(a) * q, cz = z + Math.sin(a) * q, sz = R(1.2, 2.1), t = R(-.5, .5), tx = Math.cos(t) * sz, tz = Math.sin(t) * sz, u = rand(), v = rand(), k = .32, n = [(cx - x) / r, (cy - h) / r + .4, (cz - z) / r];
        // Leaf cards lean back towards the camera. Colour carries the corner, for the cut-out edge.
        const A = [cx - tx, cy - sz * .5, cz - tz - sz * .5], B = [cx + tx, cy - sz * .5, cz + tz - sz * .5], C = [cx + tx, cy + sz * .5, cz + tz + sz * .5], D = [cx - tx, cy + sz * .5, cz - tz + sz * .5];
        [[A, 0, 0], [B, 1, 0], [C, 1, 1], [A, 0, 0], [C, 1, 1], [D, 0, 1]].forEach(e => m.vert(e[0], [u + e[1] * k, v + e[2] * k], n, [e[1], e[2], 1], 6, 0));
      }
    }
    // Calcutta's three-armed lamp.
    function lamp(x, z, c) {
      const iron = [.20, .32, .55]; m.bar([x, 0, z], [x, 6.4, z], .07, iron); m.box(x - .18, x + .18, 0, .9, z - .18, z + .18, iron); m.bar([x - .7, 5.8, z], [x + .7, 5.8, z], .04, iron);
      [[-.7, 6.3], [.7, 6.3], [0, 6.8]].forEach(b => { m.box(x + b[0] - .15, x + b[0] + .15, b[1] - .17, b[1] + .17, z - .15, z + .15, c, 4); m.bulb(x + b[0], b[1], z, 1.5, c, .9); });
      pool(x, z, 17, c, .95);
    }
    function star(x, y, z, r, c) { for (let i = 0; i < 10; i++) { const a = i * .6283 + 1.5708, b = (i + 1) * .6283 + 1.5708, p = i % 2 ? r * .42 : r, q = i % 2 ? r : r * .42; for (let k = 0; k < 3; k++) { const t = k / 3; m.bulb(x + Math.cos(a) * p * (1 - t) + Math.cos(b) * q * t, y + Math.sin(a) * p * (1 - t) + Math.sin(b) * q * t, z, .3, c, 1.8, .3); } } }

    // Lamps along every street, on the pavements.
    for (const z of RD) for (let x = WEST + 15; x < EAST + 6; x += 24) if (!AV.some(a => Math.abs(a - x) < 9)) { lamp(x, z + 7.9, AMBER); if (z > SOUTH) lamp(x + 12 > EAST ? x : AV.some(a => Math.abs(a - x - 12) < 9) ? x : x + 12, z - 7.9, AMBER); }
    for (const x of AV) for (let z = SOUTH + 16; z < NORTH; z += 22) if (!RD.some(r => Math.abs(r - z) < 9)) { lamp(x + 7.9, z, AMBER); if (x > WEST) lamp(x - 7.9, z + 6, AMBER); }

    // Blocks of houses.
    const W = WALL;
    block(12 + W, -80 + W, 66 - W, -24 - W, { lo: 10, hi: 16 });
    block(66 + W, -80 + W, 116 - W, -24 - W, { lo: 9, hi: 14 });
    block(12 + W, -24 + W, 66 - W, 34 - W, { lo: 8, hi: 13 });
    block(66 + W, 34 + W, 116 - W, 84 - W, { lo: 9, hi: 14 });
    block(-48 + W, 34 + W, 12 - W, 84 - W, { lo: 9, hi: 14 });
    // The studio's block: one house at the front is ours.
    SOLID.push([66 + W, -24 + W, 116 - W, 34 - W]);
    house(75.4, -14.6, 83, -4, 10); signs(75.4, 83, -14.6, true); house(99, -14.6, 106.6, -4, 11); signs(99, 106.6, -14.6, true);
    house(83.4, -14.6, 98.6, -3, 9.4, { base: [.42, .20, .24], bare: true });
    for (let z = -3; z < 20; z += 10) for (let x = 75.4; x < 105; x += 15.6) house(x, z, x + 15.2, z + 9.6, z > 14 ? 5.4 : R(6, 9));
    // Its kite, built from bulbs on the roof.
    { const kx = 91, ky = 14.6, kz = -13.4, pts = [[0, 4.2], [3.6, .4], [0, -3.6], [-3.6, .4], [0, 4.2]]; for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) { const t = i / 9; m.bulb(kx + pts[s][0] * (1 - t) + pts[s + 1][0] * t, ky + pts[s][1] * (1 - t) + pts[s + 1][1] * t, kz, .42, HUES[s], 1.9, .25); } for (let i = 0; i < 12; i++) { m.bulb(kx, ky + 4.2 - i * .65, kz, .3, WARM, 1.4); if (i < 11) m.bulb(kx - 3.3 + i * .66, ky + .4 + Math.sin(i / 10 * 3.14) * 1.2, kz, .3, WARM, 1.4); } m.bar([kx, 9.4, kz + .2], [kx, 18.8, kz + .2], .07, [.2, .2, .22]); pool(kx, -18, 13, [1, .55, .75], .55); }

    // The kite house: a long low roof with people's lights on it. Its kites are drawn live.
    SOLID.push([12 + W, 34 + W, 66 - W, 84 - W]);
    house(21.4, 43.4, 34, 56, 12); signs(21.4, 34, 43.4, true); house(45, 43.4, 56.6, 56, 11); signs(45, 56.6, 43.4, true); house(34.3, 43.4, 44.7, 58, 8, { base: [.70, .44, .38], bare: true }); signs(34.3, 44.7, 43.4); line(m, [34.5, 9.6, 43.6], [44.5, 9.6, 43.6], 18, .9, [1, 0, 1, 2]);
    for (let x = 21.4; x < 56; x += 11.8) { house(x, 58.5, x + 11.4, 68, R(6, 9)); house(x, 68.4, x + 11.4, 74.4, 5); }

    // Outer rows: the city goes on.
    for (let x = -57; x < 150; x += 14) { house(x, 93.5, x + 13.6, 106, R(9, 17)); signs(x, x + 13.6, 93.5, rand() < .7); awnings(x, x + 13.6, 93.5); house(x + 3, 108, x + 16, 120, R(12, 22)); if (rand() < .6) house(x, 122, x + 14, 136, R(14, 27)); }
    for (let z = -96; z < 94; z += 14) { house(125.5, z, 138, z + 13.6, R(7, 11)); house(139, z, 152, z + 13.6, R(8, 16)); }
    for (let x = -57; x < 124; x += 14) { house(x, -101, x + 13.6, -89.5, R(3.4, 4.2), { bare: true }); }

    // The Maidan.
    m.quad([-48 + 8.6, .06, -80 + 8.6], [12 - 8.6, .06, -80 + 8.6], [12 - 8.6, .06, 34 - 8.6], [-48 + 8.6, .06, 34 - 8.6], [0, 1, 0], [.13, .26, .14], 12);
    SOLID.push([-48 + 9, -80 + 9, 12 - 9, 34 - 9]);
    for (let z = -64; z < 24; z += 8.5) { tree(-36 + R(-1, 1), z + R(-2, 2), R(5, 7), R(2.6, 3.6)); tree(.5 + R(-1, 1), z + R(-2, 2), R(5, 7), R(2.6, 3.6)); }
    for (let x = -29; x < -4; x += 8) tree(x, 21 + R(-1, 1), R(5, 6.5), R(2.6, 3.4));
    for (let i = 0; i < 7; i++) { const x = -31 + i * 4.4, z = -31 + (i % 2) * 2; m.box(x - .8, x + .8, .1, 1.2, z - .7, z + .7, P([[.8, .2, .25], [.15, .4, .7], [.9, .65, .2]])); m.bar([x, 1.2, z], [x, 2.6, z], .04, [.5, .5, .5]); m.lathe(x, z, [[1.7, 2.5], [0, 3.1]], 8, P([[.85, .2, .28], [.95, .7, .2]]), 0); m.bulb(x, 2.2, z - .4, 1.7, WARM, 1); pool(x, z - 1, 5, WARM, .5); }
    // The Memorial, two fifths of its size, lit when enough stars are won.
    { const s = .40, src = K.memorial(); for (let i = 0; i < src.v.length; i += 13) { memo.v.push(src.v[i] * s - 18, src.v[i + 1] * s + .1, src.v[i + 2] * s + 3); for (let j = 3; j < 13; j++) memo.v.push(src.v[i + j]); } for (let i = 0; i < src.glow.length; i += 8) memo.glow.push(src.glow[i] * s - 18, src.glow[i + 1] * s, src.glow[i + 2] * s + 3, 1.6, src.glow[i + 4], src.glow[i + 5], src.glow[i + 6], src.glow[i + 7]); }

    // The fairground wheel: Hue Drift's ring. It turns, so it has its own mesh around its own middle.
    { const c = [.75, .76, .8]; [-1, 1].forEach(s => { m.bar([-18 + s * 7, 0, -57.4], [-18, 16, -56], .28, c); m.bar([-18 + s * 7, 0, -52.6], [-18, 16, -54], .28, c); }); m.bar([-18, 16, -57], [-18, 16, -53], .4, c); m.box(-27, -9, 0, .8, -59, -51, [.45, .18, .24]);
      for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832, b = (i + 1) / 48 * 6.2832, h = QUARTERS[Math.floor(i / 12)]; for (const r of [13, 11.2]) { wheel.bar([Math.cos(a) * r, Math.sin(a) * r, -.8], [Math.cos(b) * r, Math.sin(b) * r, -.8], r > 12 ? .34 : .16, h.map(v => v * v * .8), 4); } wheel.bulb(Math.cos(a) * 13, Math.sin(a) * 13, -1.2, .8, h.map(v => v * v), 1); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; wheel.bar([0, 0, -.6], [Math.cos(a) * 13, Math.sin(a) * 13, -.6], .09, [.6, .6, .66]); for (let k = 3; k < 11; k += 2) wheel.bulb(Math.cos(a) * k, Math.sin(a) * k, -.9, .4, QUARTERS[Math.floor(i / 3)].map(v => v * v), 1.1, .4); }
      [0, 1, 2, 3].forEach(i => pool(-18 + (i - 1.5) * 7, -62 + (i % 2) * 6, 13, HUES[i], .6)); }

    // The river, the ghat steps and Arrow Bay's pier.
    m.quad([-240, -1.2, -140], [-58, -1.2, -140], [-58, -1.2, 180], [-240, -1.2, 180], [0, 1, 0], [.1, .1, .1], 11);
    m.box(-59, -57, -1.2, .5, -140, 27, [.45, .42, .40]); m.box(-59, -57, -1.2, .5, 41, 140, [.45, .42, .40]);
    for (let i = 0; i < 4; i++) m.box(-59 - i * 1.2, -57.8 - i * 1.2, -1.4, .1 - i * .32, -38, -14, [.50, .38, .34]);
    { const wood = [.62, .40, .22]; for (let x = -80; x < -62; x += 1.05) m.box(x, x + .95, .1, .4, -33, -19, x % 2 ? wood : wood.map(v => v * .88)); for (let x = -79.5; x < -62; x += 5.6) [-32.6, -19.4].forEach(z => { m.box(x - .3, x + .3, -1.4, 1.2, z - .3, z + .3, [.35, .22, .12]); m.bulb(x, 1.6, z, 1.2, WARM, 1.1); });
      const PAINT = [[.93, .30, .26], [.98, .74, .20], [.22, .50, .92], [.20, .72, .45]]; for (let i = 0; i < 12; i++) { const x = -77.5 + (i % 4) * 3.6, z = -30 + Math.floor(i / 4) * 3.9, c = PAINT[(i * 7 + 2) % 4], d = i % 4; if (i === 5) continue; m.box(x - 1.3, x + 1.3, .4, 2.6, z - 1.3, z + 1.3, c);
        // The arrow on each crate's lid.
        const rot = (a, b) => d === 0 ? [a, b] : d === 1 ? [b, -a] : d === 2 ? [-a, -b] : [-b, a], q = (a, b) => { const r = rot(a, b); return [x + r[0], 2.64, z + r[1]]; }, w = [1, .97, .9], up = [0, 1, 0]; m.tri(q(0, .95), q(.8, .1), q(-.8, .1), [0, 0], [0, 0], [0, 0], up, up, up, w, 13); m.quad(q(-.28, .12), q(.28, .12), q(.28, -.9), q(-.28, -.9), up, w, 13); }
      pool(-71, -26, 17, WARM, .8);
      // The barge that carries them off.
      m.box(-100, -85, -1.2, .1, -29, -23, [.16, .24, .30]); m.box(-100, -85, .1, .5, -29, -28.6, [.9, .35, .22]); m.box(-100, -85, .1, .5, -23.4, -23, [.9, .35, .22]); m.box(-99.4, -96.6, .1, 3, -28, -24, [.85, .82, .74]); m.bulb(-98, 3.6, -26, 1.6, HUES[0], 1.4); }
    // Country boats with lanterns, and the far bank.
    for (let i = 0; i < 9; i++) { const x = R(-125, -72), z = R(-90, 90); if (Math.abs(z - 34) < 12 || (z > -40 && z < -12)) continue; m.box(x - 3.4, x + 3.4, -1.1, -.5, z - .8, z + .8, [.25, .16, .10]); m.lathe(x, z, [[1.3, -.5], [1.1, .7], [0, 1]], 8, [.45, .34, .20], 0); m.bulb(x + 2.6, .6, z, 1.5, WARM, 1.3); }
    for (let z = -130; z < 150; z += 13) { if (Math.abs(z + 6 - 34) < 14) continue; house(-172, z, -156, z + 12, R(5, 12)); m.bulb(-155, 3, z + 5, 2, AMBER, 1.1); }

    // Howrah Bridge: two towers, a lattice, and lights that wait for stars.
    { const st = [.62, .64, .70], z0 = 34 - 8, z1 = 34 + 8, T = [-78, -122], span = x => { const a = Math.min(Math.abs(x - T[0]), Math.abs(x - T[1])), inside = x < T[0] && x > T[1]; return inside ? 9 + 19 * Math.pow(1 - Math.min(1, a / 22), 1.6) : Math.max(1, 28 - a * 1.25); };
      m.box(-160, -57, -1, -.02, z0 - .5, z1 + .5, [.2, .2, .22]);
      [z0, z1].forEach((z, side) => { for (let x = -144; x < -57; x += 5.5) { const a = span(x), b = span(x + 5.5); if (side) bridge.bar([x, 0, z], [x, a, z], .2, st, 8); bridge.bar([x, a, z], [x + 5.5, b, z], side ? .42 : .2, st, 8); bridge.bar([x, .3, z], [x + 5.5, .3, z], .3, st, 8); if (side) bridge.bar([x, ((x / 5.5) | 0) % 2 ? .3 : a, z], [x + 5.5, ((x / 5.5) | 0) % 2 ? b : .3, z], .16, st, 8); bridge.bulb(x, a, z, 1.2, side ? HUES[0] : [.6, .3, 1], 1.3); bridge.bulb(x, .8, z, .9, [.25, .45, 1], 1.2); } T.forEach(x => { bridge.bar([x, -1, z], [x, 30, z], .75, st, 8); bridge.bulb(x, 31, z, 3, HUES[0], 1.6); }); });
      T.forEach(x => { [14, 21, 28].forEach(y => bridge.bar([x, y, z0], [x, y, z1], .4, st, 8)); bridge.bar([x, 14, z0], [x, 21, z1], .2, st, 8); bridge.bar([x, 21, z0], [x, 14, z1], .2, st, 8); }); }

    // Last Fare's gate of lights over the avenue, after Chandannagar's festival panels.
    m.quad([66 - 8.8, 0, -46], [66 + 8.8, 0, -46], [66 + 8.8, 12.6, -46], [66 - 8.8, 12.6, -46], [0, 0, -1], [1, 1, 1], 7, [[-10.4, 0], [10.4, 0], [10.4, 14.4], [-10.4, 14.4]]); [-1, 1].forEach(s => m.box(66 + s * 7.7 - .7, 66 + s * 7.7 + .7, 0, 9, -45.8, -45.2, [.08, .08, .10]));
    HUES.forEach((c, i) => pool(66 + (i - 1.5) * 4.4, -51 - (i % 2) * 3, 10, c, .55));
    // Park Street's Christmas stars and strings.
    for (let x = -36; x < 112; x += 18) if (!AV.some(a => Math.abs(a - x) < 8)) { line(m, [x, 8.6, -87], [x, 8.6, -72], 20, 1.6, [[0, 1], [1, 2], [3, 1]][((x + 40) / 18 | 0) % 3]); star(x, 6.4, -80, 1.3, HUES[((x + 40) / 18 | 0) % 4]); }
    // Festival strings across the other streets, once ten stars are won.
    for (const z of [-24, 34, 84]) for (let x = -34; x < 112; x += 15) if (!AV.some(a => Math.abs(a - x) < 8)) line(extra, [x, 8.2, z - 7.4], [x, 8.2, z + 7.4], 16, 1.5, [[1, 0], [2, 1], [3, 0]][((x + 40) / 15 | 0) % 3], .4);

    // Zebra crossings and centre lines are painted by the ground shader. Bollards of light at each stop:
    return { city: m, bridge, memo, wheel, extra, pools };
  }

  /* ---------- shaders ---------- */
  const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
  const COMMON = `uniform mat4 uVP;uniform vec3 uCam;uniform float uTime,uMir;uniform sampler2D uNoise,uLight;
uniform vec4 uTaxi;uniform float uBeam;
const vec3 FOG=vec3(.030,.018,.040);
vec3 lit(vec2 p){vec3 l=texture(uLight,(p+vec2(170.,150.))/vec2(340.,300.)).rgb;return l*l*4.6;}
vec3 beam(vec3 p){vec2 f=vec2(sin(uTaxi.w),cos(uTaxi.w)),d=p.xz-uTaxi.xz;float a=dot(d,f)-1.8,s=abs(d.x*f.y-d.y*f.x);if(a<.1)return vec3(0.);float k=exp(-pow(s/(a*.30+.8),2.)*1.6)*smoothstep(.1,2.5,a)*exp(-a*.085)*exp(-max(p.y-.6,0.)*.7);return vec3(1.,.86,.60)*k*uBeam;}
vec3 haze(vec3 c,vec3 p){float d=length(p-uCam);return mix(c,FOG*1.3,1.-exp(-pow(d/250.,2.4)));}
vec3 tone(vec3 x){x*=1.12;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);return pow(x,vec3(1./2.2));}
`;
  const V_WORLD = HEAD + COMMON + `layout(location=0)in vec3 aP;layout(location=1)in vec2 aU;layout(location=2)in vec4 aN;layout(location=3)in vec4 aC;
uniform mat4 uM;out vec3 vP,vN,vC;out vec2 vU;flat out float vM,vS;
void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vN=mat3(uM)*(aN.xyz*2.-1.);vC=aC.rgb;vM=floor(aC.a*255.+.5);vS=aN.w;vU=aU;p.y*=uMir;gl_Position=uVP*p;}`;
  const F_WORLD = HEAD + COMMON + `in vec3 vP,vN,vC;in vec2 vU;flat in float vM,vS;out vec4 o;
uniform sampler2D uSigns,uPaint,uMask;uniform vec3 uTint;uniform float uPow,uCar,uLit;
` + K.GLSL + `
vec3 lamps(vec3 p,vec3 n){float up=exp(-max(p.y-5.,0.)*.16);return lit(p.xz+n.xz*2.4)*(.50+.50*abs(n.y)+.45*max(-n.z,0.))*mix(.22,1.,up);}
void main(){if(uMir<0.&&vP.y<.05)discard;vec3 n=normalize(vN),V=normalize(uCam-vP),em=vec3(0.),a=vC*vC,c;vec3 sky=vec3(.055,.045,.085)*(.55+.45*n.y);
if(vM==4.){c=a*1.75*uPow;}
else if(vM==2.){vec3 s=texture(uSigns,vU).rgb;s*=s;s*=mix(1.3,.5,smoothstep(.12,.75,dot(s,vec3(.3,.6,.1))));c=s*1.7+.004;}
else if(vM==7.){float k;c=gate(vU,k)*1.2;if(k<.5)discard;}
else if(vM==6.){float l=texture(uNoise,vU).r,e=length(vC.xy-.5)*2.;if(l<.36+.50*e*e)discard;a=mix(vec3(.02,.07,.035),vec3(.07,.17,.06),smoothstep(.47,.8,l));c=a*(sky*2.+lamps(vP,normalize(n+vec3(0.,.5,0.)))*1.5);}
else if(vM==1.){vec3 t=texture(uPaint,vU).rgb,m=texture(uMask,vU).rgb;t*=t;float lum=max(m.g,m.b);a=t*mix(uTint,vec3(1.),lum);vec3 r=reflect(-V,n);float fr=pow(1.-max(dot(n,V),0.),4.);vec3 e=lit(vP.xz+r.xz*7.)*smoothstep(-.2,.6,r.y)*(.4+.9*texture(uNoise,r.xz*.4+vP.xz*.02).r);c=a*(lamps(vP,n)*1.25+sky*2.6+.03)+e*mix(.10+.5*fr,.3+.6*fr,m.r)+t*m.g*3.2;}
else if(vM==5.){vec3 r=reflect(-V,n);c=lit(vP.xz+r.xz*6.)*a*(.5+.6*texture(uNoise,r.xz).r)+a*sky*3.;}
else if(vM==9.){float up=.35+.65*exp(-vP.y*.06);c=a*(sky*1.6+lamps(vP,n)*.4)+a*vec3(1.,.93,.80)*uPow*up*1.25*(.45+.65*max(dot(n,normalize(vec3(.4,-.1,-.8))),0.));}
else if(vM==8.){float w=.5+.5*sin(vP.x*.07-uTime*.7);vec3 k=mix(mix(vec3(.55,.10,.95),vec3(.10,.30,1.),w),vec3(1.,.22,.42),smoothstep(.6,1.,.5+.5*sin(vP.x*.05+uTime*.45)));c=a*(sky*2.2+lamps(vP,n)*.3)+a*k*uPow*(1.1*exp(-abs(vP.y-1.)*.05))*(.45+.55*abs(n.z));}
else if(vM==11.){vec2 q=vP.xz;float w=texture(uNoise,q*vec2(.020,.085)+vec2(uTime*.004,uTime*.010)).r,w2=texture(uNoise,q*vec2(.055,.21)-vec2(uTime*.006,0.)).g,s=w*.55+w2*.45;c=vec3(.006,.012,.024)+vec3(.012,.018,.038)*smoothstep(.45,.75,s);c+=vec3(1.,.62,.28)*smoothstep(.60,.78,s)*.55*(exp(-abs(vP.x+59.)*.07)*.7+exp(-abs(vP.x+156.)*.06)*.5+exp(-length(vP.xz-vec2(-72.,-26.))*.07)*.8);vec3 k=mix(vec3(.5,.1,1.),vec3(1.,.15,.35),smoothstep(-70.,-130.,vP.x));c+=k*(uLit*.8+.05)*exp(-abs(vP.z-32.)*.055)*smoothstep(.57,.78,s)*.7;}
else if(vM==12.){float g=texture(uNoise,vP.xz*.09).r;a*=.6+.8*g;float path=smoothstep(1.5,1.2,min(abs(vP.x+18.),abs(vP.z+43.)));a=mix(a,vec3(.20,.13,.09),path);c=a*(sky*2.+lit(vP.xz)*1.1);}
else if(vM==14.){vec2 q=vP.xz*.55;float j=max(smoothstep(.94,.98,fract(q.x)),smoothstep(.94,.98,fract(q.y))),g=texture(uNoise,vP.xz*.045).r,w=smoothstep(.50,.80,g);a*=(.55+.75*texture(uNoise,vP.xz*.021+.3).g)*(1.-.4*j);c=a*(sky*2.3+lamps(vP,vec3(0.,1.,0.))*.75+vec3(.05,.035,.03));c=mix(c,c*.6+vec3(.02,.018,.036),w*.5);}
else if(vM==13.){c=a*(sky*2.+lamps(vP,vec3(0.,1.,0.))*1.6+.25);}
else{if(vM==3.){a=front(vU,a,vS,n,em);em*=uLit>-1.?1.5:1.;}c=a*(sky*1.7+lamps(vP,n)+beam(vP))+em;}
c=haze(c,vP);o=vec4(tone(c),1.);}`;
  // The wet ground. Alpha is how much of the upside-down city it hides.
  const V_GROUND = HEAD + COMMON + 'layout(location=0)in vec2 aP;out vec3 vP;void main(){vP=vec3(aP.x,0.,aP.y);gl_Position=uVP*vec4(vP,1.);}';
  const F_GROUND = HEAD + COMMON + `in vec3 vP;out vec4 o;uniform vec4 uAv,uRd;uniform vec3 uStops[5];
void main(){vec2 p=vP.xz;vec4 da=abs(p.x-uAv),dr=abs(p.y-uRd);float a1=min(min(da.x,da.y),min(da.z,da.w)),r1=min(min(dr.x,dr.y),min(dr.z,dr.w));
if(p.x<-57.&&abs(p.y-34.)>8.5)discard;if(p.x<-57.){a1=99.;}bool cross_=a1<6.5&&r1<6.5;float road=min(a1,r1);
vec4 n1=texture(uNoise,p*.031),n2=texture(uNoise,p*.13),n3=texture(uNoise,p*.0117);float puddle=smoothstep(.44,.62,n3.r*.6+n1.g*.4);
vec3 a=vec3(.040,.040,.050)*(.6+.8*n2.r);float hide=mix(.93,.52,puddle);
if(road<6.5){float al=a1<r1?p.y:p.x,off=road,w=fwidth(off)+.03;if(!cross_){float other=max(a1,r1);float ln=smoothstep(.10+w,.10,abs(off-.22))*.8;ln=max(ln,smoothstep(.09+w,.09,abs(off-3.4))*step(fract(al/5.),.45)*.7);float z=step(7.6,other)*step(other,10.6)*step(.5,fract(off/1.25));ln=mix(ln,.85,z)*step(z>.5?0.:11.5,z>.5?1.:other);a=mix(a,vec3(.62,.60,.54),ln*smoothstep(.25,.6,n2.g+.2));hide=mix(hide,.96,ln*.6);}}
else{float k=road-6.5;vec2 t=p*.62;float j=max(smoothstep(.93,.98,fract(t.x)),smoothstep(.93,.98,fract(t.y)));a=vec3(.17,.14,.125)*(.6+.7*n2.r)*(1.-.45*j);hide=.95;if(k<.55){float s=a1<r1?p.y:p.x;a=mix(vec3(.05,.17,.55),vec3(.80,.82,.84),step(.5,fract(s/3.)));}}
vec3 stop=vec3(0.);for(int i=0;i<5;i++){vec2 d=p-uStops[i].xy;float r=length(d);float ph=fract(uTime*.45);float ring=smoothstep(.35,.0,abs(r-5.2))+smoothstep(.5,.0,abs(r-5.2*ph))*(1.-ph);float dash=.55+.45*step(.0,sin(atan(d.y,d.x)*10.+uTime*1.6));stop+=vec3(1.,.72,.16)*ring*mix(1.,dash,step(4.6,r))*1.5;}
vec2 tx=p-uTaxi.xz;float sh=smoothstep(2.6,.7,length(vec2(dot(tx,vec2(cos(uTaxi.w),-sin(uTaxi.w)))*1.9,dot(tx,vec2(sin(uTaxi.w),cos(uTaxi.w)))*.95)));
vec3 L=lit(p);vec3 c=a*(vec3(.05,.045,.08)+L*1.35)+beam(vP)*(a*2.6+.03)+L*puddle*.045;c*=1.-.75*sh;c+=stop;c=haze(c,vP);o=vec4(tone(c),clamp(hide+dot(stop,vec3(.3)),0.,1.));}`;
  const V_GLOW = HEAD + COMMON + `layout(location=0)in vec2 aQ;layout(location=1)in vec4 iP;layout(location=2)in vec4 iC;uniform mat4 uM;uniform vec2 uAsp;uniform float uPow;out vec2 vQ;out vec3 vC;out float vK;
void main(){vec4 w=uM*vec4(iP.xyz,1.);float y=w.y;w.y*=uMir;vec4 c=uVP*w;float r=iP.w;float big=max(r,c.w*.0045),dim=r*r/(big*big);vec2 q=aQ;if(uMir<0.)q.y*=1.9;c.xy+=q*big*uAsp;float tw=iC.a>0.&&iC.a<1.5?.6+.4*sin(uTime*(2.+iC.a*7.)+iC.a*50.):1.;c.z-=(iC.a<0.?.6:.02)*c.w*.004;
vC=iC.rgb*mix(dim,1.,.4)*tw*uPow*(uMir<0.?.42:1.)*exp(-pow(c.w/330.,3.));vK=iC.a;vQ=aQ;gl_Position=c;}`;
  const F_GLOW = HEAD + 'in vec2 vQ;in vec3 vC;in float vK;out vec4 o;void main(){float r=dot(vQ,vQ);if(r>1.)discard;float e=1.-r;float g=vK<0.?e*e*.5:e*e*e*.32+smoothstep(.12,.02,r)*1.4;o=vec4(vC*g,0.);}';
  const V_RAIN = HEAD + COMMON + 'layout(location=0)in vec2 aQ;layout(location=1)in vec4 iP;uniform vec3 uAt;out float vA;void main(){vec3 b=vec3(90.,46.,90.);vec3 q=iP.xyz*b;q.y-=uTime*(34.+10.*iP.w);q=mod(q-uAt,b)+uAt-vec3(45.,0.,30.);vec4 a=uVP*vec4(q,1.),c=uVP*vec4(q+vec3(.12,1.5,0.),1.);vec4 p=aQ.y<0.?a:c;p.x+=aQ.x*.0011*p.w;vA=.13*(.5+.5*aQ.y);gl_Position=p;}';
  const F_RAIN = HEAD + 'in float vA;out vec4 o;void main(){o=vec4(vec3(.7,.75,1.)*vA,0.);}';

  /* ---------- speed ---------- */
  // Picks the quality level (0 is best, `floor` lightest) from how long frames take; the same check as Last Fare's.
  // While frames run long it steps down, and stays at the first level that is fast enough. If none is, it returns to
  // the best level that was as fast as any: a screen shows frames only at its own beat, so one step down can save real
  // work and show no gain, and a phone saving power shows 30 frames a second whatever is drawn.
  function pacer(level, floor) {
    const p = { level, frame }; let age = 0, times = [], total = 0, tried = [], settled = 0;
    function frame(ms, limit, work) {
      age += ms; if (age < 1500) return;   // loading makes the first frames slow
      times.push(ms); total += ms; if (times.length < 50 && (total < 1200 || times.length < 12)) return;
      const kept = times.sort((a, b) => a - b).slice(0, Math.floor(times.length * .9)), mean = kept.reduce((a, b) => a + b, 0) / kept.length; times = []; total = 0;
      if (mean <= Math.max(limit, settled * 1.25)) { tried = []; return; }
      settled = 0; tried.push({ level: p.level, ms: mean, work });
      const fastest = Math.min(...tried.map(t => t.ms)), top = tried.find(t => t.ms <= fastest * 1.08);
      if (p.level < floor && work > top.work * .3) p.level++; else { p.level = top.level; settled = top.ms; tried = []; }
    }
    return p;
  }

  /* ---------- create ---------- */
  function create(canvas, signImg, on) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const progs = {};
    function link(name, v, f) { const p = gl.createProgram(), s = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, src]) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(p, x); return x; }); gl.linkProgram(p); progs[name] = { p, s, u: {} }; }
    link('world', V_WORLD, F_WORLD); link('ground', V_GROUND, F_GROUND); link('glow', V_GLOW, F_GLOW); link('rain', V_RAIN, F_RAIN);
    for (const k in progs) { const q = progs[k]; if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(k + ': ' + q.s.map(x => gl.getShaderInfoLog(x)).join('') + gl.getProgramInfoLog(q.p)); for (let i = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(q.p, i).name.replace('[0]', ''); q.u[n] = gl.getUniformLocation(q.p, n); } }

    const buf = (d, u) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, u || gl.STATIC_DRAW); return b; };
    const quad = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    function glowVao(b) { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); [1, 2].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null); return v; }
    // The city is stored in 40 m squares, so squares outside the picture are never drawn.
    function squares(m) {
      const S = 40, cells = {}, v = m.v; for (let i = 0; i < v.length; i += 39) { const k = Math.floor((v[i] + v[i + 13] + v[i + 26]) / 3 / S) + ',' + Math.floor((v[i + 2] + v[i + 15] + v[i + 28]) / 3 / S); (cells[k] = cells[k] || []).push(i); }
      const out = new Float32Array(v.length), parts = []; let o = 0;
      for (const k in cells) { const b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9], from = o / 13; for (const i of cells[k]) for (let j = 0; j < 39; j++) { const x = v[i + j], c = j % 13; out[o++] = x; if (c < 3) { b[c * 2] = Math.min(b[c * 2], x); b[c * 2 + 1] = Math.max(b[c * 2 + 1], x); } } parts.push([from, o / 13 - from, b]); }
      m.v = out; return parts;
    }
    function shows(b, mir) {   // is any of this box inside the picture?
      const out = [0, 0, 0, 0, 0]; for (let i = 0; i < 8; i++) { const x = b[i & 1], y = b[2 + (i >> 1 & 1)] * mir, z = b[4 + (i >> 2)], X = VP[0] * x + VP[4] * y + VP[8] * z + VP[12], Y = VP[1] * x + VP[5] * y + VP[9] * z + VP[13], w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; if (X < -w) out[0]++; if (X > w) out[1]++; if (Y < -w) out[2]++; if (Y > w) out[3]++; if (w < 1) out[4]++; }
      return !out.includes(8);
    }
    function upload(m) {
      const n = m.v.length / 13, ab = new ArrayBuffer(n * 28), f = new Float32Array(ab), b = new Uint8Array(ab), v = m.v;
      for (let i = 0, o = 0; i < n; i++, o += 13) { const q = i * 7, c = i * 28; for (let j = 0; j < 5; j++) f[q + j] = v[o + j]; for (let j = 0; j < 3; j++) { b[c + 20 + j] = Math.round((Math.max(-1, Math.min(1, v[o + 5 + j])) * .5 + .5) * 255); b[c + 24 + j] = Math.round(Math.min(1, v[o + 9 + j]) * 255); } b[c + 23] = Math.round(v[o + 8] * 255); b[c + 27] = v[o + 12]; }
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(ab); [[0, 3, gl.FLOAT, false, 0], [1, 2, gl.FLOAT, false, 12], [2, 4, gl.UNSIGNED_BYTE, true, 20], [3, 4, gl.UNSIGNED_BYTE, true, 24]].forEach(a => { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], a[2], a[3], 28, a[4]); }); gl.bindVertexArray(null);
      return { n, vao, gn: m.glow.length / 8, gv: m.glow.length ? glowVao(buf(new Float32Array(m.glow))) : null };
    }
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    function tex(src, rep) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (src.data && src.width && !(src instanceof HTMLElement)) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, src.width, src.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, src.data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameteri(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const w = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); return t; }
    const world = build();
    const blocks = squares(world.city), M = {}; for (const k of ['city', 'bridge', 'memo', 'wheel', 'extra']) M[k] = upload(world[k]);
    const cars = {}; for (const k of ['amby', 'hatch', 'auto', 'bus', 'tram']) cars[k] = upload(K.carMesh(k));
    const coinMesh = (() => { const m = new Mesh(); for (let j = 0; j < 16; j++) { const a = j / 16 * 6.2832, b = (j + 1) / 16 * 6.2832, A = [Math.cos(a) * .7, Math.sin(a) * .7], B = [Math.cos(b) * .7, Math.sin(b) * .7]; [-1, 1].forEach(s => m.tri([0, 0, s * .12], [A[0], A[1], s * .12], [B[0], B[1], s * .12], [0, 0], [0, 0], [0, 0], [0, 0, s], [0, 0, s], [0, 0, s], [.95, .72, .22], 4)); m.quad([A[0], A[1], -.12], [B[0], B[1], -.12], [B[0], B[1], .12], [A[0], A[1], .12], [A[0], A[1], 0], [.70, .45, .12], 4); } return upload(m); })();

    const kiteMesh = [0, 1, 2, 3].map(i => { const m = new Mesh(), a = HUES[i].map(v => v * .62), b = HUES[(i + 1) % 4].map(v => v * .62), n = [0, 0, -1], z = [0, 0], T = (p, q, r, c) => m.tri(p, q, r, z, z, z, n, n, n, c, 4); T([0, 1.9, 0], [1.75, .1, 0], [0, .1, 0], a); T([0, 1.9, 0], [0, .1, 0], [-1.75, .1, 0], b); T([1.75, .1, 0], [0, -1.8, 0], [0, .1, 0], b); T([-1.75, .1, 0], [0, .1, 0], [0, -1.8, 0], a); T([0, -1.4, 0], [.55, -2.5, 0], [-.55, -2.5, 0], b); return upload(m); });
    // Painted once: noise, car paint, and the light every lamp and sign throws on the ground.
    const noise = (() => { const S = 256, d = new Uint8Array(S * S * 4), r = rng(77); for (let c = 0; c < 4; c++) { const f = new Float32Array(S * S); let amp = 0; for (let o = 0; o < 5; o++) { const n = 8 << o, g = new Float32Array(n * n), w = Math.pow(.56, o); amp += w; for (let i = 0; i < n * n; i++) g[i] = r(); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * n, v = y / S * n, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), i1 = (i + 1) % n, j1 = (j + 1) % n; f[y * S + x] += w * ((g[j * n + i] * (1 - s) + g[j * n + i1] * s) * (1 - t) + (g[j1 * n + i] * (1 - s) + g[j1 * n + i1] * s) * t); } } for (let i = 0; i < S * S; i++) d[i * 4 + c] = Math.max(0, Math.min(255, ((f[i] / amp - .5) * 1.7 + .5) * 255)); } return tex({ data: d, width: S, height: S }, true); })();
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const paint = K.paintCars(mk), tPaint = tex(paint[0]), tMask = tex(paint[1]), tSigns = tex(signImg);
    const tLight = (() => { const c = mk(1024, 904), g = c.getContext('2d'), k = 1024 / 340; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter'; for (const [x, z, r, col, s] of world.pools) { const X = (x + 170) * k, Y = (z + 150) * k, R = r * k, G = g.createRadialGradient(X, Y, 0, X, Y, R), q = a => 'rgba(' + col.map(v => Math.round(255 * Math.sqrt(v))).join() + ',' + a * s * .62 + ')'; G.addColorStop(0, q(.8)); G.addColorStop(.25, q(.55)); G.addColorStop(.55, q(.22)); G.addColorStop(1, q(0)); g.fillStyle = G; g.fillRect(X - R, Y - R, 2 * R, 2 * R); } return tex(c); })();
    const ground = gl.createVertexArray(); gl.bindVertexArray(ground); buf(new Float32Array([-160, -150, 170, -150, -160, 150, 170, 150])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const RAIN = 700, rr = rng(5), rd = new Float32Array(RAIN * 4).map(() => rr()), rainV = gl.createVertexArray(); gl.bindVertexArray(rainV); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); buf(rd); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null);
    const DYN = 420, dyn = new Float32Array(DYN * 8), dynB = buf(dyn, gl.DYNAMIC_DRAW), dynV = glowVao(dynB); let dynN = 0;
    const glow = (x, y, z, r, c, k, tw) => { if (dynN < DYN) dyn.set([x, y, z, r, c[0] * k, c[1] * k, c[2] * k, tw || 0], dynN++ * 8); };

    /* ---------- state ---------- */
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const taxi = { x: 39, z: -80, h: 1.5708, v: 0, spin: 0 }, cam = { x: 20, z: -60, y: 50, k: 1 };
    let mode = 'title', lapse = .0167, tour = 0, t = 0, W = 0, H = 0, q = 0, route = null, wantDir = [0, 0], aim = null, near = null, stars = 0, wear = {}, last = 0, running = false, fixed = false, fire = [], sparks = [], kites = [], drawn = 0, done = null, VP = null, lights = 1;
    const powers = () => ({ bridge: stars >= 2 ? 1 : 0, memo: stars >= 4 ? 1 : 0, extra: stars >= 8 ? 1 : 0 }), pow = { bridge: 0, memo: 0, extra: 0 };
    // Coins along the streets, a new set each day.
    const coins = []; { const cr = rng(9); const add = (x, z) => { if (!PLACES.some(p => Math.hypot(p.x - x, p.z - z) < 8)) coins.push({ x, z, i: coins.length, got: false }); }; for (const z of RD) for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) add(AV[i] + 15 + k * 5.2 + cr() * 2, z + (cr() < .5 ? -2.8 : 2.8)); for (const x of AV) for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) add(x + (i % 2 ? 2.8 : -2.8), RD[i] + 16 + k * 5.5); for (let k = 0; k < 9; k++) add(-64 - k * 7, 34 + Math.sin(k) * 3); }
    // Traffic: loops around blocks, keeping left.
    const TINT = [[1, .70, .06], [.85, .87, .9], [.55, .08, .08], [.12, .25, .5], [.62, .66, .70]];
    const loops = [[12, -80, 66, -24], [66, -24, 116, 34], [12, -24, 66, 34], [-48, 34, 12, 84], [66, 34, 116, 84], [-48, -80, 116, 84], [12, 34, 66, 84], [66, -80, 116, -24]];
    const traffic = loops.map((l, i) => ({ l, s: i * 47 % 150, v: 6 + i % 3 * 1.6, kind: ['auto', 'amby', 'bus', 'hatch', 'auto', 'tram', 'amby', 'hatch'][i], tint: [1, 0, 1, 2, 1, 1, 1, 4][i], x: 0, z: 0, h: 0, hold: 0 }));
    traffic.forEach(c => { if (c.kind === 'auto' || c.kind === 'bus' || c.kind === 'tram') c.tint = [1, 1, 1]; else c.tint = TINT[c.tint]; });
    function along(c) { const [x0, z0, x1, z1] = c.l, o = 2.9, X0 = x0 + o, Z0 = z0 + o, X1 = x1 - o, Z1 = z1 - o, w = X1 - X0, h = Z1 - Z0, P = 2 * (w + h); let s = c.s % P, tx, tz, a; if (s < h) { tx = X0; tz = Z0 + s; a = 0; } else if (s < h + w) { tx = X0 + s - h; tz = Z1; a = 1.5708; } else if (s < 2 * h + w) { tx = X1; tz = Z1 - (s - h - w); a = 3.1416; } else { tx = X1 - (s - 2 * h - w); tz = Z0; a = -1.5708; } c.x = tx; c.z = tz; let d = a - c.h; while (d > 3.1416) d -= 6.2832; while (d < -3.1416) d += 6.2832; c.h += d * .12; }
    traffic.forEach(c => { along(c); });

    /* ---------- driving ---------- */
    const onBridge = (x, z) => x < -54 && Math.abs(z - 34) < 7.6;
    function push(x, z, r) {   // keep a circle out of the houses and the river
      for (const [a, b, c, d] of SOLID) { const px = Math.max(a, Math.min(c, x)), pz = Math.max(b, Math.min(d, z)), dx = x - px, dz = z - pz, l = Math.hypot(dx, dz); if (l < r) { if (l > .001) { x = px + dx / l * r; z = pz + dz / l * r; } else { const e = [[x - a, -1, 0], [c - x, 1, 0], [z - b, 0, -1], [d - z, 0, 1]].sort((m, n) => m[0] - n[0])[0]; x += e[1] * (e[0] + r); z += e[2] * (e[0] + r); } } }
      z = Math.max(-87.6, Math.min(91.6, z)); x = Math.min(123.6, x);
      if (x < -55) { if (Math.abs(z - 34) < 9 && x < -57) z = Math.max(28, Math.min(40, z)); else if (!onBridge(x, z)) x = -55; x = Math.max(-138, x); }
      return [x, z];
    }
    // Streets as a graph: crossings and places, joined along each street.
    const nodes = []; const nodeAt = (x, z) => { let i = nodes.findIndex(n => Math.hypot(n.x - x, n.z - z) < .5); if (i < 0) { i = nodes.length; nodes.push({ x, z, to: [] }); } return i; };
    function street(list) { list.sort((a, b) => a[0] - b[0] || a[1] - b[1]); for (let i = 0; i < list.length - 1; i++) { const a = nodeAt(...list[i]), b = nodeAt(...list[i + 1]); nodes[a].to.push(b); nodes[b].to.push(a); } }
    AV.forEach(x => street([...RD.map(z => [x, z]), ...PLACES.filter(p => p.x === x).map(p => [x, p.z])]));
    RD.forEach(z => street([...AV.map(x => [x, z]), ...PLACES.filter(p => p.z === z && !AV.includes(p.x)).map(p => [p.x, z]), ...(z === 34 ? [[-134, 34]] : [])]));
    function onStreet(x, z) { let best = null, bd = 1e9; AV.forEach(a => { const pz = Math.max(SOUTH, Math.min(NORTH, z)), d = Math.hypot(a - x, pz - z); if (d < bd) { bd = d; best = [a, pz]; } }); RD.forEach(r => { const px = Math.max(r === 34 ? -134 : WEST, Math.min(EAST, x)), d = Math.hypot(px - x, r - z); if (d < bd) { bd = d; best = [px, r]; } }); return best; }
    function ends(p) { const o = []; nodes.forEach((n, i) => { if ((Math.abs(n.x - p[0]) < .5 || Math.abs(n.z - p[1]) < .5) && (AV.some(a => a === n.x && Math.abs(a - p[0]) < .5) || RD.some(r => r === n.z && Math.abs(r - p[1]) < .5))) o.push([i, Math.hypot(n.x - p[0], n.z - p[1])]); }); return o; }
    function drive(x, z, then) {
      const a = onStreet(taxi.x, taxi.z), b = onStreet(x, z), S = ends(a), E = new Map(ends(b)), dist = nodes.map(() => 1e9), prev = nodes.map(() => -1), open = new Set();
      S.forEach(([i, d]) => { dist[i] = d; open.add(i); });
      while (open.size) { let i = -1; open.forEach(k => { if (i < 0 || dist[k] < dist[i]) i = k; }); open.delete(i); nodes[i].to.forEach(j => { const d = dist[i] + Math.hypot(nodes[i].x - nodes[j].x, nodes[i].z - nodes[j].z); if (d < dist[j]) { dist[j] = d; prev[j] = i; open.add(j); } }); }
      let e = -1, best = 1e9; E.forEach((d, i) => { if (dist[i] + d < best) { best = dist[i] + d; e = i; } });
      const pts = [], straight = (Math.abs(a[0] - b[0]) < .5 && AV.includes(b[0])) || (Math.abs(a[1] - b[1]) < .5 && RD.includes(b[1])); if (!straight) while (e >= 0) { pts.unshift([nodes[e].x, nodes[e].z]); e = prev[e]; } pts.push(b); route = pts; done = then || null;
    }
    function step(dt) {
      let dx = wantDir[0], dz = wantDir[1];
      if (aim) { dx = aim[0] - taxi.x; dz = aim[1] - taxi.z; const l = Math.hypot(dx, dz); if (l < 3) dx = dz = 0; else { const k = Math.min(1, l / 12); dx *= k / l; dz *= k / l; } }
      if (dx || dz) { route = null; done = null; }
      let far = 0;
      if (route) { let p = route[0]; const l = Math.hypot(p[0] - taxi.x, p[1] - taxi.z); if (l < (route.length > 1 ? 5.5 : 2.4)) { route.shift(); if (!route.length) { route = null; const f = done; done = null; if (f) f(); } p = route && route[0]; } if (p) { dx = p[0] - taxi.x; dz = p[1] - taxi.z; far = Math.hypot(dx, dz); const k = route.length > 1 ? 1 : Math.min(1, .25 + far / 14); dx *= k / far; dz *= k / far; } }
      const want = Math.hypot(dx, dz);
      if (want > .05) { let d = Math.atan2(dx, dz) - taxi.h; while (d > 3.1416) d -= 6.2832; while (d < -3.1416) d += 6.2832; const turn = Math.max(-1, Math.min(1, d * 3)); taxi.h += turn * Math.min(Math.abs(d), dt * (3.2 + 1.6 * (1 - taxi.v / 22))) / Math.max(.001, Math.abs(turn)) * Math.abs(turn); taxi.spin = turn; const top = (mode === 'title' ? 11 : 21) * Math.min(1, want) * (Math.abs(d) > .5 ? .5 : 1); taxi.v += (top - taxi.v) * dt * (top > taxi.v ? 1.7 : 4); }
      else { taxi.v *= Math.exp(-dt * 2.6); taxi.spin *= .8; }
      const nx = taxi.x + Math.sin(taxi.h) * taxi.v * dt, nz = taxi.z + Math.cos(taxi.h) * taxi.v * dt; let [px, pz] = push(nx, nz, 1.5);
      if (Math.hypot(px - nx, pz - nz) > taxi.v * dt * .5 && taxi.v > 7) { if (mode === 'drive') on('bump', taxi.v); for (let i = 0; i < 8; i++) sparks.push([px, .6, pz, (Math.random() - .5) * 9, 3 + Math.random() * 4, (Math.random() - .5) * 9, .5, 1]); taxi.v *= .45; }
      else if (Math.hypot(px - nx, pz - nz) > .01) taxi.v *= 1 - dt * 2.5;
      traffic.forEach(c => { const d = Math.hypot(c.x - px, c.z - pz), r = c.kind === 'tram' ? 5 : c.kind === 'bus' ? 4 : 2.9; if (d < r && d > .01) { px += (px - c.x) / d * (r - d); pz += (pz - c.z) / d * (r - d); if (taxi.v > 6) { if (mode === 'drive') on('bump', taxi.v); taxi.v *= .5; } } });
      [taxi.x, taxi.z] = push(px, pz, 1.5);
      if (mode === 'drive') coins.forEach(c => { if (!c.got && Math.abs(c.x - taxi.x) < 2.3 && Math.abs(c.z - taxi.z) < 2.3) { c.got = true; on('coin', c.i); for (let i = 0; i < 7; i++) sparks.push([c.x, 1.2, c.z, (Math.random() - .5) * 7, 4 + Math.random() * 4, (Math.random() - .5) * 7, .6, 1]); } });
      const p = PLACES.find(p => Math.hypot(p.x - taxi.x, p.z - taxi.z) < 7.5) || null; if (p !== near) { near = p; on('near', p); }
    }
    // Behind the title the taxi tours the places by itself.
    function cruise() { if (route || calm) return; const p = PLACES[[4, 0, 1, 2, 3][tour++ % 5]]; drive(p.x, p.z); }
    function people(dt) { traffic.forEach(c => { const ax = taxi.x - c.x, az = taxi.z - c.z, f = ax * Math.sin(c.h) + az * Math.cos(c.h), s = Math.abs(ax * Math.cos(c.h) - az * Math.sin(c.h)), stop = f > 0 && f < 9 && s < 2.6; c.hold += ((stop ? 0 : 1) - c.hold) * dt * 4; c.s += c.v * dt * c.hold; along(c); }); }

    /* ---------- drawing ---------- */
    const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const put = (x, y, z, h, s, roll) => { const c = Math.cos(h), n = Math.sin(h), k = s || 1, r = roll || 0, cr = Math.cos(r), sr = Math.sin(r); return new Float32Array([c * cr * k, sr * k, -n * cr * k, 0, -c * sr * k, cr * k, n * sr * k, 0, n * k, 0, c * k, 0, x, y, z, 1]); };
    const spinM = (x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x, y, z, 1]); };
    function view() {
      const asp = W / H, tall = asp < 1, title = mode === 'title';
      let tx, tz, y, back, fov = .40;
      if (title) { tx = taxi.x + (tall ? 0 : -13); tz = taxi.z + (tall ? -9 : -4); y = tall ? 34 : 24; back = y * 1.3; }   // the taxi drives itself, above and right of the name
      else { const lead = Math.min(1, taxi.v / 20); tx = taxi.x + Math.sin(taxi.h) * 9 * lead; tz = taxi.z + Math.cos(taxi.h) * 9 * lead + (tall ? 12 : 17); if (near) { tx += (near.at[0] - tx) * (tall ? .6 : .3); tz += (near.at[2] - taxi.z) * .1 - 5; } y = (tall ? 56 : 42) + 6 * lead; back = y * 1.12; tx = Math.max(-128, Math.min(112, tx)); }
      const f = 1 - Math.exp(-lapse * (title ? 1.6 : 4)); if (!cam.set) { cam.set = 1; cam.x = tx; cam.z = tz; cam.y = y; cam.b = back; } cam.x += (tx - cam.x) * f; cam.z += (tz - cam.z) * f; cam.y += (y - cam.y) * f * .7; cam.b += (back - cam.b) * f * .7;
      const E = [cam.x, cam.y, cam.z - cam.b], l = Math.hypot(cam.y, cam.b), F = [0, -cam.y / l, cam.b / l], U = [0, F[2], -F[1]], ty = fov * (tall ? 1.02 : 1), TX = ty * asp, n = 2, fa = 420, A = (fa + n) / (fa - n), B = -2 * fa * n / (fa - n), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], fd = -d(F, E);
      VP = new Float32Array([1 / TX, 0, 0, 0, 0, U[1] / ty, A * F[1], F[1], 0, U[2] / ty, A * F[2], F[2], -E[0] / TX, -d(U, E) / ty, A * fd + B, fd]);
      return { E, asp: [1 / TX, 1 / ty] };
    }
    const at = (x, y, z) => { const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; return [(VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w, (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w, w]; };
    function pick(cx, cy) {   // where a finger touches the ground
      const nx = cx / canvas.clientWidth * 2 - 1, ny = 1 - cy / canvas.clientHeight * 2, l = Math.hypot(cam.y, cam.b), F = [0, -cam.y / l, cam.b / l], ty = .40 * (W < H ? 1.02 : 1), dx = nx * ty * W / H, dy = F[1] + F[2] * ny * ty, dz = F[2] - F[1] * ny * ty, k = -cam.y / dy; if (k < 0) return null; return [cam.x + dx * k, cam.z - cam.b + dz * k];
    }
    function common(p, v) { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, VP); gl.uniform3fv(p.u.uCam, v.E); gl.uniform1f(p.u.uTime, t); gl.uniform4f(p.u.uTaxi, taxi.x, 0, taxi.z, taxi.h); if (p.u.uBeam) gl.uniform1f(p.u.uBeam, 1.7); }
    function mesh(p, m, mat, power) { gl.uniformMatrix4fv(p.u.uM, false, mat); gl.uniform1f(p.u.uPow, power); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); }
    const near2 = (x, z) => Math.abs(x - cam.x) < 80 && z > cam.z - 45 && z < cam.z + 110;
    function solids(p, mir) {
      gl.uniform1f(p.u.uMir, mir); gl.uniform1f(p.u.uCar, 0); gl.uniform3f(p.u.uTint, 1, 1, 1);
      gl.uniformMatrix4fv(p.u.uM, false, I); gl.uniform1f(p.u.uPow, 1); gl.bindVertexArray(M.city.vao); for (const b of blocks) if (shows(b[2], mir)) { gl.drawArrays(gl.TRIANGLES, b[0], b[1]); drawn += b[1]; } mesh(p, M.bridge, I, pow.bridge); mesh(p, M.memo, I, pow.memo); mesh(p, M.wheel, spinM(-18, 16, -55, calm ? .3 : t * .16), 1);
      traffic.forEach(c => { if (!near2(c.x, c.z)) return; gl.uniform3fv(p.u.uTint, c.tint); mesh(p, cars[c.kind], put(c.x, 0, c.z, c.h, c.kind === 'tram' ? .9 : 1.12), 1); });
      gl.uniform3fv(p.u.uTint, wear.gold ? [1, .56, .10] : [1, .70, .06]); mesh(p, cars.amby, put(taxi.x, 0, taxi.z, taxi.h, 1.3, -taxi.spin * Math.min(.05, taxi.v * .004)), 1);
      kites.forEach(k => mesh(p, kiteMesh[k[4]], put(k[0], k[1], k[2], Math.sin(k[3]) * .4, k[5], Math.cos(k[3] * .8) * .35), 1));
      if (mir > 0) coins.forEach(c => { if (!c.got && near2(c.x, c.z)) mesh(p, coinMesh, put(c.x, 1.3 + (calm ? 0 : Math.sin(t * 3 + c.i) * .15), c.z, calm ? .4 : t * 2.4 + c.i * .5), 1); });
    }
    function glows(p, mir) { gl.uniform1f(p.u.uMir, mir); const g = (m, mat, k) => { if (!m.gn || k < .02) return; gl.uniformMatrix4fv(p.u.uM, false, mat); gl.uniform1f(p.u.uPow, k); gl.bindVertexArray(m.gv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m.gn); }; g(M.city, I, 1); g(M.bridge, I, pow.bridge); g(M.memo, I, pow.memo); g(M.extra, I, pow.extra); g(M.wheel, spinM(-18, 16, -55, calm ? .3 : t * .16), 1); gl.uniformMatrix4fv(p.u.uM, false, I); gl.uniform1f(p.u.uPow, 1); gl.bindVertexArray(dynV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, dynN); }
    function movingLights() {
      dynN = 0;
      const lampsOf = (x, z, h, k, l, w) => { const f = [Math.sin(h), Math.cos(h)], r = [f[1], -f[0]]; [-1, 1].forEach(s => { glow(x + f[0] * l + r[0] * w * s, .85, z + f[1] * l + r[1] * w * s, 1.5 * k, [1, .92, .72], 1); glow(x - f[0] * l + r[0] * w * s, .9, z - f[1] * l + r[1] * w * s, 1.2 * k, [1, .1, .12], 1.2); }); };
      lampsOf(taxi.x, taxi.z, taxi.h, 1, 2.9, .82); glow(taxi.x, 2.6, taxi.z, 1.9, [1, .8, .35], .7);
      traffic.forEach(c => { if (near2(c.x, c.z)) { const D = K.CARS[c.kind]; lampsOf(c.x, c.z, c.h, .9, D.l / 2 * 1.08, D.w / 2 * .8); } });
      coins.forEach(c => { if (!c.got && near2(c.x, c.z)) glow(c.x, 1.3, c.z, 2.1, [1, .74, .22], .34, -1); });
      if (wear.lights) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, f = [Math.sin(taxi.h), Math.cos(taxi.h)], u = Math.cos(a) * 1, v = Math.sin(a) * 2.6; glow(taxi.x + f[1] * u + f[0] * v, 1.5, taxi.z - f[0] * u + f[1] * v, .42, HUES[(i + (t * 4 | 0)) % 4], 1.8); }
      // Kites over the kite house, and the one you can tie to the taxi. Dots of light mark their strings.
      kites = []; const a0 = calm ? 1 : t;
      if (near2(39, 50)) for (let i = 0; i < 4; i++) { const a = a0 * .55 + i * 1.9; kites.push([28 + i * 7.4 + Math.sin(a) * 4, 19 + (i % 2) * 4 + Math.sin(a * 1.7) * 1.6, 52 + i * 2, a * 1.3, i, 1.25, 31 + i * 5, 9, 50]); }
      if (wear.kite) { const f = [Math.sin(taxi.h), Math.cos(taxi.h)], w = Math.sin(a0 * 1.6) * 1.4, b = 4.5 + taxi.v * .22; kites.push([taxi.x - f[0] * b + f[1] * w, 6.4 + taxi.v * .1 + Math.sin(a0 * 2.3) * .5, taxi.z - f[1] * b - f[0] * w, a0 * 1.6, 0, 1, taxi.x - f[0] * 2.6, 1.6, taxi.z - f[1] * 2.6]); }
      kites.forEach(k => { for (let i = 1; i < 12; i++) { const u = i / 12; glow(k[0] * (1 - u) + k[6] * u, (k[1] - 1.8) * (1 - u) + k[7] * u - Math.sin(u * 3.14) * .8, k[2] * (1 - u) + k[8] * u, .14, [1, .95, .8], .8); } });
      sparks = sparks.filter(s => (s[6] -= .016) > 0); sparks.forEach(s => { s[0] += s[3] * .016; s[1] += s[4] * .016; s[2] += s[5] * .016; s[4] -= .3; glow(s[0], Math.max(.1, s[1]), s[2], .5, s[8] || [1, .75, .25], 2 * Math.min(1, s[6] * 2)); });
      if (stars >= 12 && !calm && Math.random() < .035) { const x = cam.x + (Math.random() - .5) * 90, z = cam.z + 50 + Math.random() * 30, c = HUES[Math.random() * 4 | 0], y = 30 + Math.random() * 12; for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, b = Math.acos(2 * Math.random() - 1), v = 11; sparks.push([x, y, z, Math.sin(b) * Math.cos(a) * v, Math.cos(b) * v + 3, Math.sin(b) * Math.sin(a) * v, 1.3, 1, c]); } }
      gl.bindBuffer(gl.ARRAY_BUFFER, dynB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn.subarray(0, dynN * 8));
    }
    // Pixels drawn for each screen pixel, by quality level. Phones have dense screens held close, so they never go below 1.5: reflections and rain go first.
    const touch = matchMedia('(pointer: coarse)').matches, LV = touch ? [2.5, 2.2, 2, 1.75, 1.5] : [2, 1.6, 1.3, 1, .85];
    const work = () => LV[q] * LV[q] * (q < 3 ? 1.7 : 1);
    function size() { const s = Math.min(LV[q], Math.max(.6, Math.min(devicePixelRatio || 1, LV[q])), Math.sqrt(3.2e6 / Math.max(1, canvas.clientWidth * canvas.clientHeight))), w = Math.max(1, Math.round(canvas.clientWidth * s)), h = Math.max(1, Math.round(canvas.clientHeight * s)); if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; } }
    function draw() {
      size(); drawn = 0; const v = view(), P = powers(); for (const k in pow) pow[k] += (P[k] - pow[k]) * (calm ? 1 : .02); movingLights();
      gl.viewport(0, 0, W, H); gl.clearColor(.045, .035, .06, 1); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      [noise, tLight, tSigns, tPaint, tMask].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
      const w = progs.world, g = progs.ground, s = progs.glow, texs = p => { gl.uniform1i(p.u.uNoise, 0); gl.uniform1i(p.u.uLight, 1); if (p.u.uSigns) { gl.uniform1i(p.u.uSigns, 2); gl.uniform1i(p.u.uPaint, 3); gl.uniform1i(p.u.uMask, 4); } };
      const add = () => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); };
      common(w, v); texs(w); gl.uniform1f(w.u.uLit, pow.bridge);
      if (q < 3) solids(w, -1);
      common(s, v); gl.uniform2fv(s.u.uAsp, v.asp); add(); glows(s, -1);
      common(g, v); texs(g); gl.uniform4fv(g.u.uAv, AV); gl.uniform4fv(g.u.uRd, RD); gl.uniform3fv(g.u.uStops, PLACES.flatMap(p => [p.x, p.z, 0])); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(ground); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); common(w, v); solids(w, 1);
      common(s, v); add(); glows(s, 1);
      if (!calm && q < 3) { const r = progs.rain; common(r, v); gl.uniform3f(r.u.uAt, cam.x, 0, cam.z); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(rainV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, RAIN); }
      gl.bindVertexArray(null); gl.depthMask(true);
    }
    function frame(now) {
      if (!running) return; requestAnimationFrame(frame); const ms = now - last; last = now; const dt = Math.max(0, Math.min(.05, ms / 1000));
      if (!fixed && ms > 0 && ms < 1000) { pace.level = q; pace.frame(ms, 22, work()); q = pace.level; }
      t += dt; lapse = dt; if (mode === 'title') cruise(); if (!calm || mode === 'drive') { for (let k = dt; k > 0; k -= .0167) step(Math.min(.0167, k)); } people(dt); draw(); on('frame', dt);
    }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; on('lost'); });
    q = touch ? 1 : 0; const pace = pacer(q, 4);
    return {
      PLACES, taxi, coins, cam, at, pick, drive,
      start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }, stop() { running = false; }, draw,
      mode(m) { mode = m; if (m === 'drive') { route = null; if (near) on('near', near); } }, steer(x, z) { wantDir = [x, z]; }, aim(p) { aim = p; }, stars(n) { stars = n; }, wear(o) { wear = o; },
      get near() { return near; }, get load() { return [drawn, M.city.n]; }, get busy() { return !!route; }, quality(n) { if (n != null) { q = n; fixed = true; } return q; }, tick(s) { Object.assign(pow, powers()); for (let i = 0; i < s * 60; i++) { t += .0167; lapse = .0167; if (mode === 'title') cruise(); step(.0167); people(.0167); view(); } }
    };
  }
  return { create, PLACES };
})();
