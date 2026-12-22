---
name: Kite Lab Games
colors:
  dark: "#07070c"
  white: "#ffffff"
  soft: "#d9d9e3"
  red: "#ff5d73"
  yellow: "#ffc53d"
  green: "#3ddc97"
  blue: "#6ba6ff"
typography:
  display: { fontFamily: "Radio Canada Big", fontWeight: 700, letterSpacing: "-0.05em", lineHeight: 0.86 }
  body: { fontFamily: "Radio Canada Big", fontWeight: 500, fontSize: 18px, lineHeight: 1.5 }
---

# Design

## Overview
Colour in the dark. The page is near-black water. Four colours of light flow through it like ink and follow the visitor's hand. Very large white type sits on top. Chosen by the owner on 22 December 2026 from four sketches, after rejecting three bright illustrated versions.

## The stage (`assets/arcade.js`)
The home page opens on a game, not on the studio. One game runs by itself behind its title; a row of three covers switches games; Play grows the same game to the full screen. A framed game that covers the whole stage is marked `data-solid` and the page's colour rests while it shows. Hue Drift is see-through on the stage, so it plays over the page's own colour. The message protocol is at the top of `arcade.js`.

## Kites (`assets/kites.js`)
Four paper fighter kites, drawn in code, tow the colour across the page and are the only illustration on it. Cutting them is a 20-second game.

## Colors
Black and white carry everything that is read. Red, yellow, green and blue are the four colours of Hue Drift and appear as moving light, never as panels. A link to a game takes that game's colour as its underline: yellow for Last Fare, blue for Arrow Bay, red for Hue Drift, green for the kites. The one solid colour block on a screen is its Play button.

## Typography
One family, two weights. Headings are huge, tight and white. Text is 16px or larger. Sentence case. No small labels above headings.

## Layout
Full-width sections on one side margin (`--pad`), with no cards, borders or rules. Each section leads with one very large thing: a name, a number, a word or a playable game.

## Colour engine (`assets/ink.js`)
- A small fluid simulation in WebGL 2, fixed behind the page. Scrolling carries the colour with it.
- `data-hues="0123"` on a section picks which colours flow there (0 red, 1 yellow, 2 green, 3 blue).
- `data-shade=".3"` on a text block keeps the colour dim behind it. Use about .3 for reading text and .5 for large type. White text must hold 4.5:1, or 3:1 at 24px and up, against the brightest colour behind it.
- `data-hue` on a link draws a line of that colour behind it on hover or focus.
- Games add colour with the `klg-ink` event, or `postMessage({ klgInk })` from a frame. A crate leaving the pier or a caught orb sends its own colour into the page.
- Slow devices drop to a smaller simulation, then half the frames, then a held picture. Without WebGL 2 the page shows `assets/img/ink-still.jpg`. With reduced motion the colour is a still picture.

## Do and don't
- Do let the games' own art be the only other colour.
- Don't add illustrated scenes, light grounds, cards, gradients on text or glow on buttons. The kites are the one exception to "no illustration".
