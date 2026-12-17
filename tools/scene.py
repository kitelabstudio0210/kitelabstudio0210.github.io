"""Draws the Kolkata river scene for the home page hero as inline SVG.
Run: python3 tools/scene.py  (rewrites the block between the scene markers in index.html)."""
import random, math, re, pathlib
random.seed(7)
W, H = 1600, 900
HZ = 662          # river line
DECK = 628        # bridge deck
out = []
a = out.append
def f(v): return ('%.1f' % v).rstrip('0').rstrip('.')

a(f'<svg class="scene" viewBox="0 0 {W} {H}" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">')
a('<defs><clipPath id="sky"><rect width="1600" height="%d"/></clipPath>' % HZ)
a('<linearGradient id="str" gradientUnits="userSpaceOnUse" x1="0" y1="560" x2="0" y2="900"><stop offset="0" stop-color="#5c3d2e" stop-opacity=".55"/><stop offset="1" stop-color="#5c3d2e" stop-opacity="0"/></linearGradient><clipPath id="span"><rect x="700" y="0" width="1000" height="%d"/></clipPath></defs>' % (DECK + 2))

# sky: flat poster bands, warm afternoon haze
for y, c in [(0, '#f7e6cb'), (300, '#f6ddb9'), (430, '#f4d2a6'), (530, '#f1c693'), (600, '#eebb82')]:
    a(f'<rect y="{y}" width="{W}" height="{HZ - y}" fill="{c}"/>')
# sun behind the suspended span
a('<circle cx="1195" cy="565" r="150" fill="#f6d7a6" opacity=".55"/><circle cx="1195" cy="565" r="92" fill="#fff2d9"/>')
# clouds that drift
a('<g class="drift" fill="#fbeedb">')
for x, y, w in [(180, 140, 260), (330, 162, 140), (760, 236, 320), (880, 258, 170), (1260, 120, 230), (60, 330, 200), (1380, 300, 150)]:
    a(f'<rect x="{x}" y="{y}" width="{w}" height="14" rx="7"/>')
a('</g>')

# far bank: Kolkata roofs behind the bridge
def skyline(x0, x1, base, lo, hi, col, extras=True):
    p = [f'M{x0} {base}']
    x = x0
    while x < x1:
        w = random.randint(14, 46); h = random.randint(lo, hi)
        top = base - h
        p.append(f'L{x} {top}')
        kind = random.random()
        if extras and kind < .12:  # dome
            p.append(f'L{x + w * .2:.0f} {top}A{w * .3:.0f} {w * .3:.0f} 0 0 1 {x + w * .8:.0f} {top}')
        elif extras and kind < .2:  # clock tower
            p.append(f'L{x + w * .35:.0f} {top}L{x + w * .35:.0f} {top - 26}L{x + w * .5:.0f} {top - 34}L{x + w * .65:.0f} {top - 26}L{x + w * .65:.0f} {top}')
        elif extras and kind < .45:  # black rooftop water tank
            tx = x + random.randint(3, max(4, w - 12))
            p.append(f'L{tx} {top}L{tx} {top - 7}L{tx + 9} {top - 7}L{tx + 9} {top}')
        p.append(f'L{x + w} {top}')
        x += w
    p.append(f'L{x1} {base}Z')
    a(f'<path d="{"".join(p)}" fill="{col}"/>')
skyline(0, 1600, HZ, 10, 46, '#e8bf98')
skyline(0, 1600, HZ, 4, 24, '#dfb08c', extras=False)

# traffic on the deck, behind the near truss
a('<g class="traffic" clip-path="url(#span)">')
cars = [('#f5b82e', 9, 26, 0), ('#f5b82e', 9, 31, -9), ('#c84b3b', 20, 38, -20), ('#f5b82e', 9, 24, -14), ('#6c8f86', 13, 34, -4), ('#f5b82e', 9, 28, -22)]
for i, (c, w, dur, dl) in enumerate(cars):
    rev = i % 2
    h = 6 if w < 12 else 9
    cls = 'car rev' if rev else 'car'
    a(f'<rect class="{cls}" style="animation-duration:{dur}s;animation-delay:{dl}s" x="700" y="{DECK - h - 1}" width="{w}" height="{h}" rx="1.5" fill="{c}"/>')
a('</g>')

# Howrah Bridge: cantilever truss, drawn as a hazy silhouette
BR = '#bf8670'
X0, TL, CL, MID, CR, TR, X1 = 700, 905, 1040, 1195, 1350, 1485, 1700
PEAK = 448
def top(x):
    if x <= TL:  # anchor arm rising to the tower
        u = (x - X0) / (TL - X0); return DECK - 26 - (DECK - 26 - PEAK) * (u ** 1.15)
    if x <= CL:  # cantilever arm sweeping down
        u = (x - TL) / (CL - TL); return PEAK + (DECK - 52 - PEAK) * (1 - (1 - u) ** 1.7)
    if x <= CR:  # suspended span, gentle arch
        u = (x - CL) / (CR - CL); return DECK - 52 - 22 * math.sin(math.pi * u)
    if x <= TR:
        u = (x - CR) / (TR - CR); return PEAK + (DECK - 52 - PEAK) * (1 - u ** 1.7)
    u = (x - TR) / (X1 - TR); return PEAK + (DECK - 26 - PEAK) * (u ** 1.15)
xs = []
x = X0
step = 18.5
while x <= X1 + .1:
    xs.append(x); x += step
for t in (TL, CL, CR, TR):
    xs.append(t)
xs = sorted(set(round(v, 1) for v in xs))
g = [f'<g fill="none" stroke="{BR}" stroke-linejoin="round" clip-path="url(#sky)">']
chord = 'M' + ' L'.join(f'{f(x)} {f(top(x))}' for x in xs)
g.append(f'<path d="{chord}" stroke-width="5"/>')
g.append(f'<path d="M{X0 - 20} {DECK}H{X1}" stroke-width="7"/>')
g.append(f'<path d="M{X0 - 20} {DECK - 9}H{X1}" stroke-width="2.4"/>')
web = []
for i, x in enumerate(xs):
    web.append(f'M{f(x)} {f(top(x))}V{DECK}')
    if i + 1 < len(xs):
        x2 = xs[i + 1]
        if i % 2 == 0: web.append(f'M{f(x)} {f(top(x))}L{f(x2)} {DECK}')
        else: web.append(f'M{f(x)} {DECK}L{f(x2)} {f(top(x2))}')
g.append(f'<path d="{"".join(web)}" stroke-width="1.8"/>')
# a second, fainter truss (the far side of the bridge) for depth
g.append(f'<path d="{chord}" stroke-width="2.2" opacity=".45" transform="translate(9 -6)"/>')
g.append('</g>')
a(''.join(g))
# towers and river piers
for t in (TL, TR):
    a(f'<path d="M{t - 12} {PEAK - 26}h24v{DECK - PEAK + 26}h-24z" fill="{BR}"/>')
    a(f'<path d="M{t - 4} {PEAK - 40}h8v16h-8z" fill="{BR}"/>')
    a(f'<path d="M{t - 22} {DECK}h44l6 {HZ - DECK + 4}h-56z" fill="#b57c69"/>')
# far boats
a('<g fill="#b68471"><path d="M300 671h54l-6 6h-44z"/><path d="M312 663h24v8h-24z"/><path d="M470 669h26l-4 4h-20z"/></g>')

# river: bands from sky-lit to the teal the rest of the site sits on
for y, c in [(HZ, '#c9bda2'), (676, '#a9b39e'), (700, '#86a499'), (742, '#628f8c'), (800, '#447d81'), (860, '#33707a')]:
    a(f'<rect y="{y}" width="{W}" height="{H - y}" fill="{c}"/>')
# bridge and sun in the water
a('<g opacity=".16" fill="#7a5145">')
for t in (TL, TR):
    for j in range(9):
        w = 40 - j * 3 + random.randint(-4, 4)
        a(f'<rect x="{t - w / 2:.0f}" y="{HZ + 6 + j * 11}" width="{w}" height="6" rx="3"/>')
a('</g>')
a('<g class="glint" fill="#fff2d9">')
for i in range(12):
    w = random.randint(26, 120) * (1 - i / 16)
    y = HZ + 8 + i * 11 + random.randint(0, 4)
    x = 1195 - w / 2 + random.randint(-18, 18)
    a(f'<rect x="{x:.0f}" y="{y}" width="{w:.0f}" height="3" rx="1.5" style="animation-delay:{-i * .37:.2f}s"/>')
a('</g>')
# moving ripples
a('<g class="ripples" fill="none" stroke="#e8efe6" stroke-linecap="round">')
for row, (y, op, sw) in enumerate([(712, .2, 2), (760, .17, 2.4), (818, .14, 2.8), (874, .12, 3)]):
    d = []
    for k in range(-2, 22):
        x = k * 96 + (row % 2) * 48 + random.randint(-10, 10)
        d.append(f'M{x} {y + random.randint(-6, 6)}q14 -8 28 0')
    a(f'<path class="r{row % 2}" d="{"".join(d)}" stroke-width="{sw}" opacity="{op}"/>')
a('</g>')
# a ferry launch crossing far out, and a country boat (nouka) with its cane hood
a('<g class="ferry"><g transform="translate(0 0)"><path d="M0 703h96l-10 11H8z" fill="#3e5b5b"/><path d="M10 690h72v13H10z" fill="#e9dcc4"/><path d="M10 701h72v2H10z" fill="#3e8a83"/><path d="M18 693h8v6h-8zM32 693h8v6h-8zM46 693h8v6h-8zM60 693h8v6h-8z" fill="#9db6ad"/><path d="M28 682h40v8H28z" fill="#d9cbb1"/><path d="M60 672h5v10h-5z" fill="#3e5b5b"/></g></g>')
a('<g class="nouka"><path d="M-6 792q70 22 150 0q-8 12-20 16H14q-12-4-20-16z" fill="#2f4744"/>'
  '<path d="M34 792q0-30 34-30q34 0 34 30z" fill="#8a6a46"/><path d="M40 792q0-24 28-24q28 0 28 24" fill="none" stroke="#6a4e30" stroke-width="2.5"/>'
  '<path d="M118 793v-38" stroke="#2f4744" stroke-width="5" stroke-linecap="round"/><circle cx="118" cy="749" r="5.5" fill="#2f4744"/>'
  '<path d="M134 744 104 818" stroke="#2f4744" stroke-width="3" stroke-linecap="round"/>'
  '<path d="M-6 812h150" stroke="#e8efe6" stroke-opacity=".18" stroke-width="3" stroke-dasharray="18 12"/></g>')

# black kites (cheel), the birds that circle over every Kolkata roof
BIRD = 'M0 0c-8-6-16-6-24-2c8-1 14 1 18 6c-4 0-8 2-10 6l9-3l3 5l3-5l9 3c-2-4-6-6-10-6c4-5 10-7 18-6c-8-4-16-4-24 2z'
for cx, cy, r, dur, s in [(520, 210, 60, 34, 1), (640, 330, 40, 26, .75), (980, 120, 50, 41, .6)]:
    a(f'<g class="circle" style="transform-origin:{cx}px {cy}px;animation-duration:{dur}s"><path d="{BIRD}" transform="translate({cx + r} {cy}) scale({s})" fill="#6b4637"/></g>')

# paper kites: a fighter kite (diamond, spine, bow, small tail) on a string from a roof below the frame
def kite(cx, cy, s, fills, ax, ay, dur, rot, name, moon=None):
    t, r, b, l = (cx, cy - s), (cx + s * .82, cy), (cx, cy + s), (cx - s * .82, cy)
    cen = (cx, cy - s * .08)
    q = []
    q.append(f'<g class="kite" data-kite="{name}" style="transform-origin:{ax}px {ay}px;--d:{dur}s;--k:{rot}deg">')
    # string sags down to the roof
    mx, my = (cx + ax) / 2 - 30, (cy + ay) / 2 + 60
    q.append(f'<path class="string" d="M{cx} {cy + s * .45}Q{mx:.0f} {my:.0f} {ax} {ay}" fill="none" stroke="url(#str)" stroke-width="1.3"/>')
    q.append(f'<g class="paper" style="transform-origin:{cx}px {cy + s * .45:.0f}px">')
    tris = [(t, r, cen), (t, l, cen), (l, b, cen), (r, b, cen)]
    for (p1, p2, p3), col in zip(tris, fills):
        q.append(f'<path d="M{p1[0]:.1f} {p1[1]:.1f}L{p2[0]:.1f} {p2[1]:.1f}L{p3[0]:.1f} {p3[1]:.1f}Z" fill="{col}"/>')
    if moon:
        q.append(f'<circle cx="{cx}" cy="{cy - s * .1:.1f}" r="{s * .26:.1f}" fill="{moon}"/>')
    # tail
    q.append(f'<path d="M{cx} {cy + s * .88}l{s * .22:.1f} {s * .32:.1f}h-{s * .44:.1f}z" fill="{fills[2]}"/>')
    # spine and bow
    q.append(f'<path d="M{t[0]} {t[1]}L{b[0]} {b[1]}M{l[0] + 2:.1f} {cy - s * .02:.1f}Q{cx} {cy - s * .62:.1f} {r[0] - 2:.1f} {cy - s * .02:.1f}" fill="none" stroke="#3b2416" stroke-opacity=".55" stroke-width="{max(1, s / 30):.1f}"/>')
    q.append('</g></g>')
    a(''.join(q))
kite(1075, 300, 40, ['#e8453c', '#e8453c', '#e8453c', '#e8453c'], 1330, 1000, 7.5, 3, 'red', moon='#fffaf0')
kite(1430, 360, 30, ['#2f7de1', '#f5b82e', '#f5b82e', '#2f7de1'], 1620, 1000, 6.2, -4, 'blue')
kite(1530, 190, 20, ['#2fb36d', '#fffaf0', '#2fb36d', '#fffaf0'], 1700, 980, 8.8, 2, 'green')
kite(1250, 170, 62, ['#f5b82e', '#2f7de1', '#2fb36d', '#e8453c'], 1500, 1000, 9.5, -3, 'lab')
a('</svg>')
svg = '\n'.join(out)
p = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
html = p.read_text()
new = re.sub(r'<!--scene-->.*?<!--/scene-->', lambda m: '<!--scene-->\n' + svg + '\n<!--/scene-->', html, flags=re.S)
if new == html and '<!--scene-->' not in html:
    raise SystemExit('no scene markers in index.html')
p.write_text(new)
print(len(svg), 'bytes of scene')
