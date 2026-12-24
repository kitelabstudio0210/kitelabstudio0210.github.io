/* Portraits of the eight people who mind the shops, taken of the same modelled people who walk the street:
   waist up, against green, cut out and laid side by side on black for the bottom row of rooms.webp.
   node _art/keepers.js [out.png]   (needs Playwright; make.py runs it for you) */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), OUT = process.argv[2] || '/tmp/keepers.png';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
// kind, size, which way they face, what they look like (see dress() in sim.js), then shirt, legs, skin, second cloth. No green clothes: that is the cloth behind them.
const FAIR = [.42, .235, .135], WHEAT = [.36, .19, .10], BROWN = [.27, .135, .068], DARK = [.19, .092, .046], BLACK = [.03, .03, .04], CREAM = [.64, .60, .50];
const WHO = [
  ['man', 1.00, .22, 4 + 128, [.60, .60, .57], BLACK, WHEAT, [.20, .05, .035]], ['sari', .95, -.20, 8 + 16, [.62, .58, .50], BLACK, BROWN, [.46, .02, .03]],
  ['man', 1.02, -.26, 0, [.34, .04, .05], BLACK, BROWN, [.4, .3, .1]], ['kurta', .98, .18, 16 + 256 + 64, [.62, .60, .52], CREAM, FAIR, [.16, .07, .04]],
  ['miss', .95, .24, 0, [.06, .13, .42], BLACK, WHEAT, [.62, .36, .04]], ['man', .97, -.16, 8 + 16 + 4 + 1024 + 128, [.34, .42, .58], BLACK, WHEAT, [.05, .06, .14]],
  ['sari', .93, .20, 0, [.52, .05, .22], BLACK, DARK, [.60, .42, .06]], ['man', 1.01, -.22, 4, [.62, .34, .05], BLACK, DARK, [.3, .3, .3]]
];
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(ROOT, u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(0, async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error(String(e)); process.exitCode = 1; });
  await page.addInitScript(() => { localStorage.setItem('kl-soft', '1'); localStorage.setItem('kl-level', '0'); let queue = [], id = 0, now = 0; window.requestAnimationFrame = f => { queue.push([++id, f]); if (!window.__hub) setTimeout(() => { const l = queue; queue = []; l.forEach(e => e[1](performance.now())); }, 0); return id; }; window.cancelAnimationFrame = i => { queue = queue.filter(e => e[0] !== i); }; window.pump = n => { while (n--) { now += 1000 / 30; const l = queue; queue = []; l.forEach(e => e[1](now)); } }; });
  await page.goto('http://localhost:' + server.address().port + '/?day=2027-03-01'); await page.waitForFunction('window.__hub', null, { timeout: 60000 }); await page.evaluate(() => pump(4)); await page.waitForFunction("['man1', 'kurta1', 'sari1', 'miss1'].every(k => __hub.S.movers[k])", null, { timeout: 60000 });
  const url = await page.evaluate(who => {
    const S = __hub.S, draw = S.draw, V = __hub.V, X = 40, Y = 300, Z = -71.4; let f; S.draw = g => { f = g; }; pump(4); const gl = S.gl, W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, T = 256, WIDE = .64 / .90;   // each is 64 cm across and from 90 cm to 1.80 m off the floor
    const row = document.createElement('canvas'); row.width = T * who.length; row.height = T; const g = row.getContext('2d'), one = document.createElement('canvas'); one.width = one.height = T * 2; const o = one.getContext('2d', { willReadFrequently: true });
    who.forEach(([kind, size, turn, look, a, b, c, d], i) => {
      Object.keys(f.movers).forEach(k => { f.movers[k] = []; }); f.movers[kind + '1'] = [X, Y, Z, -Math.PI / 2 + turn, size, 8 * look + .001, 0, 0, a[0], a[1], a[2], d[0], b[0], b[1], b[2], d[1], c[0], c[1], c[2], d[2]];
      Object.assign(f, { eye: [X - 6, Y + 1.35, Z], yaw: Math.PI / 2, pitch: 0, roll: 0, tan: .45 / 6, slide: [0, 0], cab: null, door: null, above: 1, fog: [0, .62, 0], reach: 9999, night: [.34, .32, .29], sparks: [], shades: [], beams: [], rain: 0, fade: 1, lift: 1, rush: 0, time: 3 + i * 1.7 }); draw(f); draw(f); gl.finish();
      o.clearRect(0, 0, T * 2, T * 2); o.drawImage(gl.canvas, 0, 0, W, H, 0, 0, T * 2, T * 2); const p = o.getImageData(0, 0, T * 2, T * 2), q = p.data;
      // Green out; whatever is left is at least dark grey, because black is where the shop shows through.
      for (let k = 0; k < q.length; k += 4) { const m = Math.max(q[k], q[k + 2]), key = Math.max(0, Math.min(1, (q[k + 1] - m - 14) / 60)); if (q[k + 1] > m + 6) q[k + 1] = m + 6; for (let j = 0; j < 3; j++) q[k + j] = Math.max(q[k + j], 26); q[k + 3] = 255 * (1 - key); }
      o.putImageData(p, 0, 0); g.drawImage(one, T * (1 - WIDE), 0, T * 2 * WIDE, T * 2, i * T, 0, T, T);
    });
    const flat = document.createElement('canvas'); flat.width = row.width; flat.height = T; const h = flat.getContext('2d'); h.fillStyle = '#000'; h.fillRect(0, 0, flat.width, T); h.drawImage(row, 0, 0); return flat.toDataURL('image/png');
  }, WHO);
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log('saved', OUT); await browser.close(); server.close();
});
