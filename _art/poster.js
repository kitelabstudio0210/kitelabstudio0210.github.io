/* Takes the still pictures of the first screen: the posters shown while the street is being built, one pair for
   an ordinary evening, one for Christmas and one for the New Year, and the picture used when somebody shares the link.
   node _art/poster.js [folder] [part of a name]   (needs Playwright; writes PNGs to the folder, or /tmp/posters) */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), OUT = process.argv[2] || '/tmp/posters', ONLY = process.argv[3];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
// The same moment as the first picture the live street draws, so that one fades into the other.
const AT = .35, SHOTS = [['', '2027-03-01'], ['christmas-', '2026-12-23'], ['newyear-', '2026-12-31']].flatMap(([s, day]) => [['street-' + s + 'wide', 1920, 1080, 1, false, day], ['street-' + s + 'tall', 430, 932, 2.5, true, day]]).concat([['og', 1200, 630, 1, false, '2027-03-01']]);

const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(ROOT, u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(0, async () => {
  fs.mkdirSync(OUT, { recursive: true }); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(SHOTS.filter(s => !ONLY || s[0] === ONLY).map(async ([name, width, height, scale, touch, day]) => {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: touch, hasTouch: touch }), page = await ctx.newPage(); page.on('pageerror', e => console.log(name, e.message));
    // Best quality, software drawing allowed, and a clock that only moves when it is told to.
    await page.addInitScript(() => {
      localStorage.setItem('kl-soft', '1'); localStorage.setItem('kl-level', '0'); let queue = [], id = 0, now = 0; const real = performance.now.bind(performance);
      window.requestAnimationFrame = f => { queue.push([++id, f]); if (!window.__hub) setTimeout(() => { const l = queue; queue = []; l.forEach(e => e[1](real())); }, 0); return id; }; window.cancelAnimationFrame = i => { queue = queue.filter(e => e[0] !== i); };
      performance.now = () => window.__hub ? now : real(); window.pump = n => { while (n--) { now += 1000 / 30; const l = queue; queue = []; l.forEach(e => e[1](now)); } };
    });
    await page.goto('http://localhost:' + server.address().port + '/?day=' + day); await page.waitForFunction('window.__hub', null, { timeout: 60000 });
    await page.addStyleTag({ content: 'body>*:not(#city){display:none!important}' });
    await page.evaluate(n => { const S = __hub.S, draw = S.draw; let last; S.draw = f => { last = f; }; pump(n); S.draw = draw; last.cube = 6; draw(last); draw(last); last.cube = 1; pump(1); S.gl.finish(); }, Math.round(AT * 30));
    await page.screenshot({ path: path.join(OUT, name + '.png') }); console.log(name, 'done'); await ctx.close();
  }));
  await browser.close(); server.close();
});
