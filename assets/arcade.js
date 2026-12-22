/* The game-select stage on the home page. One game is on the stage at a time, running by itself behind its title.
   Play grows it to the full screen; Close, Esc or the back button brings the page back.
   Framed games talk with postMessage: we send { klgGame: 'attract' | 'play' | 'pause' | 'resume' },
   they send { klgGame: 'ready' | 'over', score, best } and { klgExit: true }. */
(function () {
  'use strict';
  const stage = document.querySelector('[data-stage]');
  if (!stage) return;
  const doc = document.documentElement;
  const tabs = [...stage.querySelectorAll('[role=tab]')];
  const panes = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
  const rest = [document.querySelector('.top'), ...document.querySelectorAll('main > section:not([data-stage])'), document.querySelector('.end'), stage.querySelector('.pick')];
  let now = 0, playing = false, near = true;

  const frame = p => p.querySelector('iframe');
  const tell = (p, word) => { const f = frame(p); if (f && f.contentWindow) f.contentWindow.postMessage({ klgGame: word }, '*'); };
  function wake(p) {
    const f = frame(p);
    if (f && !f.src) f.src = f.dataset.src;
  }
  // The page's own colour rests while a game covers it.
  function rests() { window.klgHold = near && panes[now].hasAttribute('data-solid') && panes[now].classList.contains('live'); }

  function best(id, n) {
    const el = stage.querySelector('[data-best="' + id + '"]');
    if (el && n > 0) { el.textContent = id === 'arrow-bay' ? n + ' of 6 piers cleared' : 'Your best: ' + (id === 'last-fare' ? '₹' : '') + Math.round(n).toLocaleString('en-IN'); }
  }
  function bests() {
    tabs.forEach(t => { try { best(t.dataset.game, +localStorage.getItem(t.dataset.key) || 0); } catch (e) { /* private mode */ } });
  }

  function choose(i, focus) {
    if (i !== now) tell(panes[now], 'pause');
    now = i;
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; });
    panes.forEach((p, j) => { p.hidden = j !== i; });
    if (focus) tabs[i].focus();
    wake(panes[i]); tell(panes[i], 'resume');
    dispatchEvent(new Event('klg-layout')); rests();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { if (i === now && !stage.dataset.fresh) play(); else choose(i); delete stage.dataset.fresh; });
    t.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); choose((i + d + tabs.length) % tabs.length, true); }
    });
  });

  function play() {
    if (playing) return;
    playing = true;
    scrollTo({ top: 0, behavior: 'instant' });
    doc.classList.add('playing');
    rest.forEach(el => { if (el) el.inert = true; });
    try { history.pushState({ klg: 1 }, ''); } catch (e) { /* framed preview */ }
    const p = panes[now], f = frame(p);
    wake(p); tell(p, 'play');
    dispatchEvent(new Event('klg-layout'));
    const into = f || p.querySelector('canvas');
    if (into) setTimeout(() => { into.focus({ preventScroll: true }); if (f) try { f.contentWindow.focus(); } catch (e) { /* other origin */ } }, 60);
  }
  function close(back) {
    if (!playing) return;
    playing = false;
    doc.classList.remove('playing');
    rest.forEach(el => { if (el) el.inert = false; });
    tell(panes[now], 'attract');
    if (!back) try { if (history.state && history.state.klg) history.back(); } catch (e) { /* framed preview */ }
    dispatchEvent(new Event('klg-layout')); bests();
    panes[now].querySelector('[data-go]').focus({ preventScroll: true });
  }
  stage.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', play));
  stage.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => close()));
  addEventListener('popstate', () => close(true));
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  addEventListener('message', e => {
    const i = panes.findIndex(p => frame(p) && frame(p).contentWindow === e.source), d = e.data;
    if (i < 0 || !d) return;
    if (d.klgGame === 'ready') { panes[i].classList.add('live'); tell(panes[i], playing && i === now ? 'play' : i === now && near ? 'attract' : 'pause'); rests(); }
    if (d.klgGame === 'over') best(tabs[i].dataset.game, d.best || d.score);
    if (d.klgExit && i === now) close();
  });
  addEventListener('klg-best', e => best('arrow-bay', e.detail));

  new IntersectionObserver(es => {
    near = es[es.length - 1].intersectionRatio > 0.4;
    tell(panes[now], near ? 'resume' : 'pause'); rests();
  }, { threshold: [0, 0.4, 0.8] }).observe(stage);

  // Links such as /#arrow-bay put that game on the stage.
  function fromHash() {
    const i = tabs.findIndex(t => '#' + t.dataset.game === location.hash || (location.hash === '#play' && t.dataset.game === 'arrow-bay'));
    if (i >= 0) { choose(i); scrollTo({ top: 0, behavior: 'instant' }); }
    return i >= 0;
  }
  addEventListener('hashchange', fromHash);
  bests();
  if (!fromHash()) choose(0);
})();
