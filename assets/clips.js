/* Gameplay clips play only while they are on screen; Hue Drift loads when asked for. */
(function () {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = document.querySelector('[data-play]');
  if (play) play.addEventListener('click', () => {
    const f = document.createElement('iframe'); f.src = '/games/hue-drift/play.html'; f.title = 'Hue Drift'; f.allow = 'autoplay';
    play.closest('.hole').replaceChildren(f); f.addEventListener('load', () => { try { f.contentWindow.focus(); } catch (e) { /* ignore */ } });
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !calm) e.target.play().catch(() => {}); else e.target.pause(); }));
  document.querySelectorAll('video[data-loop]').forEach(v => io.observe(v));
})();
