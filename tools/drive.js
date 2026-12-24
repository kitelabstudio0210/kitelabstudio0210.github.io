/* Drives the home page's city in Node, with no page and no graphics, and fails if the taxi gets lost, a passenger
   can't be taken where they ask, the taxi stays stuck
   against a wall, or traffic can't get round a stopped taxi. Takes about half a minute.

   node tools/drive.js            Run it after any change to assets/city/plan.js or sim.js.
   node tools/drive.js places     Only one part: places, riders, stuck or traffic.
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

if (part('riders', 'Eight passengers get in, are taken where they asked, pay and get out')) {
  const W = world(); W.put(51.7, -71, EAST); let stopped = 0, watched = 0;
  for (let i = 0; i < 8; i++) {
    // Every other one is found waving at the kerb. The rest walk over to the taxi by themselves.
    const q = W.next(), waves = i % 2 && !q.still; if (waves) { const road = W.route(W.taxi.x, W.taxi.z, q.x, q.z, W.taxi.h), end = road[road.length - 2]; W.go(q.x - (q.x - end[0]) * .45, q.z - (q.z - end[1]) * .45, q.who, 'fare'); drive(W, 150); } else W.come();
    let t = 0; const in_ = until(W, () => { t += 1 / 60; return W.fare && W.fare.state === 'ride'; }, 14), who = in_ ? W.fare.who : q.who, paid = W.n.paid || 0; let to = null, out = false;
    if (in_) { to = W.fare.spot; W.go(to.x, to.z, to.name); for (let k = 0; W.auto && k < 200 * 30; k++) { W.step(1 / 30); watched += 1 / 30; if (Math.abs(W.taxi.v) < .3) stopped += 1 / 30; } out = until(W, () => !W.fare, 5); }
    say(in_ && out && (W.n.paid || 0) > paid && !W.hold && W.taxi.door < 1, who + (waves ? ', waving, ' : ', ') + (to ? 'in after ' + t.toFixed(1) + ' s, to ' + to.name : 'never got in'));
  }
  say(stopped / watched < .12, 'standing still for ' + Math.round(stopped / watched * 100) + '% of the time on the way');
}

if (part('stuck', 'Nose against a shop, the taxi gets itself out')) for (const [name, x, z, h] of [['Park Street, north side', 40, -70, 0], ['Park Street, south side', 40, -80, Math.PI], ['a corner', 88, -30, EAST], ['Lindsay Street', 60, 4, Math.PI], ['College Street', 60, 150, .2]]) {
  const W = world(), on = { gas: 1, brake: 0, turn: 0, hand: false, boost: false }; let t = 0, held = 0; W.put(x, z, h); W.waiting.length = 0; W.come = () => null;
  for (; t < 20; t += 1 / 30) { W.step(1 / 30, on); if (t > 1.5 && Math.abs(W.taxi.v) > 6) held += 1 / 30; else held = 0; if (held > .8) break; } say(t < 16, name + ': away after ' + t.toFixed(1) + ' s');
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
