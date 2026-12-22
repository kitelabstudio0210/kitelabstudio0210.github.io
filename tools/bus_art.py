"""Draws the painted parts of the bus as SVG files in assets/bus/. Run: python3 tools/bus_art.py"""
import math, os, random
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'bus')
INK, YEL, BLU, RED, GRN, WHT = '#10122b', '#ffc21a', '#1440c4', '#e0301e', '#0e8a4f', '#ffffff'

def save(name, w, h, body, extra=''):
    with open(os.path.join(OUT, name), 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"{extra}>{body}</svg>\n')

def petal(x, y, length, width, deg, fill, light):
    """One brush stroke: a fat teardrop with the paler edge a loaded flat brush leaves."""
    l, w = length, width / 2
    d = f'M0 0C{l*.18:.1f} {-w*1.25:.1f} {l*.72:.1f} {-w*1.15:.1f} {l:.1f} 0C{l*.74:.1f} {w*.95:.1f} {l*.25:.1f} {w:.1f} 0 0Z'
    e = f'M{l*.14:.1f} {-w*.45:.1f}C{l*.34:.1f} {-w*.98:.1f} {l*.7:.1f} {-w*.86:.1f} {l*.9:.1f} {-w*.12:.1f}C{l*.68:.1f} {-w*.44:.1f} {l*.4:.1f} {-w*.5:.1f} {l*.14:.1f} {-w*.45:.1f}Z'
    return f'<g transform="translate({x:.1f} {y:.1f})rotate({deg:.1f})"><path d="{d}" fill="{fill}"/><path d="{e}" fill="{light}"/></g>'

def flower(x, y, r, fill, light, core, n=8, turn=0):
    s = ''.join(petal(x, y, r, r * .62, turn + i * 360 / n, fill, light) for i in range(n))
    return s + f'<circle cx="{x}" cy="{y}" r="{r*.24:.1f}" fill="{core}"/>'

def lotus(x, y, r, fill, light):
    s = ''
    for a, k in ((-164, .82), (-16, .82), (-142, .95), (-38, .95), (-117, 1), (-63, 1), (-90, 1.08)):
        s += petal(x, y, r * k, r * .46, a, fill, light)
    return s

def vine(x0, x1, y, amp, colour, leaf, leaflight, flip=1):
    m = (x0 + x1) / 2
    s = f'<path d="M{x0} {y}C{x0+(m-x0)*.4:.1f} {y-amp*flip} {m-(m-x0)*.3:.1f} {y-amp*flip} {m} {y}S{x1-(x1-m)*.4:.1f} {y+amp*flip} {x1} {y}" fill="none" stroke="{colour}" stroke-width="2.4" stroke-linecap="round"/>'
    span = x1 - x0
    for u, a in ((.16, -58), (.3, 48), (.42, -30), (.6, 58), (.74, -48), (.87, 30)):
        px = x0 + span * u
        py = y - math.sin(u * 2 * math.pi) * amp * .74 * flip
        s += petal(px, py, 15, 9, a * flip, leaf, leaflight)
    return s

# The belt line: vermilion strip with a vine of leaves and lotuses.
belt = f'<rect width="320" height="48" fill="{RED}"/><rect width="320" height="4" fill="{WHT}"/><rect y="44" width="320" height="4" fill="{WHT}"/>'
belt += vine(30, 130, 25, 10, YEL, YEL, '#fff0b8') + vine(190, 290, 25, 10, YEL, YEL, '#fff0b8', -1)
belt += lotus(160, 38, 27, WHT, '#ffc9bd') + petal(160, 38, 21, 10, 8, YEL, '#fff0b8') + petal(160, 38, 21, 10, 172, YEL, '#fff0b8')
for x in (0, 320):
    belt += flower(x, 24, 17, WHT, '#ffc9bd', YEL, 8, 22.5)
save('belt.svg', 320, 48, belt)


# Wheel: tyre, painted hub, petal ring, wheel nuts.
w = f'<circle cx="100" cy="100" r="98" fill="#17171c"/><circle cx="100" cy="100" r="90" fill="none" stroke="#2f2f38" stroke-width="3"/>'
w += ''.join(f'<path d="M100 3V13" stroke="#34343e" stroke-width="5" transform="rotate({a} 100 100)"/>' for a in range(0, 360, 12))
w += f'<circle cx="100" cy="100" r="66" fill="{RED}"/><circle cx="100" cy="100" r="66" fill="none" stroke="#8f170b" stroke-width="5"/><circle cx="100" cy="100" r="58" fill="none" stroke="{YEL}" stroke-width="3"/>'
w += ''.join(petal(100 + 25 * math.cos(math.radians(a)), 100 + 25 * math.sin(math.radians(a)), 30, 17, a, YEL, '#fff0b8') for a in range(0, 360, 36))
w += f'<circle cx="100" cy="100" r="26" fill="{BLU}"/><circle cx="100" cy="100" r="26" fill="none" stroke="#0a2478" stroke-width="3"/><circle cx="100" cy="100" r="11" fill="#c9ced8"/><circle cx="97" cy="96" r="5" fill="#f4f6fa"/>'
w += ''.join(f'<circle cx="{100+19*math.cos(math.radians(a)):.1f}" cy="{100+19*math.sin(math.radians(a)):.1f}" r="3" fill="#e9ecf2"/>' for a in range(0, 360, 60))
save('wheel.svg', 200, 200, w)

# North Kolkata house fronts: limewash, louvred green shutters, iron balconies. Tiles sideways.
random.seed(47)
H = 720
def shutter(x, y, w, h, open_leaf=False):
    s = f'<path d="M{x-12} {y-10}h{w+24}v8h{-w-24}z" fill="#fff" opacity=".85"/><rect x="{x-6}" y="{y-2}" width="{w+12}" height="{h+8}" fill="#fff" opacity=".7"/><rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#0b3b2a"/>'
    half = w / 2
    for k in (0, 1):
        lx = x + k * half
        if open_leaf and k == 1:
            s += f'<path d="M{x+w} {y}l22 -9v{h+18}l-22 -9z" fill="#0b6a42"/>' + ''.join(f'<path d="M{x+w+2} {yy}l18 -{(1-(yy-y)/h)*8:.1f}" stroke="#084a2f" stroke-width="2.5"/>' for yy in range(int(y)+14, int(y+h)-8, 9))
            continue
        s += f'<rect x="{lx+2:.1f}" y="{y+2}" width="{half-4:.1f}" height="{h-4}" fill="#12845a"/>'
        for a, b in ((.04, .47), (.53, .96)):
            y0, y1 = y + h * a, y + h * b
            s += f'<rect x="{lx+7:.1f}" y="{y0:.1f}" width="{half-14:.1f}" height="{y1-y0:.1f}" fill="#0a5c3c"/>'
            yy = y0 + 3
            while yy < y1 - 4:
                s += f'<rect x="{lx+7:.1f}" y="{yy:.1f}" width="{half-14:.1f}" height="4" fill="#1c9a6b"/>'; yy += 8
    return s
def balcony(x, y, w):
    s = f'<rect x="{x-8}" y="{y+62}" width="{w+16}" height="12" fill="#fff" opacity=".9"/><rect x="{x-8}" y="{y+74}" width="{w+16}" height="6" fill="#000" opacity=".18"/>'
    for bx in (x + 6, x + w - 20):
        s += f'<path d="M{bx} {y+74}h14v10q-2 18 -14 24z" fill="#fff" opacity=".8"/>'
    s += f'<g fill="none" stroke="#1b2430" stroke-width="3"><path d="M{x} {y}H{x+w}M{x} {y+60}H{x+w}M{x} {y+10}H{x+w}"/>'
    n = round(w / 26); step = w / n
    for i in range(n + 1):
        s += f'<path d="M{x+i*step:.1f} {y}V{y+62}"/>'
        if i < n:
            cx = x + (i + .5) * step
            s += f'<path d="M{cx:.1f} {y+12}c-13 10 -9 22 0 24c9 2 13 14 0 22M{cx:.1f} {y+12}c13 10 9 22 0 24c-9 2 -13 14 0 22" stroke-width="2.2"/>'
    return s + '</g>'
f = ''
houses = [(0, 430, '#e4785e'), (430, 330, '#f0a93c'), (760, 440, '#e58fa0')]
for hx, hw, col in houses:
    f += f'<rect x="{hx}" y="0" width="{hw}" height="{H}" fill="{col}"/>'
    for _ in range(7):  # damp streaks in the limewash
        sx = hx + random.uniform(14, hw - 50); sw = random.uniform(8, 34); sh = random.uniform(80, 260); sy = random.choice((26, 292))
        f += f'<path d="M{sx:.0f} {sy}h{sw:.0f}q-3 {sh*.6:.0f} {-sw*.4:.0f} {sh:.0f}q-{sw*.3:.0f} -{sh*.5:.0f} {-sw*.6:.0f} -{sh:.0f}z" fill="#5b1f1a" opacity=".07"/>'
    f += f'<rect x="{hx}" y="0" width="{hw}" height="16" fill="#fff" opacity=".85"/><rect x="{hx}" y="16" width="{hw}" height="7" fill="#000" opacity=".15"/>'
    f += ''.join(f'<rect x="{x}" y="23" width="9" height="11" fill="#fff" opacity=".75"/>' for x in range(hx + 6, hx + hw - 8, 20))
    f += f'<rect x="{hx}" y="270" width="{hw}" height="12" fill="#fff" opacity=".8"/><rect x="{hx}" y="282" width="{hw}" height="6" fill="#000" opacity=".14"/>'
    f += f'<rect x="{hx+hw-7}" y="0" width="7" height="{H}" fill="#000" opacity=".22"/>'
    n = 3 if hw > 400 else 2; gap = hw / n
    for i in range(n):
        x = hx + gap * (i + .5) - 36
        f += shutter(x, 72, 72, 150, open_leaf=(i + hx) % 3 == 1)
        f += shutter(x, 326, 72, 176, open_leaf=(i * 7 + hx) % 4 == 2)
    if hw > 400: f += balcony(hx + 24, 434, hw - 56)
    # shopfront shutters at street level
    f += f'<rect x="{hx}" y="548" width="{hw-7}" height="172" fill="#3a2430" opacity=".5"/>'
    sc = {'#e4785e': '#2b6cb8', '#f0a93c': '#a83248', '#e58fa0': '#2f7f86'}[col]
    f += f'<rect x="{hx+18}" y="566" width="{hw-46}" height="154" fill="{sc}"/>' + ''.join(f'<rect x="{hx+18}" y="{y}" width="{hw-46}" height="3" fill="#000" opacity=".2"/>' for y in range(572, 720, 9))
f += ''.join(f'<rect x="{x}" y="0" width="9" height="560" fill="#59606b"/><rect x="{x-3}" y="{y}" width="15" height="6" fill="#3d434c"/>' for x, y in ((421, 130), (752, 380)))
save('street.svg', 1200, H, f)

# A Bengali paper kite, the four-patch "petkati" kind.
k = ''
k += f'<path d="M100 6 190 104 100 118 10 104Z" fill="{RED}"/><path d="M10 104 100 118V214Z" fill="{WHT}"/><path d="M190 104 100 118V214Z" fill="{WHT}"/>'
k += f'<path d="M100 6 190 104 100 118Z" fill="#000" opacity=".08"/><path d="M100 118 190 104 100 214Z" fill="{BLU}" opacity=".1"/>'
k += f'<path d="M100 46 128 104 100 109 72 104Z" fill="{YEL}"/><circle cx="100" cy="148" r="17" fill="{RED}"/>'
k += f'<path d="M100 6V214" stroke="#7a4a1e" stroke-width="3.4"/><path d="M12 104Q100 22 188 104" fill="none" stroke="#7a4a1e" stroke-width="3"/><path d="M100 204l18 30h-36z" fill="{GRN}"/>'
save('kite.svg', 200, 240, k)
print('ok')
