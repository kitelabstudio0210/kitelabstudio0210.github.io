---
name: Kite Lab Games
colors:
  yellow: "#ffc21a"
  cobalt: "#1440c4"
  red: "#e0301e"
  red-deep: "#8f170b"
  green: "#0b6b44"
  ink: "#10122b"
  white: "#ffffff"
typography:
  display: { fontFamily: "Atma", fontWeight: 700 }
  body: { fontFamily: "Hind Siliguri", fontWeight: 500, fontSize: 17px }
---

# Design

## Overview
The site is a hand-painted Kolkata private bus. On the home page it is one long vehicle and scrolling drives it past; on game pages the same bodywork is parked and stacks as panels.

## Colors
Chrome yellow is the window band and carries ink text. Cobalt is the bodywork and carries white text. Vermilion is for belt lines, window frames and the block shade on lettering, never body text. Enamel green is only for boards of facts. Ticket papers (lemon, pink, mint, sky) are only for actions and downloads.

## Typography
Atma was drawn for Bengali and Latin together, so both scripts match. Signwritten headings on cobalt are white with a vermilion block shade (`.sign`); on yellow they are flat ink. Sentence case. No small tracked labels above headings.

## Layout
Heights are shares of the bus body (`--bh`): window band 4 to 46%, painted belt 46 to 52.5%, bodywork to 93%. Below 760px wide, or on any portrait screen, bays are one screen wide. Under 540px tall the bus stops and scrolls sideways.

## Components
- **Ticket** (`.ticket`): the only button. Torn left edge, tilts on hover.
- **Window** (`.win`): shows the far side of the street, straps and riders from the games.
- **Hole** (`.hole`): an opening in the bodywork where a game runs.
- **Plate / enamel**: green fact board.
- **Wall** (`.wall`): whitewashed wall-writing beside the street.

## Motion
One idea: the bus has weight. Straps, riders and wheels respond to scroll speed. While a game is being played, the rest of the bus fades back. Everything else stays still. Reduced motion keeps the ride and drops the sway.

## Do and don't
- Do draw new art as single brush strokes with a paler loaded edge (`petal()` in `tools/bus_art.py`).
- Don't use cream grounds, soft-shadow cards, or generic "Indian" motifs. Details come from Kolkata: green louvred shutters, blue and white kerbs, paper tickets, four-patch kites.
