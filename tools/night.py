"""Night skyline for the Hue Drift band and Kolkata rooftops for the contact section.
Run: python3 tools/night.py (rewrites the <!--night--> and <!--roofs--> blocks in index.html)."""
import random, re, pathlib
random.seed(21)

def night():
    W, H = 1600, 220
    o = [f'<svg class="skyline" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">']
    # far roofs
    for col, lo, hi, base in [('#141a33', 40, 110, H), ('#0f1328', 20, 70, H)]:
        x, d, wins = 0, [f'M0 {base}'], []
        while x < W:
            w = random.randint(26, 70); h = random.randint(lo, hi); t = base - h
            d.append(f'L{x} {t}')
            if random.random() < .3:
                tx = x + random.randint(4, max(5, w - 16)); d.append(f'L{tx} {t}L{tx} {t - 9}L{tx + 12} {t - 9}L{tx + 12} {t}')
            d.append(f'L{x + w} {t}')
            for _ in range(random.randint(0, 3)):
                wx = x + random.randint(4, max(5, w - 10)); wy = t + random.randint(8, max(9, h - 14))
                wins.append((wx, wy, random.choice(['#ffc53d', '#ffc53d', '#ff9f5a', '#cfe3ff'])))
            x += w
        d.append(f'L{W} {base}Z')
        o.append(f'<path d="{"".join(d)}" fill="{col}"/>')
        o.append('<g class="wins">' + ''.join(f'<rect x="{a}" y="{b}" width="5" height="7" fill="{c}" style="animation-delay:{random.uniform(-9, 0):.1f}s"/>' for a, b, c in wins) + '</g>')
    o.append('</svg>')
    return '\n'.join(o)

def roofs():
    W, H = 1600, 300
    o = [f'<svg class="roofs" viewBox="0 0 {W} {H}" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">']
    # a kite high over the roofs, its string running down to a latai on the nearest parapet
    o.append('<path d="M1290 62Q1300 120 1232 136" fill="none" stroke="#f4ecdd" stroke-opacity=".4" stroke-width="1.4"/>')
    o.append('<g transform="translate(1290 62) scale(1.9) translate(-1290 -62)"><g class="kite-n" style="transform-origin:1290px 62px"><path d="M1290 6 1310 33 1290 38Z" fill="#f5b82e"/><path d="M1290 6 1270 33 1290 38Z" fill="#2f7de1"/><path d="M1270 33 1290 38 1290 64Z" fill="#2fb36d"/><path d="M1310 33 1290 38 1290 64Z" fill="#e8453c"/><path d="M1290 62l5 9h-10z" fill="#2fb36d"/></g></g>')
    x, d, wins, tanks = 0, ['M0 300'], [], []
    while x < W:
        w = random.randint(90, 200); t = random.randint(150, 230)
        d.append(f'L{x} {t}')
        # parapet with cut-out pattern
        d.append(f'L{x} {t - 14}L{x + w} {t - 14}L{x + w} {t}')
        if random.random() < .6: tanks.append((x + random.randint(10, w - 40), t - 14))
        for _ in range(random.randint(1, 4)):
            wins.append((x + random.randint(10, w - 24), t + random.randint(16, 60)))
        x += w
    d.append(f'L{W} 300Z')
    o.append(f'<path d="{"".join(d)}" fill="#04161d"/>')
    o.append('<path d="M1170 300V150h120v150z" fill="#04161d"/><path d="M1170 150v-12h120v12" fill="#04161d"/><path d="M1218 138l10-6h8l-4 6z" fill="#b9773f"/>')
    for tx, ty in tanks:
        o.append(f'<path d="M{tx} {ty}v-26q0-6 15-6t15 6v26z" fill="#020c10"/><path d="M{tx + 5} {ty - 30}h20" stroke="#0b2a34" stroke-width="2"/>')
    o.append('<g class="wins">' + ''.join(f'<rect x="{a}" y="{b}" width="10" height="16" rx="5" fill="#f5b82e" opacity=".85" style="animation-delay:{random.uniform(-12, 0):.1f}s"/>' for a, b in wins[::2]) + '</g>')
    # clothes line
    o.append('<path d="M180 168Q260 186 340 170" fill="none" stroke="#0b2a34" stroke-width="2"/><g fill="#0b2a34"><rect x="220" y="174" width="18" height="26"/><rect x="262" y="178" width="26" height="16"/><rect x="300" y="174" width="14" height="30"/></g>')
    o.append('</svg>')
    return '\n'.join(o)

p = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
h = p.read_text()
for name, fn in (('night', night), ('roofs', roofs)):
    assert f'<!--{name}-->' in h, name
    h = re.sub(rf'<!--{name}-->.*?<!--/{name}-->', lambda m: f'<!--{name}-->\n{fn()}\n<!--/{name}-->', h, flags=re.S)
p.write_text(h)
print('ok')
