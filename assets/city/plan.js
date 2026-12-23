/* Where everything is: streets, blocks, buildings, shops, signs, lamps and the
   places you can drive to. Metres, seen from above: x runs east, z runs north,
   headings turn clockwise from north. Nothing here draws or touches the page,
   so the same file runs in the page, in the builder's worker and in Node. */
(function (root) {
  'use strict';

  function rng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ---------- the picture sheet ----------
     Every sign, poster and piece of ironwork, by name: [x, y, w, h] on a
     2048 px sheet. _art/atlas.html draws the sheet from this same table. */
  var SHEET = { size: 2048, at: {} };
  function grid(name, n, x, y, w, h, cols) { for (var i = 0; i < n; i++) SHEET.at[name + i] = [x + (i % cols) * w, y + Math.floor(i / cols) * h, w, h]; }
  grid('b', 20, 0, 0, 512, 128, 2);          // shop boards
  grid('u', 16, 1024, 0, 128, 384, 8);       // upright signs
  grid('h', 4, 1024, 768, 512, 256, 2);      // rooftop hoardings, one per game
  grid('p', 8, 0, 1280, 128, 192, 8);        // pasted posters
  grid('s', 4, 1024, 1280, 256, 256, 4);     // squares: clock, phuchka, Christmas, kite
  grid('roll', 4, 0, 1472, 256, 192, 4);     // rolled-down shutters
  grid('rail', 4, 0, 1664, 256, 96, 4);      // cast-iron balconies (see-through)
  grid('shut', 4, 1024, 1536, 128, 256, 4);  // louvred window shutters
  grid('door', 4, 1536, 1536, 128, 256, 4);  // street doors
  grid('goods', 8, 0, 1760, 256, 144, 4);    // what the stalls sell
  grid('wash', 2, 1024, 1792, 256, 128, 2);  // washing on a line (see-through)
  grid('grill', 2, 1536, 1792, 128, 128, 2); // window grilles (see-through)
  grid('bill', 2, 1792, 1792, 128, 128, 2);  // enamel advertisements
  grid('name', 5, 1024, 1920, 204, 64, 5);   // blue street-name plates
  grid('stn', 4, 1024, 1984, 256, 64, 4);    // boards at Howrah station

  /* ---------- streets ---------- */
  var PAVE = 3.8, DEEP = 12.5;
  // Avenues run north, streets run east. at: centre line, hw: half the carriageway.
  var ROADS = [
    { id: 'strand', v: 1, at: -130, hw: 7, from: -165, to: 150 },
    { id: 'chow', v: 1, at: 10, hw: 9, from: -165, to: 150 },
    { id: 'free', v: 1, at: 85, hw: 6.5, from: -165, to: 150 },
    { id: 'loudon', v: 1, at: 165, hw: 6.5, from: -165, to: 150 },
    { id: 'lane', v: 1, at: -60, hw: 4.6, from: 75, to: 150 },
    { id: 'south', v: 0, at: -165, hw: 7, from: -130, to: 165 },
    { id: 'park', v: 0, at: -75, hw: 6.8, from: 10, to: 165 },
    { id: 'lindsay', v: 0, at: 5, hw: 6, from: 10, to: 165 },
    { id: 'mg', v: 0, at: 75, hw: 8, from: -318, to: 165 },
    { id: 'college', v: 0, at: 150, hw: 6.5, from: -130, to: 165 }
  ];
  var ROAD = {}; ROADS.forEach(function (r) { ROAD[r.id] = r; });

  // What each street is like. floors: fewest and most; shops: share that are open; kinds: what they sell.
  var STREET = {
    park: { lamp: 'trident', floors: [3, 5], styles: [0, 1, 0, 2, 1], open: .92, kinds: [3, 9, 8, 5, 1, 3, 9], up: .85, awn: .45, walkers: 11 },
    chow: { lamp: 'trident', floors: [4, 6], styles: [0, 3, 1, 0], open: .85, kinds: [3, 1, 5, 9, 8, 4], up: .7, awn: .3, walkers: 9 },
    lindsay: { lamp: 'arm', floors: [2, 4], styles: [2, 0, 2, 1], open: .95, kinds: [1, 6, 1, 5, 9, 6], up: .75, awn: .8, walkers: 13 },
    mg: { lamp: 'trident', floors: [3, 6], styles: [0, 3, 2, 0], open: .8, kinds: [7, 4, 6, 0, 5, 7], up: .7, awn: .6, walkers: 9 },
    college: { lamp: 'arm', floors: [2, 4], styles: [0, 0, 2, 0], open: .85, kinds: [2, 2, 3, 0, 2, 7], up: .6, awn: .7, walkers: 12 },
    free: { lamp: 'arm', floors: [2, 4], styles: [2, 1, 0, 2], open: .72, kinds: [3, 7, 5, 4, 0], up: .5, awn: .6, walkers: 7 },
    loudon: { lamp: 'arm', floors: [3, 5], styles: [1, 2, 0, 1], open: .5, kinds: [4, 7, 9, 6], up: .3, awn: .4, walkers: 5 },
    south: { lamp: 'arm', floors: [2, 4], styles: [2, 0, 1, 2], open: .5, kinds: [7, 0, 4, 6], up: .3, awn: .5, walkers: 5 },
    strand: { lamp: 'trident', floors: [2, 4], styles: [0, 3, 0], open: .5, kinds: [7, 7, 0, 3], up: .3, awn: .4, walkers: 6 },
    lane: { lamp: 'arm', floors: [3, 5], styles: [0, 2, 0], open: .9, kinds: [7, 0, 1, 6, 7], up: .8, awn: .9, walkers: 8 }
  };
  // Which boards suit each kind of shop.
  var BOARDS = [[0], [2, 15], [6], [1, 4, 14], [7, 17], [3, 5, 16, 18], [9, 10, 15], [11, 13], [1], [8, 13]];
  // Light that falls out of each kind of shop, and off each sign.
  var WARM = [1, .66, .34], TUBE = [.74, .92, 1], SHOPLIGHT = [[1, .80, .50], [1, .82, .60], WARM, [1, .56, .26], TUBE, [.8, .9, 1], [.9, .95, 1], WARM, [1, .20, .30], [1, .72, .42]];
  var R = [1, .16, .22], Y = [1, .66, .16], G = [.12, .92, .50], B = [.20, .44, 1], W = [1, .86, .62], C = [.5, .9, 1];
  var UPLIGHT = [R, Y, G, C, B, R, Y, B, R, C, G, R, G, Y, B, Y], BOARDLIGHT = [Y, R, G, B, Y, C, B, G, R, W, Y, W, R, G, W, R, Y, C, W, Y];
  // Wall colours by style: 0 colonial, 1 art deco, 2 post-war flats, 3 office, 4 red brick.
  var WALLS = [
    [[.78, .62, .36], [.80, .72, .56], [.70, .36, .28], [.62, .66, .54], [.80, .56, .44], [.66, .60, .52]],
    [[.86, .80, .66], [.62, .74, .66], [.86, .66, .58], [.72, .74, .72], [.88, .76, .50]],
    [[.70, .68, .62], [.78, .68, .42], [.54, .66, .62], [.72, .54, .46], [.60, .60, .62]],
    [[.56, .56, .54], [.64, .60, .54], [.50, .54, .58]],
    [[.52, .20, .13]]
  ];
  var SHUTTERS = [[.10, .30, .22], [.12, .22, .38], [.34, .20, .12], [.20, .34, .32], [.42, .40, .34]];

  /* ---------- places ----------
     at: where the taxi stops; r: how near counts; door: somewhere else that counts as being there.
     The studio's stop is short of the crossing: from there its sign on the roof fits a phone held upright. */
  var PLACES = [
    { key: 'hue-drift', name: 'Hue Drift', spot: 'The big wheel', street: 'Maidan', at: [-26, -45], r: 9, sign: [-40, 21, -45] },
    { key: 'arrow-bay', name: 'Arrow Bay', spot: 'The pier', street: 'Strand Road', at: [-133.6, -15], r: 9, sign: [-143, 11, -15] },
    { key: 'kites', name: 'Bhokatta', spot: 'The kite shop', street: 'College Street', at: [52, 152.6], r: 9, sign: [52, 15, 158] },
    { key: 'last-fare', name: 'Last Fare', spot: 'The taxi rank', street: 'Park Street', at: [118, -71.4], r: 9, sign: [118, 14, -75] },
    { key: 'studio', name: 'The studio', spot: 'Kite Lab Games', street: 'End of Park Street', at: [141, -71.4], r: 9, door: [168, -75], look: [174, -75], sign: [172, 23, -75] }
  ];
  var START = { x: 36, z: -71.6, h: Math.PI / 2 }, TITLE = { x: 63, z: -75 };

  var PAPER = [[1, .12, .08], [1, .62, .14], [.26, .86, .40], [1, .84, .62], [.30, .52, 1]];   // paper lanterns, lit from inside
  // Park Street dresses up for Christmas and again for the New Year, by the date in Kolkata: 'christmas', 'newyear' or ''.
  function date(ms) { var d = new Date(ms + 198e5); return d.getUTCMonth() * 100 + 100 + d.getUTCDate(); }
  function season(ms) { var n = date(ms); return n >= 1214 && n <= 1226 ? 'christmas' : n > 1226 || n <= 105 ? 'newyear' : ''; }

  function make(party) {
    var rand = rng(1911), r = function (a, b) { return a + (b - a) * rand(); }, pick = function (l) { return l[Math.floor(rand() * l.length)]; };
    var P = { roads: ROADS, road: ROAD, places: PLACES, start: START, title: TITLE, pave: PAVE, blocks: [], buildings: [], lamps: [], trees: [], props: [], cars: [], lines: [], panels: [], lights: [], solid: [], walks: [], crowds: [], strands: [], party: party || '', rings: [], nodes: [], bounds: { x0: -350, x1: 190, z0: -190, z1: 176 } };

    /* ---------- junctions and the graph between them ---------- */
    var V = ROADS.filter(function (q) { return q.v; }), H = ROADS.filter(function (q) { return !q.v; });
    ROADS.forEach(function (q) { q.stops = []; });
    V.forEach(function (v) {
      H.forEach(function (h) {
        if (v.at < h.from - 1 || v.at > h.to + 1 || h.at < v.from - 1 || h.at > v.to + 1) return;
        var n = { i: P.nodes.length, x: v.at, z: h.at, v: v, h: h, next: [] }; P.nodes.push(n); v.stops.push(n); h.stops.push(n);
      });
    });
    var far = { i: P.nodes.length, x: -316, z: 75, v: null, h: ROAD.mg, next: [] }; P.nodes.push(far); ROAD.mg.stops.push(far);
    ROADS.forEach(function (q) {
      q.stops.sort(function (a, b) { return q.v ? a.z - b.z : a.x - b.x; });
      for (var i = 0; i + 1 < q.stops.length; i++) { var a = q.stops[i], b = q.stops[i + 1], d = Math.abs(a.x - b.x) + Math.abs(a.z - b.z); a.next.push({ to: b, d: d, road: q }); b.next.push({ to: a, d: d, road: q }); }
    });

    /* ---------- blocks: the kerb line of everything you drive around ---------- */
    function block(id, x0, x1, z0, z1, sides, kind) { var b = { id: id, x0: x0, x1: x1, z0: z0, z1: z1, sides: sides, kind: kind || 'city' }; P.blocks.push(b); return b; }
    var sx = [[19, 78.5, 'chow', 'free'], [91.5, 158.5, 'free', 'loudon']], sz = [[-158, -81.8, 'south', 'park'], [-68.2, -1, 'park', 'lindsay'], [11, 67, 'lindsay', 'mg'], [83, 143.5, 'mg', 'college']];
    sx.forEach(function (x, i) { sz.forEach(function (z, j) { block('c' + i + j, x[0], x[1], z[0], z[1], { w: x[2], e: x[3], s: z[2], n: z[3] }); }); });
    block('bw', -123, -64.6, 83, 143.5, { w: 'strand', e: 'lane', s: 'mg', n: 'college' });
    block('be', -55.4, 1, 83, 143.5, { w: 'lane', e: 'chow', s: 'mg', n: 'college' });
    block('maidan', -123, 1, -158, 67, { w: 'strand', e: 'chow', s: 'south', n: 'mg' }, 'maidan');
    // The city's edges: one row of buildings looking in.
    block('east', 171.5, 171.5 + PAVE + DEEP, -172, 156.5, { w: 'loudon' }, 'row');
    block('north', -137, 171.5, 156.5, 156.5 + PAVE + DEEP, { s: 'college' }, 'row');
    block('south', -137, 171.5, -172 - PAVE - DEEP, -172, { n: 'south' }, 'row');
    block('riverS', -146, -137, -188, 67, { e: 'strand' }, 'river');
    block('riverN', -146, -137, 83, 172, { e: 'strand' }, 'river');

    /* ---------- buildings ---------- */
    var OUT = { n: [0, 1], s: [0, -1], e: [1, 0], w: [-1, 0] };
    // A wall as seen from the street: where its left end is, which way it runs, which way it looks.
    function wall(b, f) {
      var n = OUT[f]; return { f: f, nx: n[0], nz: n[1], tx: -n[1] || 0, tz: n[0], ox: f === 'n' || f === 'e' ? b.x1 : b.x0, oz: f === 'n' || f === 'w' ? b.z1 : b.z0, len: f === 'n' || f === 's' ? b.x1 - b.x0 : b.z1 - b.z0 };
    }
    function widths(len, lo, hi) {
      var l = [], left = len; while (left > 0) { var w = r(lo, hi); if (left - w < lo) { if (left <= hi + 3 || !l.length) w = left; else w = left / 2; } l.push(w); left -= w; } return l;
    }
    var RESERVED = [ // hand-made houses that replace whatever would have stood there
      { id: 'studio', x: 175.3, z: -75, w: 17 }, { id: 'kites', x: 52, z: 160.3, w: 13 }, { id: 'market', x: 66.2, z: 14.8, w: 17 }, { id: 'coffee', x: 112, z: 160.3, w: 20 }
    ];
    function building(b, sides, name) {
      var S = STREET[name], style = pick(S.styles), fl = Math.floor(r(S.floors[0], S.floors[1] + .999)), o = { id: P.buildings.length, x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, style: style, floors: fl, h: 4.3 + fl * 3.45, base: pick(WALLS[style]), shut: pick(SHUTTERS), seed: rand(), street: name, faces: [], roof: rand(), drape: 0 };
      sides.forEach(function (q) { // q: [face, street]
        var w = wall(b, q[0]), T = STREET[q[1]], n = Math.max(1, Math.round((w.len - 1.6) / 5.3)), door = w.len > 9 ? 1.5 : 0, at = door ? (rand() < .5 ? 0 : 1) : 0, unit = (w.len - door) / n;
        w.street = q[1]; w.bays = Math.max(1, Math.round(w.len / 2.7)); w.shops = []; w.ups = []; w.door = door ? { s: at ? w.len - door : 0, w: door, k: Math.floor(rand() * 4) } : null;
        for (var i = 0; i < n; i++) {
          var kind = pick(T.kinds), open = rand() < T.open; w.shops.push({ s: (at ? 0 : door) + i * unit, w: unit, open: open, kind: kind, board: rand() < .93 ? pick(BOARDS[kind]) : -1, awn: rand() < T.awn && open ? Math.floor(rand() * 6) : -1, roll: Math.floor(rand() * 4), seed: rand() });
        }
        if (rand() < T.up) w.ups.push({ s: r(1.5, w.len - 1.5), y: r(4.9, 6.2), k: Math.floor(rand() * 16) });
        if (w.len > 15 && rand() < T.up * .7) w.ups.push({ s: r(1.5, w.len - 1.5), y: r(5.2, 7), k: Math.floor(rand() * 16) });
        if (w.ups.length > 1 && Math.abs(w.ups[0].s - w.ups[1].s) < 5) w.ups.pop();
        w.ups = w.ups.filter(function (u) { return u.k !== 13 && u.k !== 14; }); // kept for the games' own doors
        o.faces.push(w);
      });
      if (fl >= 3 && rand() < .22) o.drape = 1 + Math.floor(rand() * 3);
      P.buildings.push(o); P.solid.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, t: 1 });
      return o;
    }
    function rowOf(side, u0, u1, base, name, ends) {   // buildings along one side; u runs along x or z
      var horizontal = side === 'n' || side === 's', at = u0, segs = [], held = RESERVED.filter(function (q) { var u = horizontal ? q.x : q.z, d = horizontal ? q.z : q.x; return Math.abs(d - base) < .6 && u > u0 && u < u1; }).sort(function (a, b) { return horizontal ? a.x - b.x : a.z - b.z; });
      held.forEach(function (q) { var u = horizontal ? q.x : q.z; segs.push([at, u - q.w / 2, null]); segs.push([u - q.w / 2, u + q.w / 2, q]); at = u + q.w / 2; }); segs.push([at, u1, null]);
      var S = STREET[name], list = []; segs.forEach(function (s) { if (s[2]) list.push({ a: s[0], b: s[1], held: s[2] }); else if (s[1] - s[0] > 2) { var a = s[0]; widths(s[1] - s[0], 9.5, 19).forEach(function (w) { list.push({ a: a, b: a + w }); a += w; }); } });
      list.forEach(function (l, i) {
        var out = side === 'n' || side === 'e' ? 1 : -1, d0 = out > 0 ? base - DEEP : base, d1 = out > 0 ? base : base + DEEP;
        var b = horizontal ? { x0: l.a, x1: l.b, z0: d0, z1: d1 } : { x0: d0, x1: d1, z0: l.a, z1: l.b }, sides = [[side, name]];
        if (ends) { if (i === 0 && ends[0]) sides.push(ends[0]); if (i === list.length - 1 && ends[1]) sides.push(ends[1]); }
        var o = building(b, sides, name); if (l.held) dress(o, l.held.id);
      });
      return S;
    }
    // The studio, the kite shop, the market and the coffee house look like nothing else, and their signs never flicker (houses.js: a seed over .93 does).
    function dress(o, id) {
      o.special = id; o.drape = 0;
      if (id === 'studio') { o.style = 1; o.floors = 3; o.h = 4.3 + 3 * 3.45; o.base = [.30, .36, .62]; o.shut = [.95, .70, .16]; }
      if (id === 'kites') { o.style = 0; o.floors = 2; o.h = 4.3 + 2 * 3.45; o.base = [.86, .52, .22]; o.shut = [.10, .34, .42]; }
      if (id === 'market') { o.style = 4; o.floors = 2; o.h = 4.3 + 2 * 3.45; o.base = WALLS[4][0]; o.shut = [.16, .30, .20]; }
      if (id === 'coffee') { o.style = 0; o.floors = 3; o.h = 4.3 + 3 * 3.45; o.base = [.74, .62, .44]; o.shut = [.12, .30, .22]; }
      o.faces.forEach(function (w, i) {
        w.ups = []; w.shops.forEach(function (s, j) { s.open = true; s.awn = -1; s.seed = Math.min(s.seed, .92); if (id === 'kites') { s.kind = 7; s.board = 12; } if (id === 'studio') { s.kind = 5; s.board = i === 0 && j === Math.floor(w.shops.length / 2) ? 19 : -1; } if (id === 'coffee') { s.kind = 3; s.board = j ? -1 : 14; } if (id === 'market') { s.kind = 1; s.board = pick([2, 9, 15, 10]); s.awn = j % 6; } });
        if (id === 'kites' && !i) w.ups.push({ s: 1.4, y: 5.2, k: 14 });
      });
    }
    P.blocks.forEach(function (b) {
      if (b.kind === 'city') {
        var x0 = b.x0 + PAVE, x1 = b.x1 - PAVE, z0 = b.z0 + PAVE, z1 = b.z1 - PAVE; b.in = { x0: x0, x1: x1, z0: z0, z1: z1 };
        rowOf('s', x0, x1, z0, b.sides.s, [['w', b.sides.w], ['e', b.sides.e]]); rowOf('n', x0, x1, z1, b.sides.n, [['w', b.sides.w], ['e', b.sides.e]]);
        rowOf('w', z0 + DEEP, z1 - DEEP, x0, b.sides.w); rowOf('e', z0 + DEEP, z1 - DEEP, x1, b.sides.e);
      } else if (b.kind === 'row') {
        if (b.sides.w) rowOf('w', b.z0, b.z1, b.x0 + PAVE, b.sides.w); if (b.sides.s) rowOf('s', b.x0, b.x1, b.z0 + PAVE, b.sides.s); if (b.sides.n) rowOf('n', b.x0, b.x1, b.z1 - PAVE, b.sides.n);
      }
    });
    // Rooftop hoardings, one for each game, where the long streets can see them.
    var bill = [[0, 'chow', 'w'], [1, 'mg', 's'], [2, 'chow', 'w'], [3, 'free', 'e'], [0, 'mg', 'n'], [1, 'lindsay', 'n'], [2, 'college', 's'], [3, 'park', 'n'], [2, 'strand', 'w']], seen = {};
    bill.forEach(function (q) {
      var l = P.buildings.filter(function (o) { return !o.special && !seen[o.id] && o.faces.some(function (w) { return w.f === q[2] && w.street === q[1] && w.len > 12; }); }); if (!l.length) return;
      var o = l[Math.floor(rand() * l.length)]; seen[o.id] = 1; o.bill = { k: q[0], f: q[2] };
    });

    // No two of the same shop near each other: whoever comes second changes trade.
    var other = rng(404), seenBoards = [], seenUps = []; P.buildings.forEach(function (o) { if (o.special) return; o.faces.forEach(function (w) {
      w.ups.forEach(function (q) { var x = w.ox + w.tx * q.s, z = w.oz + w.tz * q.s, used = {}; seenUps.forEach(function (e) { if (Math.hypot(e[0] - x, e[1] - z) < 46) used[e[2]] = 1; }); for (var n = 0; n < 40 && (used[q.k] || q.k === 13 || q.k === 14); n++) q.k = Math.floor(other() * 16); seenUps.push([x, z, q.k]); });
      w.shops.forEach(function (s) {
      if (s.board < 0) return; var u = s.s + s.w / 2, x = w.ox + w.tx * u, z = w.oz + w.tz * u, used = {}; seenBoards.forEach(function (q) { if (Math.hypot(q[0] - x, q[1] - z) < 44) used[q[2]] = 1; });
      for (var n = 0; n < 40 && used[s.board]; n++) { if (n > 5) s.kind = Math.floor(other() * BOARDS.length); var l = BOARDS[s.kind]; s.board = l[Math.floor(other() * l.length)]; } seenBoards.push([x, z, s.board]);
    }); }); });
    // A few trades have a room of their own to look into: watches, umbrellas, shoes, harmoniums.
    var ROOM = { 5: 18, 10: 17, 15: 16, 16: 19 }; P.buildings.forEach(function (o) { o.faces.forEach(function (w) { w.shops.forEach(function (s) { s.room = ROOM[s.board] || s.kind; }); }); });

    /* ---------- the kerb: lamps, trees, stalls, parked cars ---------- */
    var bx = function (x) { return Math.round(x * 100) / 100; };
    function lamp(x, z, nx, nz, name) {   // n: towards the road
      if (x < -135 && x > -142 && z > -26 && z < -4) return;   // nothing in front of the pier's name
      var kind = STREET[name].lamp, cool = name === 'chow' || name === 'loudon', c = cool ? [.92, .96, 1] : [1, .64, .32]; P.lamps.push({ x: bx(x), z: bx(z), nx: nx, nz: nz, kind: kind, c: c }); P.solid.push({ x: x, z: z, r: .16, t: 2 });
      if (kind === 'trident') P.lights.push({ x: x, y: 7.1, z: z, c: c, k: 19, r: 24 }); else P.lights.push({ x: x + nx * 1.7, y: 7.3, z: z + nz * 1.7, c: c, k: 19, r: 24 });
    }
    // A globe on a short post, for the paths over the grass.
    function globe(x, z) { P.lamps.push({ x: x, z: z, nx: 0, nz: 1, kind: 'globe', c: [1, .74, .42] }); P.solid.push({ x: x, z: z, r: .16, t: 2 }); P.lights.push({ x: x, y: 4.2, z: z, c: [1, .70, .38], k: 17, r: 23 }); }
    // Fronts that must stay in plain sight of the road: the studio, the kite shop, the market, the pier.
    var SIGHT = [[156, 190, -92, -58], [38, 66, 138, 168], [46, 88, 6, 22], [-147, -136, -46, 10]];
    var MIX = { strand: [.42, 0], loudon: [0, .5], south: [.2, .3], chow: [.2, 0], maidan: [.10, .05] };   // how many are palms, how many debdaru; the rest are rain trees
    function tree(x, z, h, w, where) { if (SIGHT.some(function (q) { return x > q[0] && x < q[1] && z > q[2] && z < q[3]; })) return; var s = rand(), m = MIX[where] || [0, 0]; P.trees.push({ x: bx(x), z: bx(z), h: h, r: w, seed: s, kind: s < m[0] ? 'palm' : s < m[0] + m[1] ? 'tall' : 'rain' }); P.solid.push({ x: x, z: z, r: .3, t: 2 }); }
    // kind of thing, where, which way it faces, and how much room it takes up
    function prop(kind, x, z, nx, nz, w, d, o) { var p = { kind: kind, x: bx(x), z: bx(z), nx: nx, nz: nz, w: w, d: d, seed: rand() }; if (o) for (var k in o) p[k] = o[k]; P.props.push(p); if (d) { var ax = Math.abs(nz) * w / 2 + Math.abs(nx) * d / 2, az = Math.abs(nx) * w / 2 + Math.abs(nz) * d / 2; P.solid.push({ x0: x - ax, x1: x + ax, z0: z - az, z1: z + az, t: 3 }); } return p; }
    var LEAFY = { chow: 1, strand: 1, college: .5, loudon: 1, south: .8, free: .25 };
    var STALL = { college: ['books', 'books', 'books', 'tea'], lindsay: ['clothes', 'bangles', 'clothes', 'phuchka', 'fruit'], mg: ['fruit', 'tea', 'fruit', 'rolls'], park: ['rolls', 'flowers', 'tea'], chow: ['phuchka', 'magazines', 'tea', 'fruit'], free: ['tea', 'rolls', 'fruit'], lane: ['fruit', 'clothes', 'tea', 'spice'], strand: ['tea', 'phuchka'], south: ['tea', 'fruit'], loudon: ['tea', 'flowers'] };
    var STALLS = { college: .62, lindsay: .55, mg: .3, park: .16, chow: .22, free: .22, lane: .35, strand: .12, south: .12, loudon: .08 }, CARS = { park: .5, chow: .25, lindsay: .3, mg: .15, college: .12, free: .5, loudon: .6, south: .45, strand: .25, lane: 0 };
    var WARES = { books: 0, clothes: 1, bangles: 2, fruit: 3, phuchka: 4, tea: 5, magazines: 6, flowers: 7, spice: 3, rolls: 5 };
    function near(x, z, d) { return PLACES.some(function (p) { return Math.hypot(p.at[0] - x, p.at[1] - z) < d; }) || Math.hypot(START.x + 5 - x, START.z - z) < 13 || Math.hypot(TITLE.x - x, TITLE.z - z) < 9.2; }
    function side(b, f, name) {   // walk one kerb and put things on it
      var S = STREET[name], n = OUT[f], horizontal = f === 'n' || f === 's', u0 = horizontal ? b.x0 : b.z0, u1 = horizontal ? b.x1 : b.z1, k = f === 'n' ? b.z1 : f === 's' ? b.z0 : f === 'e' ? b.x1 : b.x0, at = function (u, inn) { return horizontal ? [u, k - n[1] * inn] : [k - n[0] * inn, u]; };
      var len = u1 - u0, gaps = Math.max(1, Math.round((len - 12) / 24)), step = (len - 12) / gaps, i, u, p; b.lampAt = b.lampAt || {};
      for (i = 0; i <= gaps; i++) { p = at(u0 + 6 + i * step, .55); lamp(p[0], p[1], n[0], n[1], name); }
      for (u = u0 + 8; u < u1 - 9; u += 2.9) {
        var phase = ((u - u0 - 6) % step + step) % step; if (phase < 1.7 || phase > step - 1.7) continue; p = at(u, .9);
        if (b.kind !== 'river' && rand() < STALLS[name] && !near(p[0], p[1], 6)) { var kind = pick(STALL[name]), wide = kind === 'books' ? 2.7 : 2.1; p = at(u, 1.0); prop('stall', p[0], p[1], -n[0], -n[1], wide, 1.25, { sells: kind, ware: WARES[kind], tint: Math.floor(rand() * 6) }); P.lights.push({ x: p[0] - n[0] * .7, y: 2.1, z: p[1] - n[1] * .7, c: WARM, k: 2.6, r: 8 }); u += wide - 1.6; }
        else if (rand() < (LEAFY[name] || 0) * .16) { p = at(u, .8); if (!near(p[0], p[1], 5)) tree(p[0], p[1], r(6.5, 9), r(2.6, 3.8), name); }
        else if (rand() < .05) { p = at(u, .7); prop(pick(['box', 'pump', 'post', 'bin']), p[0], p[1], n[0], n[1], .7, .6); }
      }
      if (b.kind !== 'river') for (u = u0 + 12; u < u1 - 12; u += 6.2) { p = at(u, -1.15); if (rand() < CARS[name] && !near(p[0], p[1], 9)) { P.cars.push({ x: bx(p[0]), z: bx(p[1]), h: Math.atan2(horizontal ? -n[1] : 0, horizontal ? 0 : n[0]) , kind: pick(['amby', 'amby', 'hatch', 'hatch', 'auto', 'amby']), tint: Math.floor(rand() * 8), seed: rand() }); } }
      return S;
    }
    P.blocks.forEach(function (b) {
      if (b.kind === 'maidan') return;
      Object.keys(b.sides).forEach(function (f) { side(b, f, b.sides[f]); });
    });
    // Nobody parks across the studio's own door, nor over the road from its stop, where the taxi turns round.
    PLACES.forEach(function (q) { if (q.door) P.cars = P.cars.filter(function (c) { return Math.hypot(c.x - q.door[0], c.z - q.door[1]) > 7.5 && Math.hypot(c.x - q.at[0], c.z - q.at[1]) > 12; }); });
    // A hand-pulled rickshaw or two waits near most corners.
    [[23, -83.2, 1], [74, -66.6, 3], [94.5, 9.6, 3], [70, 81.4, 1], [22, 145, 1], [-68, 145, 1], [96, 145, 1], [-52, 81.6, 1]].forEach(function (q) { prop('rickshaw', q[0], q[1], q[2] === 1 ? 1 : -1, 0, 0, 0); });

    /* ---------- the Maidan ---------- */
    var M = P.blocks.filter(function (b) { return b.id === 'maidan'; })[0]; P.maidan = M; P.memorial = { x: -61, z: -124 }; P.wheel = { x: -44, z: -45, r: 13 }; P.pitch = { x: -76, z: 14, w: 44, d: 30 }; P.monument = { x: -22, z: 44 };
    P.solid.push({ x0: -61 - 29, x1: -61 + 29, z0: -124 - 15, z1: -124 + 15, t: 1 }, { x0: -61 - 27, x1: -61 - 5, z0: -124 + 23, z1: -124 + 36, t: 4 }, { x0: -61 + 5, x1: -61 + 27, z0: -124 + 23, z1: -124 + 36, t: 4 }, { x0: -49.5, x1: -38.5, z0: -48.5, z1: -41.5, t: 1 }, { x0: -40.3, x1: -38.3, z0: -51.7, z1: -49.3, t: 2 }, { x: -36.6, z: -41.4, r: .28, t: 2 }, { x: -36.6, z: -48.6, r: .28, t: 2 }, { x: -51.4, z: -41.4, r: .28, t: 2 }, { x: -51.4, z: -48.6, r: .28, t: 2 }, { x: P.monument.x, z: P.monument.z, r: 3.4, t: 1 });
    [['w', -123, 'strand'], ['e', 1, 'chow']].forEach(function (q) { var s = q[0] === 'e' ? 1 : -1; for (var z = -150; z < 64; z += 24) if (Math.abs(z + 45) > 7) lamp(q[1] - s * .6, z, s, 0, q[2]); });
    for (var lx = -112; lx < -4; lx += 24) { lamp(lx, -157.4, 0, -1, 'south'); lamp(lx, 66.4, 0, 1, 'mg'); }
    // Lamps along the Maidan's paths: up from the Memorial's water, and over from the river to the wheel.
    [-78, -62, -30, -14, 36, 50].forEach(function (z, i) { globe(i % 2 ? -56.6 : -65.4, z); }); [-114, -99, -84, -69].forEach(function (x, i) { globe(x, i % 2 ? -42.6 : -47.4); });
    function clearing(x, z) { return Math.abs(x + 61) < 6 && z < 62 || x < -60 && Math.abs(z + 45) < 4.6 || Math.abs(x + 61) < 36 && z < -86 || Math.hypot(x + 44, z + 45) < 24 || (x > -44 && Math.abs(z + 45) < 6.5) || Math.abs(x + 76) < 27 && Math.abs(z - 14) < 20 || Math.hypot(x + 22, z - 44) < 12; }
    for (var i = 0, q; i < 400 && P.trees.length < 230; i++) { var tx = r(-119, -3), tz = r(-154, 63), edge = Math.min(tx + 123, 1 - tx, tz + 158, 67 - tz); if (clearing(tx, tz) || (edge > 9 && rand() < .72) || P.trees.some(function (t) { return Math.hypot(t.x - tx, t.z - tz) < 6.4; })) continue; tree(tx, tz, r(7.5, 11), r(3.6, 5.2), 'maidan'); }
    // Broad crowns would hide the Memorial, so palms line the walk up to it.
    var inWay = function (t) { return Math.abs(t.x + 61) < 31 && t.z > -95 && t.z < -52; }; P.trees = P.trees.filter(function (t) { return !inWay(t); }); P.solid = P.solid.filter(function (t) { return !(t.t === 2 && t.r === .3 && inWay(t)); });
    [-55, -64.5, -74, -83.5].forEach(function (z, i) { [-1, 1].forEach(function (s) { var x = -61 + s * 9.6; P.trees.push({ x: x, z: z, h: 9.4 + (i * 3 + s + 1) % 4 * .32, r: 3, seed: .11 + i * .13 + s * .05, kind: 'palm' }); P.solid.push({ x: x, z: z, r: .3, t: 2 }); }); });
    // The fair around the wheel: striped stalls either side of the way in.
    for (i = 0; i < 5; i++) [-1, 1].forEach(function (s) { prop('fair', -31.5 + i * 6.2, -45 + s * 7.6, 0, -s, 3.4, 2.4, { tint: i * 2 + (s > 0 ? 1 : 0), ware: (i * 3 + (s > 0 ? 2 : 0)) % 8 }); P.lights.push({ x: -31.5 + i * 6.2, y: 2.4, z: -45 + s * 5.8, c: [WARM, R, Y, G, C][(i + (s > 0 ? 2 : 0)) % 5], k: 6, r: 11 }); });

    /* ---------- the river front, the bridge and the far bank ---------- */
    P.river = { x0: -300, x1: -146, y: -5.2 }; P.bridge = { x0: -300, x1: -146, z: 75, hw: 8, foot: 3, towers: [-185, -262], h: 34 };
    P.pier = { x: -146, z: -15, len: 30, w: 8 }; P.station = { x: -344, z: 75 };
    // The pier's second sign stands across the footpath, so it reads from up and down the Strand.
    P.blade = { x: -140.4, z: -23.4 }; [-2.95, 2.95].forEach(function (d) { P.solid.push({ x: P.blade.x + d, z: P.blade.z, r: .22, t: 2 }); }); [-3, 3].forEach(function (d) { P.lights.push({ x: P.blade.x, y: 6, z: P.blade.z + d, c: C, k: 9, r: 18 }); });
    for (i = 0; i < 9; i++) { q = -178 + i * 29; if (Math.abs(q + 15) > 13 && q < 60) tree(-143.5, q, r(6.5, 8.5), r(2.8, 3.8)); } [98, 124, 150].forEach(function (z) { tree(-143.5, z, 8, 3.4); });
    [-120, -95, -62, 18, 42, 108, 140].forEach(function (z) { prop('bench', -144, z, 1, 0, 1.8, .6); });
    var edge = function (x0, x1, z0, z1) { P.solid.push({ x0: x0, x1: x1, z0: z0, z1: z1, t: 4 }); };
    edge(-147, -145.6, -192, 64.4); edge(-147, -145.6, 85.6, 180); edge(-300, -145.6, 63.2, 64.4); edge(-300, -145.6, 85.6, 86.8);
    edge(-302, -300, 40, 64.4); edge(-302, -300, 85.6, 110); edge(-350, -300, 40, 41); edge(-350, -300, 109, 110); edge(-346, -341, 40, 110);
    edge(-147, -120, -190, -188); edge(-147, -120, 172, 174);
    [[-298.6, 60], [-298.6, 90]].forEach(function (p) { lamp(p[0], p[1], -1, 0, 'mg'); });
    // Howrah station: a rank of taxis on the left as you come off the bridge, buses on the right, and an island that traffic goes round.
    var hall = P.station.x, isle = P.isle = { x0: -324, x1: -309, z0: 86, z1: 98 }; edge(-342, -300, 109, 110); edge(-342, -300, 40, 41);
    [[-322.6, 87.4, -1, 0], [-310.4, 87.4, 1, 0], [-322.6, 96.6, -1, 0], [-310.4, 96.6, 1, 0], [-335.3, 44.6, 1, 0], [-335.3, 71, 1, 0], [-335.3, 84, 1, 0], [-335.3, 104.6, 1, 0], [-306, 43.4, 0, 1], [-320.5, 43.4, 0, 1]].forEach(function (p) { lamp(p[0], p[1], p[2], p[3], 'mg'); });
    tree(-319, 92.4, 8.4, 3.4); tree(-313.6, 91, 7.2, 2.9); [-333, -325, -317.5, -309, -303].forEach(function (x, i) { tree(x, i % 2 ? 112.4 : 111.6, 7 + i % 3, 3.3); tree(x + 2, i % 2 ? 37.6 : 38.4, 8 - i % 3, 3.4); });
    [[-340.2, 45, 'tea'], [-340.2, 61, 'magazines'], [-340.2, 93, 'fruit'], [-340.2, 101, 'rolls']].forEach(function (s, i) { prop('stall', s[0], s[1], 1, 0, 2.1, 1.25, { sells: s[2], ware: WARES[s[2]], tint: i }); P.lights.push({ x: s[0] + .9, y: 2.1, z: s[1], c: WARM, k: 2.6, r: 8 }); });
    [[-336.8, 52.6], [-337, 66.8], [-336.8, 86.4], [-337, 97], [-317.4, 87.6], [-306.2, 52]].forEach(function (s) { prop('bags', s[0], s[1], 1, 0, 1.5, 1); }); prop('booth', -311.5, 53.6, 1, 0, 2.6, 2.4); P.lights.push({ x: -307.6, y: 2.9, z: 53.6, c: WARM, k: 3.4, r: 11 }); [90, 94.4].forEach(function (z) { prop('bench', -323, z, -1, 0, 1.8, .6); });
    for (i = 0; i < 8; i++) P.cars.push({ x: -333 + i * 3.05, z: 46.6, h: 0, kind: 'amby', tint: i, seed: rand() }); [-321, -308.6].forEach(function (x) { P.cars.push({ x: x, z: 106.6, h: Math.PI / 2, kind: 'bus', tint: 0, seed: rand() }); });
    for (i = 0; i < 9; i++) P.solid.push({ x: hall + 4.7, z: 41 + i * 8, r: .18, t: 2 });
    for (i = 0; i < 6; i++) { lamp(-292 + i * 27, 66.3, 0, 1, 'mg'); lamp(-279 + i * 27, 83.7, 0, -1, 'mg'); }

    /* ---------- festival lights ---------- */
    // Lines of bulbs over the street: kind, where, how high, which way across.
    function across(road, u, kind, y, hue) { var q = ROAD[road], half = q.hw + PAVE; P.lines.push({ v: q.v, x: q.v ? q.at : u, z: q.v ? u : q.at, half: half, y: y, kind: kind, hue: hue }); }
    for (i = 0; i < 9; i++) { q = 29 + i * 15; if (q > TITLE.x - 6 && q < TITLE.x + 9 || Math.abs(q - 85) < 12 || Math.abs(q - 118) < 6) continue; across('park', q, 'scallop', 9.4, i); }   // nothing may hang in front of the two gates
    [100, 127, 133].forEach(function (u, i) { across('park', u, i === 1 ? 'stars' : 'scallop', 9.4, i + 1); });   // nothing beyond that: from the rank it would hang in front of the studio's board
    for (i = 0; i < 12; i++) { q = 24 + i * 11.5; if (Math.abs(q - 85) > 11 && q < 156) across('lindsay', q, 'zigzag', 7.2, i); }
    for (i = 0; i < 8; i++) { q = 96 + i * 12; across('lane', 88 + i * 7.4, 'zigzag', 7.4, i + 2); if (q < 156) across('college', q, 'scallop', 8.4, i); }
    [-100, -84, -36, -20, 30, 70].forEach(function (u, i) { across('college', u, 'scallop', 8.4, i + 1); });
    [96, 118, 140, -110, -84, -34, -12, 34, 58].forEach(function (u, i) { across('mg', u, 'scallop', 9.6, i); });
    [-140, -110, -50, -28, 28, 48, 104, 124].forEach(function (z, i) { across('free', z, i % 2 ? 'zigzag' : 'scallop', 8.2, i); });
    // Gates of lights, after Chandannagar's panels. art: which picture (see _art/panels.html).
    P.panels.push({ x: TITLE.x, z: TITLE.z, v: 0, half: ROAD.park.hw + PAVE, art: 'title', y: 6.1 });
    P.panels.push({ x: 118, z: -75, v: 0, half: ROAD.park.hw + PAVE, art: 'fare', y: 6.1 }, { x: 34, z: 5, v: 0, half: ROAD.lindsay.hw + PAVE, art: 'fish', y: 6.1 }, { x: 10, z: 112, v: 1, half: ROAD.chow.hw + PAVE, art: 'peacock', y: 6.6 }, { x: 85, z: -118, v: 1, half: ROAD.free.hw + PAVE, art: 'lotus', y: 6.1 }, { x: 134, z: 75, v: 0, half: ROAD.mg.hw + PAVE, art: 'train', y: 6.6 }, { x: 52, z: 150, v: 0, half: ROAD.college.hw + PAVE, art: 'kites', y: 6.1 });
    if (P.party) {   // a gate of its own at the Chowringhee end, and paper stars on a wire over both kerbs, from lamp to lamp
      P.lines = P.lines.filter(function (l) { return l.z !== -75 || Math.abs(l.x - 26.6) > 9; }); P.panels.push({ x: 26.6, z: -75, v: 0, half: ROAD.park.hw + PAVE, art: P.party, y: 6.1 });
      [-67.65, -82.35].forEach(function (z, s) { [[25, 48.75], [48.75, 72.5], [97.5, 125], [125, 152.5]].forEach(function (e, i) { var l = { x0: e[0], x1: e[1], z: z, y: 5.15, sag: .95, hue: i * 2 + s, stars: [] }; for (var j = i === 1 ? 1 : 0; j < 5; j++) { var t = (j + .5) / 5, x = e[0] + (e[1] - e[0]) * t; l.stars.push([x, l.y - l.sag * (1 - Math.pow(2 * t - 1, 2)), (l.hue + j) % 5]); P.lights.push({ x: x, y: 3.7, z: z, c: PAPER[(l.hue + j) % 5], k: 2.2, r: 9 }); } P.strands.push(l); }); });
    }
    [[57.6, -67.0, 0, -1], [106, -83.0, 0, 1], [61, 13.2, 0, -1], [-2.4, -36.6, 1, 0], [-61, -153.4, 0, -1]].forEach(function (s) { prop('balloons', s[0], s[1], s[2], s[3], .8, .8, { caps: !!P.party }); P.lights.push({ x: s[0] + s[2] * 1.2, y: 3.2, z: s[1] + s[3] * 1.2, c: WARM, k: 1.6, r: 8 }); });
    var PLIGHT = { title: Y, fare: Y, fish: C, peacock: G, lotus: R, train: B, kites: R, christmas: Y, newyear: Y };   // the greeting is in white and yellow bulbs
    P.panels.forEach(function (p) { var c = PLIGHT[p.art]; [-6, 0, 6].forEach(function (u) { [-1, 1].forEach(function (s) { P.lights.push({ x: p.x + (p.v ? u : s * 1.2), y: 8.6, z: p.z + (p.v ? s * 1.2 : u), c: c, k: p.art === 'title' ? 13 : 9, r: 26 }); }); }); [-1, 1].forEach(function (s) { var d = s * (p.half - 1.5); P.solid.push({ x: p.x + (p.v ? d : 0), z: p.z + (p.v ? 0 : d), r: .5, t: 2 }); }); });

    /* ---------- light from shops, signs and garlands ---------- */
    P.buildings.forEach(function (o) {
      o.faces.forEach(function (w) {
        w.shops.forEach(function (s) {
          if (!s.open) return; var c = SHOPLIGHT[s.kind], u = s.s + s.w / 2; P.lights.push({ x: w.ox + w.tx * u + w.nx * .5, y: 2.1, z: w.oz + w.tz * u + w.nz * .5, c: c, k: 7.5, r: 13, nx: w.nx, nz: w.nz });
          if (s.board >= 0) P.lights.push({ x: w.ox + w.tx * u + w.nx * .7, y: 3.9, z: w.oz + w.tz * u + w.nz * .7, c: BOARDLIGHT[s.board], k: 2.6, r: 10, nx: w.nx, nz: w.nz });
        });
        w.ups.forEach(function (u) { P.lights.push({ x: w.ox + w.tx * u.s + w.nx * 1.3, y: u.y + 2.2, z: w.oz + w.tz * u.s + w.nz * 1.3, c: UPLIGHT[u.k], k: 7, r: 17 }); });
      });
      if (o.special === 'studio') { P.lights.push({ x: o.x0 - 3, y: 13, z: -75, c: Y, k: 26, r: 34, nx: -1, nz: 0 }); }
      if (o.bill) { var w = wall(o, o.bill.f); P.lights.push({ x: w.ox + w.tx * w.len / 2 + w.nx * 2.5, y: o.h + 2, z: w.oz + w.tz * w.len / 2 + w.nz * 2.5, c: [1, .92, .78], k: 7, r: 15 }); }
    });
    var HUE = [R, Y, G, B];
    P.lines.forEach(function (l) { [-.55, 0, .55].forEach(function (t, i) { P.lights.push({ x: l.x + (l.v ? t * l.half : 0), y: l.y - 1.4, z: l.z + (l.v ? 0 : t * l.half), c: HUE[(l.hue + i) % 4], k: l.kind === 'zigzag' ? 2.6 : 3.4, r: 15 }); }); });
    [[-20, -22], [20, -22], [-20, 22], [20, 22], [0, -26], [0, 26], [-30, 0], [30, 0]].forEach(function (d) { P.lights.push({ x: P.memorial.x + d[0], y: 1.6, z: P.memorial.z + d[1], c: [1, .88, .70], k: 27, r: 40 }); });
    [[0, 15], [0, -15], [15, 0], [-15, 0]].forEach(function (d) { P.lights.push({ x: P.memorial.x + d[0], y: 15, z: P.memorial.z + d[1], c: [1, .90, .74], k: 46, r: 30 }); }); P.lights.push({ x: P.monument.x + 5, y: 3, z: P.monument.z, c: [1, .92, .78], k: 34, r: 38 }, { x: P.monument.x - 5, y: 3, z: P.monument.z, c: [1, .92, .78], k: 34, r: 38 }, { x: P.pier.x - 6, y: 5, z: P.pier.z, c: C, k: 12, r: 22 }, { x: P.pier.x - 22, y: 5, z: P.pier.z, c: Y, k: 12, r: 24 }, { x: P.pier.x + 3, y: 9, z: P.pier.z, c: C, k: 16, r: 24 });
    // The station: white tubes under the porch, warm floodlights on the brick above it, red from the name on the roof.
    for (i = 0; i < 9; i++) { q = P.station.z - 32 + i * 8; P.lights.push({ x: P.station.x + 2.9, y: 4.3, z: q, c: [.82, 1, .92], k: 13, r: 15 }, { x: P.station.x + 2.4, y: 6.1, z: q, c: [1, .62, .30], k: 18, r: 17, nx: -1, nz: 0 }); }
    [-1, 1].forEach(function (s) { [[12.6, 25], [17, 19]].forEach(function (l) { P.lights.push({ x: P.station.x + 4.6, y: l[0], z: P.station.z + s * 25.5, c: [1, .70, .40], k: l[1], r: 15 }); }); P.lights.push({ x: P.station.x + 5, y: 16.4, z: P.station.z + s * 9, c: [1, .17, .17], k: 34, r: 36 }); });
    P.boards = [{ art: 'pier', x: P.pier.x + 3.36, y: 6.62, z: P.pier.z, h: -Math.PI / 2, w: 8.0 }, { art: 'arrows', x: P.pier.x + 3.4, y: 4.4, z: P.pier.z, h: -Math.PI / 2, w: 3.6 }, { art: 'pier', x: P.blade.x, y: 5.62, z: P.blade.z - .13, h: 0, w: 5.5 }, { art: 'pier', x: P.blade.x, y: 5.62, z: P.blade.z + .13, h: Math.PI, w: 5.5 }, { art: 'arrows', x: P.blade.x, y: 4.42, z: P.blade.z - .13, h: 0, w: 2.9, flip: 1 }, { art: 'arrows', x: P.blade.x, y: 4.42, z: P.blade.z + .13, h: Math.PI, w: 2.9 }, { art: 'fair', x: -6, y: 6.4, z: P.wheel.z, h: -Math.PI / 2, w: 9.4 }, { art: 'studio', x: 174.0, y: 4.3 + 3 * 3.45 + .7, z: -75, h: Math.PI / 2, w: 7.6 }, { art: 'hire', x: 173.98, y: 8.59, z: -75, h: Math.PI / 2, w: 16 }, { art: 'howrah', x: P.station.x + 1.1, y: 14.3, z: P.station.z, h: -Math.PI / 2, w: 33 }];
    P.lights.push({ x: P.wheel.x + 6, y: 12, z: P.wheel.z, c: R, k: 30, r: 40 }, { x: P.wheel.x - 6, y: 12, z: P.wheel.z, c: B, k: 24, r: 40 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { P.lights.push({ x: P.pitch.x + s[0] * 24, y: 8.5, z: P.pitch.z + s[1] * 17, c: [.86, .95, 1], k: 34, r: 34 }); }); [-15, 0, 15].forEach(function (x) { [-8, 8].forEach(function (z) { P.lights.push({ x: P.pitch.x + x, y: 12, z: P.pitch.z + z, c: [.86, .95, 1], k: 30, r: 27 }); }); });

    /* ---------- who goes where ---------- */
    // Traffic keeps left and only turns left, so each ring hugs the block on its left and no two cross.
    function ring(x0, x1, z0, z1, off, cut) { var a = [x0 - off, z0 - off], b = [x1 + off, z1 + off], c = cut || 5; return corner([[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]], c); }
    function corner(p, c) {   // round the corners of a loop
      var out = []; for (var i = 0; i < p.length; i++) { var a = p[(i + p.length - 1) % p.length], b = p[i], d = p[(i + 1) % p.length], la = Math.hypot(a[0] - b[0], a[1] - b[1]), ld = Math.hypot(d[0] - b[0], d[1] - b[1]), k = Math.min(c, la / 2, ld / 2), s = [b[0] + (a[0] - b[0]) / la * k, b[1] + (a[1] - b[1]) / la * k], e = [b[0] + (d[0] - b[0]) / ld * k, b[1] + (d[1] - b[1]) / ld * k]; for (var j = 0; j <= 6; j++) { var t = j / 6, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); } }
      return out;
    }
    // An evening crowd on Park Street, on both sides of each block of it. n: how many parties, of one to four people each.
    [-65.6, -84.4].forEach(function (z) { [[23.5, 76.5, 9], [93.5, 158, 8]].forEach(function (e) { P.crowds.push({ path: [[e[0], z - .15], [e[1], z - .15], [e[1], z + .15], [e[0], z + .15]], n: e[2] }); }); });
    // Ground plans read anticlockwise from above: along the south side eastwards, then north. The block stays on the left.
    P.blocks.forEach(function (b) {
      if (b.kind === 'city') { P.rings.push({ id: b.id, path: ring(b.x0, b.x1, b.z0, b.z1, b.id === 'bw' || b.id === 'be' ? 2.4 : 3.6, 6), n: b.id[0] === 'b' ? 4 : 5 }); P.walks.push({ id: b.id, path: ring(b.x0, b.x1, b.z0, b.z1, -2.75, 1.5), n: Math.round((STREET[b.sides.s].walkers + STREET[b.sides.n].walkers + STREET[b.sides.e].walkers + STREET[b.sides.w].walkers) * .72) }); }
      if (b.kind === 'maidan') P.rings.push({ id: 'maidan', path: ring(b.x0, b.x1, b.z0, b.z1, 3.4, 7), n: 9 });
    });
    P.walks.push({ id: 'east', path: [[173.6, -166], [173.6, 150], [173.9, 150], [173.9, -166]], n: 20 }, { id: 'north', path: [[-130, 158.6], [165, 158.6], [165, 158.9], [-130, 158.9]], n: 30 }, { id: 'south', path: [[-130, -174], [165, -174], [165, -174.3], [-130, -174.3]], n: 16 }, { id: 'strand', path: [[-140.5, -160], [-140.5, 60], [-140.9, 60], [-140.9, -160]], n: 18 }, { id: 'fair', path: ring(-34, -5, -49.4, -40.6, .6, 2), n: 16 }, { id: 'bridgeN', path: [[-290, 84.6], [-150, 84.6], [-150, 84.9], [-290, 84.9]], n: 9 }, { id: 'bridgeS', path: [[-290, 65.4], [-150, 65.4], [-150, 65.1], [-290, 65.1]], n: 9 }, { id: 'station', path: [[-337.0, 43.5], [-337.0, 106.5], [-337.9, 106.5], [-337.9, 43.5]], n: 30 }, { id: 'rank', path: [[-332, 50.4], [-307, 50.4], [-307, 51.6], [-332, 51.6]], n: 9 });
    // Over the bridge, round the station's island and back, turning in the mouth of Strand Road.
    P.rings.push({ id: 'bridge', path: corner([[-329.5, 71.4], [-329.5, 102.4], [-304, 102.4], [-304, 78.6], [-137, 78.6], [-133, 80.6], [-129, 75], [-133, 69.4], [-137, 71.4]], 5), n: 11 });
    var T = P.blocks.filter(function (b) { return b.id === 'c03'; })[0]; P.tram = { path: ring(T.x0, T.x1, T.z0, T.z1, 4.9, 9), n: 2 };
    P.tramRoads = [['mg', T.x0 - 4.9, T.x1 + 4.9], ['college', T.x0 - 4.9, T.x1 + 4.9], ['chow', T.z0 - 4.9, T.z1 + 4.9], ['free', T.z0 - 4.9, T.z1 + 4.9]];
    P.block = T;
    return P;
  }

  root.Plan = { make: make, season: season, eve: function (ms) { var n = date(ms); return n === 1231 || n === 101; }, PAPER: PAPER, rng: rng, SHEET: SHEET, STREET: STREET, ROADS: ROADS, ROAD: ROAD, PLACES: PLACES, UPLIGHT: UPLIGHT, BOARDLIGHT: BOARDLIGHT, SHOPLIGHT: SHOPLIGHT, HUE: [R, Y, G, B], PAVE: PAVE, DEEP: DEEP };
})(typeof self !== 'undefined' ? self : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Plan;
