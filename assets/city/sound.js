/* Everything you hear, made on the spot with Web Audio: the engine, wet tyres, rain,
   horns, tram bells, the drums at the fair and the radio in the taxi. No recordings. */
(function (root) {
  'use strict';
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  var HORNS = { me: [392, 494, .5, 'sawtooth'], amby: [370, 466, .36, 'sawtooth'], hatch: [440, 554, .26, 'square'], auto: [660, 0, .13, 'square'], bus: [311, 392, .6, 'sawtooth'], mini: [349, 523, .34, 'sawtooth'] };
  // The radio's own tune, made for this street: Khamaj, six beats to the bar, on a dotara.
  // Steps above middle Sa in semitones; a dash holds, a dot rests. Two notes to the beat.
  var TUNE = ('7 - 9 10 9 7  5 - 4 5 7 -  4 - 5 4 2 0  2 - - . 0 2  4 - 5 7 9 -  10 9 7 5 4 5  7 - 5 4 2 4  0 - - - . . ' +
    '7 - 9 11 12 -  14 - 12 11 12 -  10 - 9 7 9 10  9 7 - - 5 7  4 - 5 7 10 9  7 5 4 - 2 0  2 4 5 4 2 -  0 - - - . . ').trim().split(/\s+/);
  // Old songs for the end of the year, all long out of copyright, on the same strings. Auld Lang Syne is the one
  // everybody in Kolkata knows as Tagore's "Purano shei diner katha", so it comes round all year.
  // Each: steps to the bar, seconds a step, semitones up, the notes.
  var SONGS = {
    own: [6, .341, 0, TUNE], pause: [6, .341, 0, '. '.repeat(48).trim().split(' ')],
    silent: [6, .345, 0, '7 - - 9 7 -  4 - - - - -  7 - - 9 7 -  4 - - - - -  14 - - - 14 -  11 - - - - -  12 - - - 12 -  7 - - - - -  9 - - - 9 -  12 - - 11 9 -  7 - - 9 7 -  4 - - - - -  9 - - - 9 -  12 - - 11 9 -  7 - - 9 7 -  4 - - - - -  14 - - - 14 -  17 - - 14 11 -  12 - - - - -  16 - - - - -  12 - 7 - 4 -  7 - - 5 2 -  0 - - - - -  0 - - . . .'.split(/\s+/)],
    jingle: [8, .172, 12, '4 - 4 - 4 - - -  4 - 4 - 4 - - -  4 - 7 - 0 - - 2  4 - - - - - - -  5 - 5 - 5 - - 5  5 - 4 - 4 - 4 4  4 - 2 - 2 - 4 -  2 - - - 7 - - -  4 - 4 - 4 - - -  4 - 4 - 4 - - -  4 - 7 - 0 - - 2  4 - - - - - - -  5 - 5 - 5 - - 5  5 - 4 - 4 - 4 4  7 - 7 - 5 - 2 -  0 - - - - - . .'.split(/\s+/)],
    purano: [8, .285, 12, '. . . . . . -5 -  0 - - 0 0 - 4 -  2 - - 0 2 - 4 -  0 - - 0 4 - 7 -  9 - - - - - 9 -  7 - - 4 4 - 0 -  2 - - 0 2 - 4 -  0 - - -3 -3 - -5 -  0 - - - - - 9 -  7 - - 4 4 - 0 -  2 - - 0 2 - 9 -  7 - - 4 4 - 7 -  9 - - - - - 12 -  7 - - 4 4 - 0 -  2 - - 0 2 - 4 -  0 - - -3 -3 - -5 -  0 - - - - - . .'.split(/\s+/)]
  }, LISTS = { '': ['own', 'own', 'pause', 'purano', 'pause'], christmas: ['jingle', 'jingle', 'pause', 'silent', 'own', 'pause'], newyear: ['purano', 'pause', 'own', 'jingle', 'pause'] };

  function create(opt) {
    var ac = opt && opt.context || null, out, bus, street, eng, hiss, wet, rain, patter, slide, fair, radio, on = true, shut = false, noise, t0 = 0, S = { list: LISTS[''], song: 0, gear: 0, rpm: 900, beat: 0, next: 0, note: 0, far: 0, tune: 0 };
    function node(kind, set, to) { var n = ac['create' + kind](); for (var k in set) if (n[k] && n[k].setValueAtTime) n[k].value = set[k]; else n[k] = set[k]; if (to) n.connect(to); return n; }
    function gain(v, to) { return node('Gain', { gain: v }, to); }
    function sample(secs, fn) { var b = ac.createBuffer(1, Math.ceil(ac.sampleRate * secs), ac.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = fn(i / ac.sampleRate, i); return b; }
    function loop(buf, to, rate) { var s = node('BufferSource', { buffer: buf, loop: true }, to); s.playbackRate.value = rate || 1; s.start(0, Math.random() * buf.duration * .5); return s; }
    function set(p, v, k) { p.setTargetAtTime(v, ac.currentTime, k || .08); }

    function resume() { var p = ac.resume && ac.resume(); if (p && p.catch) p.catch(function () { }); }   // it may have to wait for the next tap
    function wake() {
      if (ac && out) { if (ac.state !== 'running' && !shut) resume(); return true; }
      try { ac = ac || new (root.AudioContext || root.webkitAudioContext)(); } catch (e) { return false; }
      out = gain(on ? 1 : 0, ac.destination); bus = node('DynamicsCompressor', { threshold: -16, ratio: 5, attack: .004, release: .18 }, out); noise = sample(2.2, function () { return Math.random() * 2 - 1; });
      street = { g: gain(1, bus) }; street.f = node('BiquadFilter', { type: 'lowpass', frequency: 19000, Q: .4 }, street.g);   // everything outside the taxi comes through here, so that from the driver's seat it can come through glass
      // Four cylinders, none quite the same: sixteen strokes on a loop, sped up and slowed down.
      var amp = [], R = 31; for (var i = 0; i < 16; i++) amp.push(.72 + Math.random() * .28 - (i % 4 === 2 ? .16 : 0)); var stroke = sample(16 / R, function (t) { var n = Math.floor(t * R), u = t * R - n, q = u / R; return amp[n % 16] * (Math.sin(q * 6.283 * 74) * Math.exp(-u * 3.4) * .75 + Math.sin(q * 6.283 * 173 + 1) * Math.exp(-u * 6) * .34 + (Math.random() * 2 - 1) * Math.exp(-u * 9) * .24); });
      eng = { g: gain(0, bus) }; eng.f = node('BiquadFilter', { type: 'lowpass', frequency: 420, Q: .8 }, node('BiquadFilter', { type: 'highpass', frequency: 58, Q: .7 }, eng.g)); eng.s = loop(stroke, eng.f, .86);
      hiss = { g: gain(0, street.f) }; hiss.f = node('BiquadFilter', { type: 'bandpass', frequency: 520, Q: .6 }, hiss.g); loop(noise, hiss.f); wet = gain(0, street.f); loop(noise, node('BiquadFilter', { type: 'highpass', frequency: 3400 }, wet), 1.1);
      slide = { g: gain(0, street.f) }; slide.f = node('BiquadFilter', { type: 'bandpass', frequency: 1250, Q: 3.2 }, slide.g); loop(noise, slide.f, .8); rain = gain(0, street.f); loop(noise, node('BiquadFilter', { type: 'highpass', frequency: 2500 }, rain), .7);
      // Rain on the tin roof: a hundred and ten drops on a loop, no two alike.
      var drops = []; for (i = 0; i < 110; i++) drops.push([Math.random() * 3.6, 900 + Math.random() * 1700, .25 + Math.random() * Math.random() * .75]); drops.sort(function (a, b) { return a[0] - b[0]; }); var first = 0; patter = gain(0, bus); loop(sample(3.7, function (t) { while (first < drops.length && t - drops[first][0] > .05) first++; var a = 0; for (var j = first; j < drops.length && drops[j][0] <= t; j++) { var u = t - drops[j][0]; a += Math.sin(u * 6.283 * drops[j][1]) * Math.exp(-u * 150) * drops[j][2]; } return a; }), patter, 1);
      fair = { g: gain(0, street.f) }; fair.f = node('BiquadFilter', { type: 'lowpass', frequency: 900 }, fair.g); radio = { g: gain(0, bus) }; var top = radio.t = node('BiquadFilter', { type: 'lowpass', frequency: 3300 }, radio.g); radio.f = node('BiquadFilter', { type: 'highpass', frequency: 260 }, top); S.next = S.tune = ac.currentTime + .3; t0 = ac.currentTime; return true;
    }

    /* ---------- single sounds ---------- */
    function tone(o) { // f, to (glide), d, v, type, at, out
      var t = o.at || ac.currentTime, g = gain(0, o.out || bus), s = node('Oscillator', { type: o.type || 'sine' }, g); s.frequency.setValueAtTime(o.f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || o.d)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + o.d); s.start(t); s.stop(t + o.d + .02);
    }
    function puff(o) { var t = o.at || ac.currentTime, g = gain(0, o.out || bus), f = node('BiquadFilter', { type: o.type || 'bandpass', frequency: o.f, Q: o.q || .8 }, g), s = node('BufferSource', { buffer: noise }, f); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v, t + (o.a || .003)); g.gain.exponentialRampToValueAtTime(.0001, t + o.d); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.d); s.start(t, Math.random()); s.stop(t + o.d + .02); }
    function bell(f, d, v, at, o) { [[1, 1], [2.01, .5], [2.76, .34], [4.07, .16], [5.43, .09]].forEach(function (p) { tone({ f: f * p[0], d: d / (.6 + p[0] * .4), v: v * p[1], at: at, out: o }); }); }
    function side(x, v) { var g = gain(v, null); if (ac.createStereoPanner) { var p = node('StereoPanner', { pan: cl(x, -1, 1) }, street.f); g.connect(p); } else g.connect(street.f); return g; }
    function toot(kind, x, v, held) {
      var h = HORNS[kind] || HORNS.hatch, t = ac.currentTime, o = side(x, v), f = node('BiquadFilter', { type: 'lowpass', frequency: kind === 'auto' ? 3800 : 2300, Q: .5 }, o); function one(at, d) { [h[0], h[1]].forEach(function (q) { if (!q) return; [-3, 4].forEach(function (c) { var g = gain(0, f), s = node('Oscillator', { type: h[3], detune: c }, g); s.frequency.value = q; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.30, at + .012); g.gain.setValueAtTime(.30, at + d - .03); g.gain.linearRampToValueAtTime(0, at + d); s.start(at); s.stop(at + d + .02); }); }); }
      if (kind === 'auto') { one(t, h[2]); one(t + .19, h[2] * 1.4); } else if (kind === 'mini' || kind === 'bus') { one(t, .16); one(t + .22, h[2]); } else one(t, held || h[2] * (.7 + Math.random() * .6));
    }
    function ting(x, v) { var o = side(x, v), t = ac.currentTime; bell(1244, .8, .22, t, o); bell(1244, 1.1, .26, t + .21, o); }
    var PLAY = {
      coin: function () { var t = ac.currentTime; bell(1568, .34, .045, t); bell(2093, .5, .05, t + .06); }, near: function () { var t = ac.currentTime; bell(784, .5, .05, t); bell(1175, .7, .05, t + .1); },
      latch: function () { var t = ac.currentTime; puff({ f: 2600, to: 1500, d: .035, v: .16, at: t }); tone({ f: 300, to: 210, d: .05, v: .12, at: t + .015 }); puff({ f: 900, to: 620, d: .20, v: .05, at: t + .05 }); },
      door: function () { var t = ac.currentTime; tone({ f: 120, to: 62, d: .16, v: .34, at: t }); puff({ f: 700, to: 240, d: .13, v: .20, at: t }); bell(2349, .9, .045, t + .34); }, paid: function () { var t = ac.currentTime; tone({ f: 110, to: 60, d: .14, v: .26, at: t }); [0, .09, .17, .24, .33].forEach(function (d, i) { bell([1568, 1760, 2093, 2349, 2637][i], .4, .032, t + .16 + d); }); },
      bump: function (d) { var k = cl(d.force / 11, .12, 1), t = ac.currentTime; tone({ f: 105, to: 40, d: .26, v: .5 * k, at: t }); puff({ type: 'lowpass', f: 1500, to: 260, d: .2, v: .42 * k, at: t }); if (d.what === 'post') bell(410, .7, .10 * k, t); else if (d.what === 'stall') [.03, .09, .16, .21].forEach(function (a) { puff({ f: 900 + Math.random() * 1600, q: 3, d: .06, v: .22 * k, at: t + a }); }); else if (d.what === 'car') { bell(233, .3, .06 * k, t); puff({ f: 3200, q: 1.4, d: .22, v: .09 * k, at: t + .02 }); } },
      snap: function () { var t = ac.currentTime; puff({ f: 3600, q: 1.2, d: .035, v: .30, at: t }); puff({ f: 2300, q: 1.4, d: .05, v: .24, at: t + .075 }); },
      kick: function () { tone({ f: 170, to: 58, d: .17, v: .5 }); puff({ f: 1100, d: .05, v: .2 }); }, goal: function () { var t = ac.currentTime; for (var i = 0; i < 26; i++) puff({ f: 700 + Math.random() * 1500, q: 2.4, d: .22 + Math.random() * .5, a: .06, v: .035, at: t + Math.random() * 1.3 }); [2093, 2217].forEach(function (f) { tone({ f: f, d: .5, v: .03, type: 'square', at: t + .05 }); }); },
      star: function () { var t = ac.currentTime; [659, 784, 988, 1319].forEach(function (f, i) { bell(f, .9, .06, t + i * .1); }); }, no: function () { tone({ f: 170, to: 130, d: .18, v: .12, type: 'triangle' }); }, tap: function () { bell(988, .16, .03); },
      rocket: function (d) { var t = ac.currentTime, v = d && d.v || .3; puff({ type: 'lowpass', f: 420, to: 60, d: 1.1, v: v, at: t }); for (var i = 0; i < 9; i++) puff({ f: 2600 + Math.random() * 2600, d: .05, v: v * .16, at: t + .25 + Math.random() * .6 }); }
    };

    /* ---------- drums and radio ---------- */
    // The dhak of a puja pandal: a deep skin, a sharp stick, and a brass plate.
    var DHAK = 'B..s..B.s.B.s.ssB..s..B.sBsBssss'.split('');
    function dhak() { while (S.next < ac.currentTime + .28) { var t = S.next, k = DHAK[S.beat % 32], a = S.beat % 8 === 0 ? 1.15 : 1; if (k === 'B') { tone({ f: 138, to: 66, glide: .07, d: .34, v: .55 * a, at: t, out: fair.f }); puff({ f: 420, d: .05, v: .18, at: t, out: fair.f }); } else if (k === 's') { puff({ f: 2100, q: 1.2, d: .055, v: .24 * a, at: t, out: fair.f }); tone({ f: 330, to: 250, d: .06, v: .12, at: t, out: fair.f }); } if (S.beat % 4 === 2) bell(1108, .22, .05, t, fair.f); S.beat++; S.next += 60 / 126 / 4; } }
    // A plucked string: a burst of noise that goes round and round and loses its edge.
    var strings = {}; function pluck(n) { return strings[n] || (strings[n] = (function () { var f = 196 * Math.pow(2, n / 12), N = Math.floor(ac.sampleRate / f), r = new Float32Array(N), i; for (i = 0; i < N; i++) r[i] = Math.random() * 2 - 1; for (var p = 0; p < 2; p++) for (i = 0; i < N; i++) r[i] = (r[i] + r[(i + 1) % N]) / 2; var k = 0; return sample(1.5, function (t) { var a = r[k], b = r[(k + 1) % N]; r[k] = (a * .52 + b * .48) * .9965; k = (k + 1) % N; return a * Math.min(1, t * 400) * Math.exp(-t * 1.5); }); })()); }
    function string(n, at, v) { var g = gain(v, radio.f), s = node('BufferSource', { buffer: pluck(n) }, g), f = 196 * Math.pow(2, n / 12); s.playbackRate.value = f * (Math.floor(ac.sampleRate / f) - .48) / ac.sampleRate; s.start(at); }
    function song() {
      while (S.tune < ac.currentTime + .3) {
        var q = SONGS[S.list[S.song % S.list.length]], t = S.tune, i = S.note, n = q[3][i], six = q[0] === 6, b = i % q[0]; if (n !== '-' && n !== '.') string(+n + q[2], t + Math.random() * .012, .5 * (b === 0 ? 1.1 : .85) * (q[2] ? .8 : 1));
        if (b === 0) { string(-12, t, .34); tone({ f: 98, to: 82, d: .3, v: .17, at: t, out: radio.f }); } if (b === (six ? 3 : 4)) string(-5, t, .24); if (six ? b === 4 || i % 12 === 2 : b % 4 === 2) puff({ f: 760, q: 5, d: .07, v: .20, at: t, out: radio.f }); if (q === SONGS.jingle && !(b % 2)) bell(2637, .16, .035, t, radio.f);
        if (i % (six ? 12 : 16) === 0) [0, 7].forEach(function (d) { tone({ f: 196 * Math.pow(2, d / 12 - 1), d: 2.6, a: .7, v: .035, type: 'triangle', at: t, out: radio.f }); });
        S.tune += q[1]; if (++S.note >= q[3].length) { S.note = 0; S.song++; }
      }
    }

    // Put a car into reverse in this town and it plays you a tune on a very small loudspeaker. Nearly always this one.
    // Steps from the A above middle C in semitones, a sixteenth note each; a dot rests.
    var BACK = '7 6 7 6 7 2 5 3 0 . . -9 -5 0 2 . . -5 -1 2 3 . . -5'.split(' ');
    function backing() { while (S.back < ac.currentTime + .25) { var n = BACK[S.step++ % BACK.length]; if (n !== '.') tone({ f: 880 * Math.pow(2, n / 12), d: .19, v: .065, type: 'square', at: S.back, out: street.f }); S.back += .148; } }

    /* ---------- every frame ---------- */
    // s: v, gas, slip, air, rough, rain, drive (true while the engine should run), fair (metres to the drums), radio
    function frame(dt, s) {
      if (!ac || !out) return; if (shut) return; var v = Math.abs(s.v || 0), live = s.drive ? 1 : 0, TOPS = [6.2, 11.2, 17, 30], g = S.gear;
      if (g < 3 && v > TOPS[g] * .90) S.gear++; else if (g > 0 && v < TOPS[g - 1] * .66) S.gear--; if (S.gear !== g) S.lull = .16; S.lull = Math.max(0, (S.lull || 0) - dt); var want = 780 + (s.gas || 0) * 260 + v / TOPS[S.gear] * 2900; S.rpm += (want - S.rpm) * Math.min(1, dt * 7);
      set(eng.s.playbackRate, S.rpm / 60 * 2 / 31, .04); set(eng.f.frequency, 300 + S.rpm * .22 + (s.gas || 0) * 380); set(eng.g.gain, live * (.13 + (s.gas || 0) * (.17 - v * .0035) + v * .001) * (S.lull > 0 ? .45 : 1), .06);
      set(hiss.g.gain, live * cl(v / 26, 0, 1) * (s.rough ? .20 : .09)); set(hiss.f.frequency, (s.rough ? 240 : 380) + v * 26); set(wet.gain, live * cl(v / 24, 0, 1) * .032); set(slide.g.gain, live * cl(((s.slip || 0) - 1.6) / 6, 0, 1) * .24, .05); set(rain.gain, (s.rain || 0) * .022, .4);
      var near = cl(1 - (s.fair === undefined ? 999 : s.fair) / 130, 0, 1); set(fair.g.gain, near * near * .5, .3); set(fair.f.frequency, 380 + near * near * 5200, .3); if (near > 0) dhak(); else S.next = ac.currentTime + .1;
      if (s.party) S.list = LISTS[s.party]; set(radio.g.gain, live && s.radio ? (s.cab ? .50 : .36) * (1 - near * .8) : 0, .6); if (live && s.radio) song(); else S.tune = ac.currentTime + .1;
      // With the windows up the street goes dull, the radio opens out, rain drums on the roof and the wipers knock at each end.
      var shutIn = s.cab ? 1 : 0; if (S.cab !== shutIn) { S.cab = shutIn; set(street.f.frequency, shutIn ? 950 : 19000, .10); set(street.g.gain, shutIn ? .82 : 1, .10); set(radio.t.frequency, shutIn ? 5600 : 3300, .10); set(radio.f.frequency, shutIn ? 150 : 260, .10); } set(patter.gain, shutIn * (s.rain || 0) * .085, .25);
      if (shutIn && s.wipe && s.wipe !== S.wipe) { puff({ type: 'lowpass', f: 520, to: 190, d: .30, a: .05, v: .045 }); tone({ f: 104, to: 66, d: .07, v: .075 }); } S.wipe = s.wipe;
      if (live && s.v < -1) backing(); else { S.step = 0; S.back = ac.currentTime + .12; }
      // Somebody is always hooting somewhere.
      S.far -= dt; if (S.far < 0 && s.city) { S.far = 2.5 + Math.random() * 6; toot(['amby', 'hatch', 'auto', 'bus'][Math.floor(Math.random() * 4)], Math.random() * 2 - 1, .016 + Math.random() * .02); }
    }
    return {
      wake: wake, frame: frame, on: function (v) { on = v; if (out) set(out.gain, v ? 1 : 0, .03); },
      play: function (n, d) { if (ac && out && on && !shut && PLAY[n]) PLAY[n](d || {}); }, horn: function (kind, x, v) { if (ac && out && on && !shut) { if (kind === 'tram') ting(x, v * 1.4); else toot(kind, x, v); } },
      hush: function (v) { shut = v; if (ac && ac.suspend) { if (v) ac.suspend(); else resume(); } }, get ready() { return !!out; }
    };
  }
  root.Sound = { create: create };
})(typeof self !== 'undefined' ? self : globalThis);
