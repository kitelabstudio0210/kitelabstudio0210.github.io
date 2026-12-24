# Kite Lab Games website

Static site on GitHub Pages, served at https://kitelabgames.com (custom domain in `CNAME`; DNS at Porkbun: four A and four AAAA records for GitHub Pages, `www` CNAME to kitelabstudio0210.github.io, and MX for hello@ forwarding).

- `/` the home page is a game: a taxi you drive through night-time Kolkata in 3D, with passengers who lead you to four games and the studio.
- `/privacy/` privacy policy (the URL for Google Play listings and game portals) and `/terms/`.
- `/work/` freelance portfolio: six concept case studies, three concept landing pages (`saas/`, `dental/`, `restaurant/`) and three spreadsheet samples (`files/`). All clients are fictional. Old links like `/#kestrel` redirect to `/work/#kestrel`.
- The look, and what each home page file does, is in `DESIGN.md`; product facts are in `PRODUCT.md`. Pages other than the home page use `assets/site.css`. Game pages are written by `tools/gamepages.py`.
- `games/arrow-bay/play.html` (six piers, from `assets/pier.js`) and `games/kites/play.html` (Bhokatta!) are made here. Last Fare's build is copied from `kite-lab-games`. Hue Drift's comes from `kite-lab-products` through `tools/huedrift.py`, which paints it for night and removes the ad button. `assets/arrow-art.js` is Arrow Bay's own `src/art.js`. A framed game sends `{ klgGame: 'ready' | 'start' | 'over', score, best }` and `{ klgExit: true }`; the page sends `{ klgGame: 'play' }`.
- `assets/` shared CSS, self-hosted fonts and images. Game images come from `kite-lab-games` release media; the tracker cover from `kite-lab-products`.

No build step and no dependencies. Preview with `python3 -m http.server` from the repo root (paths are root-relative).

After changing `assets/hub.*` or anything in `assets/city/`: run `node tools/drive.js` (drives the city and fails if the taxi, passengers or traffic get stuck), then `python3 tools/stamp.py` (stamps the files so browsers never mix two versions of the page). `_art/` holds the pages that draw the city's pictures; the site never loads it.

When a game's data use changes (analytics, ads, in-app purchases), update `/privacy/` before that version ships.
