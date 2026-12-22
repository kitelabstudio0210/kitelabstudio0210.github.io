"""Makes games/hue-drift/play.html from Hue Drift's own build. Run: python3 tools/huedrift.py <kite-lab-products>/mobile/hue-drift/www/index.html
The rules and drawing are the game's. This copy is painted for night, to sit in the dark site, talks to the page that frames it, and has no ad button."""
import pathlib, sys
s = pathlib.Path(sys.argv[1]).read_text()
def r(a, b, n=1):
    global s
    assert s.count(a) >= 1, a
    s = s.replace(a, b, n)
# Night colours: the truck's pink becomes aubergine, and the board goes from marigold to dark with a marigold name.
r("PINK = '#d3146b', PINK_DEEP = '#a90e55', PINK_LINE = '#bf1160'", "PINK = '#d3146b', PINK_DEEP = '#120819', PINK_LINE = '#2c1236', NIGHT = '#200c29'")
r("g.fillStyle = PINK; g.fillRect(0, 0, W, H);", "g.fillStyle = NIGHT; g.fillRect(0, 0, W, H);")
r('content="#d3146b"', 'content="#200c29"')
r("height:100%;background:var(--pink)", "height:100%;background:#200c29")
r("no-repeat,var(--marigold);display:grid", "no-repeat,#3a1047;color:var(--cream);display:grid")
r("'#f7b30c', '#eda500'", "'#431552', '#4e1c5e'")
r("color:var(--pink);-webkit-text-stroke", "color:var(--marigold);-webkit-text-stroke")
r(".big{color:var(--blue);", ".big{color:var(--marigold);")
r("border:3px solid var(--ink);background:var(--blue);color:#fff;", "border:3px solid var(--ink);background:var(--marigold);color:var(--ink);")
r("button:hover{background:#2c40c4}button:active{background:#19267f}", "button:hover,button:active{background:var(--cream)}")
r("outline:4px solid var(--ink)", "outline:4px solid var(--cream)")
r("</head>", '<meta name="robots" content="noindex">\n</head>')
# The page that frames the game: messages in hub.js.
r("(() => {\n  const A = HDArt,", "(() => {\n  const say = m => { if (parent !== self) parent.postMessage(m, '*'); };\n  const A = HDArt,")
r("turned = 0; play(); }", "turned = 0; play(); say({ klgGame: 'start' }); }")
r("parts = []; revived = false; miss", "parts = []; revived = true; miss")
r("board('end');\n  }", "board('end'); say({ klgGame: 'over', score, best });\n  }")
r("  addEventListener('keydown', e => {\n", "  addEventListener('message', e => { if (e.source === parent && e.data && e.data.klgGame === 'play' && state === 'menu') reset(); });\n  addEventListener('keydown', e => {\n    if (e.key === 'Escape') { say({ klgExit: true }); return; }\n")
r(".then(() => requestAnimationFrame(loop));", ".then(() => { requestAnimationFrame(loop); say({ klgGame: 'ready' }); });")
out = pathlib.Path(__file__).resolve().parent.parent / 'games/hue-drift/play.html'
out.write_text(s); print(out.stat().st_size, 'bytes')
