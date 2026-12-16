# Kite Lab Games website

Static site on GitHub Pages, served at https://kitelabgames.com (custom domain in `CNAME`; DNS at Porkbun: four A and four AAAA records for GitHub Pages, `www` CNAME to kitelabstudio0210.github.io, and MX for hello@ forwarding).

- `/` studio home: games, products, client work, contact.
- `/privacy/` privacy policy (the URL for Google Play listings and game portals) and `/terms/`.
- `/work/` freelance portfolio: six concept case studies, three concept landing pages (`saas/`, `dental/`, `restaurant/`) and three spreadsheet samples (`files/`). All clients are fictional. Old links like `/#kestrel` redirect to `/work/#kestrel`.
- `assets/` shared CSS, self-hosted fonts (Instrument Serif, IBM Plex) and images. Game images come from `kite-lab-games` release media; the tracker cover from `kite-lab-products`.

No build step and no dependencies. Preview with `python3 -m http.server` from the repo root (paths are root-relative).

When a game's data use changes (analytics, ads, in-app purchases), update `/privacy/` before that version ships.
