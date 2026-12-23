"""Copies the site into a folder where it runs from any address, for a private preview.
   python3 _art/preview.py /tmp/preview    Absolute links become relative; /work/ and the press zips point at the live site."""
import os, re, shutil, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); OUT = sys.argv[1]; LIVE = 'https://kitelabgames.com'
KEEP = ['index.html', 'favicon.svg', 'assets', 'games', 'privacy', 'terms']; SKIP = re.compile(r'\.zip$|/assets/city/(city|kit)\.js$|/signs\.webp$|/img/(city|og-kite-lab|arrow-bay-cover)\.jpg$')
SEARCH = 'A small games studio’s home page, played as a game: drive a yellow Ambassador taxi through Kolkata on a wet festival night in 3D. Passengers ask to be taken to four free browser games, a map shows the city from above, and money earned dresses up the taxi.'

shutil.rmtree(OUT, ignore_errors=True); n = 0
for top in KEEP:
    src = os.path.join(ROOT, top)
    files = [src] if os.path.isfile(src) else [os.path.join(d, f) for d, _, fs in os.walk(src) for f in fs]
    for f in files:
        if SKIP.search(f): continue
        rel = os.path.relpath(f, ROOT); to = os.path.join(OUT, rel); os.makedirs(os.path.dirname(to), exist_ok=True); n += 1
        if not f.endswith(('.html', '.css')): shutil.copyfile(f, to); continue
        s = open(f, encoding='utf8').read(); up = '../' * rel.count('/') or './'
        s = re.sub(r'(href|src|srcset|poster|content)="/(work/[^"]*|[^"]*\.zip)"', lambda m: f'{m[1]}="{LIVE}/{m[2]}"', s)
        s = re.sub(r'(href|src|srcset|poster)="/(#[^"]*)?"', lambda m: f'{m[1]}="{up}index.html{m[2] or ""}"', s)
        s = re.sub(r'(href|src|srcset|poster)="/([^"]+)/(#[^"]*)?"', lambda m: f'{m[1]}="{up}{m[2]}/index.html{m[3] or ""}"', s)
        s = re.sub(r'(href|src|srcset|poster)="/([^"/][^"]*)"', lambda m: f'{m[1]}="{up}{m[2]}"', s); s = re.sub(r'url\((["\']?)/', lambda m: f'url({m[1]}{up}', s)
        s = s.replace("location.replace('/work/", f"location.replace('{LIVE}/work/")
        if rel == 'index.html': s = s.replace('</title>', f'</title>\n<meta name="claude:search" content="{SEARCH}">', 1)
        open(to, 'w', encoding='utf8').write(s)
left = [(os.path.relpath(os.path.join(d, f), OUT), m) for d, _, fs in os.walk(OUT) for f in fs if f.endswith(('.html', '.css')) for m in re.findall(r'(?:href|src|srcset|poster)="/[^"]*"|url\(["\']?/[^)]*\)', open(os.path.join(d, f), encoding='utf8').read())]
print(n, 'files,', sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(OUT) for f in fs) // 1024, 'KB; absolute links left:', left or 'none')
