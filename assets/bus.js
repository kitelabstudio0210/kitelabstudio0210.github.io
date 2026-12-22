/* Drives the bus: page scroll moves it past the window; the straps, riders and body react to how hard it pulls. */
(function () {
  'use strict';
  const doc = document.documentElement, ride = document.querySelector('.ride'), stage = document.querySelector('.stage'), bus = document.querySelector('.bus');
  if (!bus) return;
  const street = document.querySelector('.street'), kerb = document.querySelector('.kerb');
  const wheels = [...document.querySelectorAll('.wheel img')], links = [...document.querySelectorAll('.board li a')];
  const stops = links.map(a => document.getElementById(a.hash.slice(1)));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  doc.classList.remove('no-js');

  // Flecked paint, baked once into a small tile.
  const g = document.createElement('canvas'); g.width = g.height = 220;
  const x = g.getContext('2d'), px = x.createImageData(220, 220);
  for (let i = 0; i < px.data.length; i += 4) { const v = 222 + Math.random() * 33; px.data[i] = px.data[i + 1] = px.data[i + 2] = v; px.data[i + 3] = 255; }
  x.putImageData(px, 0, 0);
  for (let i = 0; i < 46; i++) { x.strokeStyle = 'rgba(90,90,110,' + Math.random() * 0.16 + ')'; x.lineWidth = 0.6; const y = Math.random() * 220, a = Math.random() * 200; x.beginPath(); x.moveTo(a, y); x.lineTo(a + 20 + Math.random() * 60, y + Math.random() * 2 - 1); x.stroke(); }
  g.toBlob(b => { if (b) stage.style.setProperty('--grain', 'url(' + URL.createObjectURL(b) + ')'); });

  let max = 0, still = false, pos = 0, vel = 0, sway = 0, spin = 0, seen = -1;
  function measure() {
    still = innerHeight < 540;
    doc.classList.toggle('still', still);
    max = Math.max(0, bus.scrollWidth - stage.clientWidth);
    ride.style.height = still ? '' : 'calc(var(--stage) + ' + max + 'px)';
  }
  const target = () => still ? stage.scrollLeft : Math.min(max, Math.max(0, scrollY - ride.offsetTop));
  function leftOf(el) { let n = 0; while (el && el !== bus) { n += el.offsetLeft; el = el.offsetParent; } return n; }
  function drive(el, smooth) {
    const to = Math.min(max, Math.max(0, leftOf(el) - Math.max(0, (stage.clientWidth - el.offsetWidth) * (stage.clientWidth > 760 ? 0.12 : 0.5))));
    const o = { behavior: smooth && !calm ? 'smooth' : 'instant' };
    if (still) { o.left = to; stage.scrollTo(o); } else { o.top = to + ride.offsetTop; scrollTo(o); }
  }
  function mark(p) {
    let n = -1; const mid = p + stage.clientWidth * 0.55;
    stops.forEach((s, i) => { if (s && leftOf(s) <= mid) n = i; });
    if (p >= max - 4) n = stops.length - 1;
    if (n === seen) return; seen = n;
    links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }
  let last = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const p = target(), v = (p - pos) / dt, pull = v - vel;
    vel += (v - vel) * Math.min(1, dt * 14); const moved = p !== pos; pos = p;
    if (!still && moved) {
      bus.style.transform = 'translate3d(' + -p + 'px,0,0)';
    }
    if (moved) {
      street.style.transform = 'translate3d(' + -((p * 0.32) % 1200 * street.offsetHeight / 720 % (1200 * street.offsetHeight / 720)) + 'px,0,0)';
      kerb.style.transform = 'translate3d(' + -((p * 1.18) % 240) + 'px,0,0)';
      stage.style.setProperty('--far', p * 0.62 + 'px');
      mark(p);
    }
    if (!calm) {
      spin += (-70 * sway - 5 * spin + Math.max(-900, Math.min(900, pull * 0.5))) * dt; sway += spin * dt;
      sway = Math.max(-34, Math.min(34, sway));
      if (Math.abs(sway) > 0.02 || Math.abs(spin) > 0.1) stage.style.setProperty('--sway', sway.toFixed(2) + 'deg');
      if (!still && Math.abs(vel) > 8) bus.style.transform = 'translate3d(' + -p + 'px,' + (Math.sin(p / 37) * Math.min(2.4, Math.abs(vel) / 500)).toFixed(2) + 'px,0)';
    }
    if (moved) wheels.forEach(w => { w.style.transform = 'rotate(' + (-p / (w.offsetWidth / 2) * 57.3) + 'deg)'; });
    requestAnimationFrame(frame);
  }

  const alias = { play: 'arrow-bay', main: 'main' };
  function go(hash, smooth) { const id = hash.slice(1), el = document.getElementById(alias[id] || id); if (!el || !bus.contains(el)) return false; drive(el, smooth); return true; }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || a.classList.contains('skip')) return;
    if (go(a.hash, true)) { e.preventDefault(); history.replaceState(null, '', a.hash); }
  });
  // Keyboard users tab along the bus; bring whatever they land on into view.
  bus.addEventListener('focusin', e => {
    if (!e.target.matches(':focus-visible')) return;
    const r = e.target.getBoundingClientRect();
    if (r.left < 8 || r.right > innerWidth - 8) drive(e.target, false);
  });
  // Find-in-page and screen readers scroll the stage itself; pass that on to the bus.
  stage.addEventListener('scroll', () => {
    const d = stage.scrollLeft; if (still || !d) return;
    stage.scrollLeft = 0; scrollTo({ top: scrollY + d, behavior: 'instant' });
  });
  addEventListener('hashchange', () => go(location.hash, false));
  let wide = innerWidth;
  addEventListener('resize', () => { const f = max ? target() / max : 0, turned = innerWidth !== wide; wide = innerWidth; measure(); if (turned && !still) scrollTo(0, ride.offsetTop + f * max); pos = -1; seen = -1; });
  measure(); pos = -1;
  document.fonts && document.fonts.ready.then(() => { measure(); if (location.hash) go(location.hash, false); });
  requestAnimationFrame(frame);

  // While a game is being played the rest of the bus steps back; leaving it brings everything up again.
  let from = 0;
  function quiet(bay) {
    bus.querySelectorAll('.bay.on').forEach(b => b.classList.remove('on'));
    if (bay) bay.classList.add('on');
    bus.classList.toggle('playing', !!bay); from = target();
  }
  const gameIn = el => { const h = el && el.closest && el.closest('.hole'); return h && (el.closest('canvas,iframe')) ? h.closest('.bay') : null; };
  addEventListener('pointerdown', e => quiet(gameIn(e.target)));
  addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) quiet(gameIn(e.target)); });
  addEventListener('blur', () => setTimeout(() => { const b = gameIn(document.activeElement); if (b) quiet(b); }));
  const left = () => { if (bus.classList.contains('playing') && Math.abs(target() - from) > 90) quiet(null); };
  addEventListener('scroll', left, { passive: true }); stage.addEventListener('scroll', left, { passive: true });

  // The horn: two reeds a third apart, pressed twice.
  let ac;
  document.querySelectorAll('[data-horn]').forEach(b => b.addEventListener('click', () => {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      [[0, 0.16], [0.24, 0.5]].forEach(([at, len]) => [392, 494].forEach(f => {
        const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
        o.type = 'sawtooth'; o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.05, t + 0.02); v.gain.setValueAtTime(0.05, t + len - 0.04); v.gain.linearRampToValueAtTime(0, t + len);
        o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
      }));
    } catch (e) { /* no audio */ }
    spin += 60;
  }));

  const kite = document.querySelector('.kitefly'), shout = document.querySelector('[data-shout]');
  if (kite) kite.addEventListener('click', () => {
    if (kite.classList.contains('cut')) return;
    kite.classList.add('cut'); shout.textContent = 'Bhokatta! Another one is going up.';
    setTimeout(() => kite.classList.remove('cut'), 3400);
  });
})();
