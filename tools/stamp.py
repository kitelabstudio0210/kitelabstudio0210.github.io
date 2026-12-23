"""Stamps the home page's scripts, styles and pictures with a short code made from their contents, so a browser never mixes
files from two versions of the page. Run it before every commit that touches assets/hub.* or assets/city/.

    python3 tools/stamp.py"""
import hashlib, re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
files = sorted([*root.glob('assets/hub.*'), *root.glob('assets/city/*')])
code = hashlib.sha256(b''.join(f.name.encode() + f.read_bytes() for f in files)).hexdigest()[:8]
page = root / 'index.html'
old = page.read_text(encoding='utf-8')
new = re.sub(r'(="/assets/(?:hub\.(?:css|js)|city/[\w.]+))(?:\?v=\w+)?"', rf'\1?v={code}"', old)
page.write_text(new, encoding='utf-8')
print(code, 'on', new.count('?v=' + code), 'links,', 'changed' if new != old else 'already up to date')
