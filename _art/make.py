"""Draws the city's pictures from the pages in this folder into assets/city/.

    sh _art/fonts.sh /tmp/fonts
    python3 _art/make.py /tmp/fonts [sheet|rooms|paint|panels|dash]
    node _art/poster.js && python3 _art/make.py /tmp/fonts stills

Needs Node with Playwright, and Pillow. The site itself never runs any of this."""
import base64, io, json, subprocess, sys
from pathlib import Path
from PIL import Image

here = Path(__file__).resolve().parent
out = here.parent / "assets" / "city"
fonts = Path(sys.argv[1]).resolve()
SIZES = {"sheet": (2048, 2048), "rooms": (2048, 1536)}
PAGES = sys.argv[2:] or [*SIZES, "paint", "panels", "dash"]


def shoot(name, w, h, part=None):
    """One page, transparent where nothing is drawn. part picks a layer by its body class."""
    page = Path(f"/tmp/art-{name}.html")
    html = (here / f"{name}.html").read_text(encoding="utf-8")
    html = html.replace("FONTS/", f"file://{fonts}/").replace('"PLAN"', f'"file://{out}/plan.js"').replace("GAMES/", f"file://{here.parent}/assets/img/")
    page.write_text(html, encoding="utf-8")
    png = f"/tmp/art-{name}{part or ''}.png"
    js = f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch({{args:['--allow-file-access-from-files']}});
const p=await b.newPage({{viewport:{{width:{w},height:{h}}}}});p.on('pageerror',e=>{{console.error(String(e));process.exitCode=1}});
await p.goto('file://{page}');await p.evaluate(()=>window.done);await p.evaluate(k=>{{document.body.className=k||''}},{json.dumps(part)});await p.waitForTimeout(250);
await p.screenshot({{path:'{png}',omitBackground:true}});await b.close()}})()"""
    subprocess.run(["node", "-e", js], check=True)
    return Image.open(png)


def bleed(im):
    """Spread colour under the see-through parts so nothing gets a dark rim when it is drawn small."""
    a = im.getchannel("A")
    solid = im.convert("RGB")
    for r in (2, 4, 8, 16):
        small = Image.new("RGBA", im.size)
        small.paste(im, (0, 0))
        low = small.resize((im.width // r, im.height // r), Image.BOX).resize(im.size, Image.BILINEAR)
        la = low.getchannel("A").point(lambda v: 255 if v > 4 else 0)
        px = Image.composite(low.convert("RGB"), solid, Image.composite(Image.new("L", im.size, 0), la, a.point(lambda v: 255 if v > 8 else 0)))
        solid = px
    return Image.merge("RGBA", (*solid.split(), a))


if "sheet" in PAGES:
    im = shoot("sheet", 2048, 2048).convert("RGBA")
    im = bleed(im)
    im.save(out / "sheet.webp", quality=76, alpha_quality=70, method=6)
if "rooms" in PAGES:
    im = shoot("rooms", 2048, 1536).convert("RGB")
    subprocess.run(["node", str(here / "keepers.js"), "/tmp/keepers.png"], check=True)   # the bottom row: who minds the shops
    im.paste(Image.open("/tmp/keepers.png").convert("RGB"), (0, 1280))
    im.save(out / "rooms.webp", quality=66, method=6)
def drawn(name, swaps=()):
    """A page that draws on canvases itself and hands the result back."""
    page = Path(f"/tmp/art-{name}.html")
    html = (here / f"{name}.html").read_text(encoding="utf-8").replace("FONTS/", f"file://{fonts}/")
    for old, new in swaps:
        html = html.replace(old, new)
    page.write_text(html, encoding="utf-8")
    js = f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch({{args:['--allow-file-access-from-files']}});const p=await b.newPage();p.on('pageerror',e=>{{console.error(String(e));process.exit(1)}});
await p.goto('file://{page}');const s=await p.evaluate(()=>window.done);await new Promise(r=>process.stdout.write(s,r));await b.close()}})()"""
    return subprocess.run(["node", "-e", js], check=True, stdout=subprocess.PIPE, text=True).stdout


if "paint" in PAGES:
    cells = subprocess.run(["node", "-p", f"globalThis.Plan=require('{out}/plan.js');require('{out}/shapes.js');JSON.stringify(require('{out}/movers.js').CELLS)"], check=True, capture_output=True, text=True).stdout.strip()
    colour, mask = (Image.open(io.BytesIO(base64.b64decode(u.split(",")[1]))).convert("RGB") for u in json.loads(drawn("paint", [('"CELLS"', cells)])))
    colour.save(out / "paint.webp", quality=82, method=6)
    mask.save(out / "mask.webp", quality=90, method=6)
if "panels" in PAGES:   # one pixel is one bulb, and see-through values carry the chase, so take the numbers as they are
    Image.frombytes("RGBA", (512, 512), base64.b64decode(drawn("panels"))).save(out / "panels.webp", lossless=True, exact=True, method=6)
if "stills" in PAGES:   # the first screen's posters, and the picture for shared links
    for png in sorted(Path("/tmp/posters").glob("*.png")):
        im = Image.open(png).convert("RGB")
        if png.stem == "og":
            im.save(here.parent / "assets/img/og-kite-lab.jpg", quality=86, optimize=True, progressive=True)
        else:
            im.save(here.parent / f"assets/img/{png.stem}.webp", quality=63, method=6)
if "dash" in PAGES:
    Image.open(io.BytesIO(base64.b64decode(json.loads(drawn("dash")).split(",")[1]))).convert("RGB").save(out / "dash.webp", quality=86, method=6)
for n in ("sheet", "rooms", "paint", "mask", "panels", "dash"):
    f = out / f"{n}.webp"
    if f.exists():
        print(f.name, f.stat().st_size)
