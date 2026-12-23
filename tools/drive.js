/* Drives the home page's city in Node, with no page and no graphics, and fails if the taxi gets lost, a passenger
   can't be taken where they ask, or traffic can't get round a stopped taxi. Takes about twenty-five seconds.

   node tools/drive.js            Run it after any change to assets/city/plan.js or sim.js.
   node tools/drive.js places     Only one part: places, riders or traffic.
   node tools/drive.js riders christmas     The same with Park Street dressed up (christmas or newyear). */
globalThis.Plan = require('../assets/city/plan.js');
const Sim = require('../assets/city/sim.js'), P = Plan.make(process.argv[3]), EAST = Math.PI / 2;
let wrong = 0;
const only = process.argv[2], part = (name, title) => (!only || only === name) && (console.log(title), true);
const say = (ok, what) => { if (!ok) wrong++; console.log((ok ? '  ok  ' : 'WRONG ') + what); };
const world = opt => { const n = {}, W = Sim.create(P, Object.assign({ on: (k, d) => { n[k] = (n[k] || 0) + 1; } }, opt)); W.n = n; return W; };
const drive = (W, most) => { let t = 0; while (W.auto && t < most) { W.step(1 / 60); t += 1 / 60; } return t; };
const until = (W, done, most) => { for (let t = 0; t < most && !done(); t += 1 / 60) W.step(1 / 60); return done(); };

if (part('places', 'The taxi finds its own way to every place on the map')) {
  const W = world(); W.put(36, -71.6, EAST);
  for (const key of [...Object.keys(W.SPOTS), 'hue-drift']) {
    const s = W.SPOTS[key]; W.go(s.x, s.z, s.name, key); const t = drive(W, 200), off = Math.hypot(W.taxi.x - s.x, W.taxi.z - s.z);
    say(!W.auto && off < 12, s.name + ', ' + t.toFixed(0) + ' s, ' + off.toFixed(1) + ' m away'); W.stop();
  }
  say((W.n.bump || 0) < 12, 'bumps on the way round: ' + (W.n.bump || 0));
}

if (part('riders', 'Six passengers are picked up, taken where they asked, and pay')) {
  const W = world();
  for (let i = 0; i < 6; i++) {
    const q = W.waiting.find(w => w.story) || W.waiting[0], road = W.route(W.taxi.x, W.taxi.z, q.x, q.z, W.taxi.h), end = road[road.length - 2];
    W.go(q.x - (q.x - end[0]) * .45, q.z - (q.z - end[1]) * .45, q.who); drive(W, 150);
    const rode = until(W, () => W.fare && W.fare.state === 'ride', 14), paid = W.n.paid || 0; let to = null;
    if (rode) { to = W.fare.spot; W.go(to.x, to.z, to.name); drive(W, 200); until(W, () => !W.fare, 3); }
    say(rode && (W.n.paid || 0) > paid, q.who + (to ? ' to ' + to.name : ' never got in'));
  }
}

if (part('traffic', 'Traffic goes round the taxi when it is left standing')) for (const [name, x, z] of [['first screen, computer', 52, -71], ['first screen, phone', 39, -74], ['middle of the lane', 60, -73], ['by the kerb', 60, -70]]) {
  const W = world({ story: 0 }), seen = new Set(), past = new Set(), idle = { gas: 0, brake: 0, turn: 0, hand: false, boost: false }; let stood = 0; W.put(x, z, EAST);
  for (let i = 0; i < 30 * 90; i++) {
    W.step(1 / 30, idle);
    W.cars.forEach((c, j) => { const f = c.x - x; if (Math.abs(c.z - z) > 4.5 || Math.abs(c.h - EAST) > .5) return; if (f < -5 && f > -20) seen.add(j); if (f > 6 && f < 20 && seen.delete(j)) past.add(j + ' ' + i); if (f < 0 && f > -14 && c.v < .3) stood += 1 / 30; });
  }
  say(past.size > 3 && stood < 20, name + ': ' + past.size + ' cars went by, ' + stood.toFixed(0) + ' s spent stuck behind');
}

console.log(wrong ? wrong + ' things went wrong' : 'All good');
process.exit(wrong ? 1 : 0);
