/* Gameplay clips play only while they are on screen; Hue Drift loads when asked for. */
(function () {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (location.hash === '#play') location.replace('#arrow-bay');
  const play = document.querySelector('[data-play]');
  if (play) play.addEventListener('click', () => {
    const f = document.createElement('iframe'); f.src = '/games/hue-drift/play.html'; f.title = 'Hue Drift'; f.allow = 'autoplay';
    play.closest('.hole').replaceChildren(f); f.addEventListener('load', () => { try { f.contentWindow.focus(); } catch (e) { /* ignore */ } });
  });
  // The rooftop shout: every colour at once.
  const cry = document.querySelector('[data-cry]');
  if (cry) cry.addEventListener('click', () => {
    const r = cry.getBoundingClientRect();
    for (let i = 0; i < 12; i++) setTimeout(() => dispatchEvent(new CustomEvent('klg-ink', { detail: { x: r.left + r.width * ((i * 0.37) % 1), y: r.top + r.height * (0.2 + (i * 0.61) % 0.7), hue: i % 4, force: 1.7 } })), i * 45);
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !calm) e.target.play().catch(() => {}); else e.target.pause(); }));
  document.querySelectorAll('video[data-loop]').forEach(v => io.observe(v));
})();
