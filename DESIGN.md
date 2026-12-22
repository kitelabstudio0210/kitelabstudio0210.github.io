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

## Colors
Black and white carry everything that is read. Red, yellow, green and blue are the four colours of Hue Drift and appear as moving light, never as panels. A link to a game takes that game's colour as its underline: yellow for Arrow Bay, red for Hue Drift.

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
- Don't add illustrated scenes, light grounds, cards, gradients on text or glow on buttons.
