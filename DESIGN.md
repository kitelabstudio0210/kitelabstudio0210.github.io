---
name: Kite Lab Games
colors:
  night: "#0b0714"
  panel: "#150e24"
  lift: "#251a3b"
  white: "#ffffff"
  soft: "#d5cde4"
  plate: "#ffc21a"
  ink: "#17120a"
  enamel: "#1238a8"
typography:
  all: { fontFamily: "Anek Bangla", fontWeight: "500 to 800", width: 87.5 }
---

# Design

## Overview
The site is a game. The home page is a small Kolkata at night, seen from above, that the visitor drives a yellow taxi around. Games open where they are parked in the city. Chosen on 22 December 2026 after the owner said the earlier dark version was "more of a product display website" and asked for "strictly gaming oriented". Don't bring back a scrolling home page or the flowing-colour background.

## Home page
- `assets/city/kit.js`: shapes shared with Last Fare (cars, signs, the Memorial, the festival gate). `assets/city/city.js`: the city, driving, traffic, coins and drawing. `assets/hub.js`: signs, score, garage, menus, sound and game frames. `assets/hub.css`: everything the page looks like.
- Places: Last Fare at the festival gate on the avenue, Hue Drift at the fairground wheel, Arrow Bay on the river pier, Bhokatta! on the kite house roof, the studio under a kite made of bulbs.
- Stars: three a game, twelve in all. Two light Howrah Bridge, four the Memorial, eight put lights in every street, twelve set off fireworks. Limits are at the top of `hub.js`.
- Coins are ₹5, back every day. A new star pays ₹100. Money buys taxi extras at the studio.
- `All games` always reaches every game without driving. It is also what the page shows without JavaScript. Without WebGL 2 the city becomes a picture and the menu still works.
- The picture steps down through five quality levels when frames run slow. Phones never go below 1.5 drawn pixels per screen pixel: reflections and rain go first. If no level is fast enough it returns to the sharpest that was as fast as any, so a phone saving power stays sharp and a slow one is not left at its slowest level. Last Fare follows the same rule here; keep it when its build is replaced.

## Signs and plates
- Yellow plate with black type and a double edge, after Kolkata's commercial number plates: the main action, one a screen where possible.
- Blue enamel with a white line, after the city's street signs: names of places. Nothing else is blue.
- White-outlined squares: small tools (horn, sound, close).
- Panels are flat, dark and unbordered.

## Type
Anek Bangla throughout, heavy and tight for names, 500 for reading. 16px or larger, apart from star rows. Sentence case. The file holds Latin, ₹, arrows and only a few Bengali letters.

## Other pages
Game pages, privacy, terms and 404 use `assets/site.css` with the same signs and plates. Game pages come from `tools/gamepages.py`.
Hue Drift's own art is bright pink enamel for daylight; the copy played here has a dark aubergine ground so the site stays dark. Its press material keeps the original pink.
