---
name: Kite Lab Games
colors:
  night: "#0b0714"
  panel: "#150e24"
  lift: "#251a3b"
  white: "#ffffff"
  soft: "#d5cde4"
  plate: "#ffc21a"
  plate-pressed: "#b98500"
  ink: "#17120a"
  enamel: "#1238a8"
  meter-lamp: "#ff5138"
  meter-face: "#050308"
  shade: "rgb(6 3 12 / .72)"
typography:
  all: { fontFamily: "Anek Bangla", fontWeight: "500 to 800", width: 87.5 }
---

# Design

## Overview
The site is a game. The home page puts you behind a yellow Ambassador taxi on Park Street, on a wet festival night, with the studio's name lit in bulbs over the road. You drive; people at the kerb ask to be taken to the games. It is strictly a game: don't bring back a scrolling home page or a background of flowing colour. The view from above belongs to the map only.

A fresh reviewer took the street-level drafts apart three times on 23 December. What it found weakest is what this version fixes, so don't undo it: a ride has to lead somewhere within seconds, nobody is ever left parked, people and shops must bear a close look, signs must never tangle behind one another, nothing may cover the dashboard, and the picture must stay sharp on a phone.

## Home page
- `index.html` holds every word and button. `assets/hub.js` runs the page: starting up, passengers' lines, the meter, money, stars, map, studio, menus, picture quality and the frames games open in. `assets/hub.css` is everything flat.
- `assets/city/` is the city, one job a file. Metres; x east, z north, headings clockwise from north; traffic keeps left.
  - `plan.js` where everything stands. `sim.js` how it behaves: driving, traffic, trams, people, passengers, finding the way. Neither touches the page, so `node tools/drive.js` can drive the whole city.
  - `shapes.js`, `houses.js`, `street.js`, `marks.js` turn the plan into triangles with the light already worked out on every corner. `build.js` runs them in a worker, nearest streets first.
  - `movers.js` the taxi, traffic, trams, dogs, kites. `folk.js` people: modelled heads and hands, clothes, hair. `cab.js` the inside of the taxi, fetched only once the street is up. `view.js` where the camera stands and what goes in each frame. `stage.js` the WebGL 2 renderer. `look.js` its shaders. `sound.js` makes every sound with Web Audio.
- Pictures in `assets/city/` are drawn by the pages in `_art/`: `sheet` shop signs and posters, `rooms` what is behind windows (four across, six down; the two glass counters and the row of shopkeepers are at the bottom, and the keepers are photographs of the street's own 3D people, taken by `keepers.js`), `paint` and `mask` vehicle paintwork, `panels` the gates of festival lights, `dash` the dials, the radio and the driver's card. `python3 _art/make.py` redraws them, `node _art/poster.js` and then `make.py <fonts> stills` retake the opening stills (tall, wide, and `pano` for low, wide windows; each for plain days, Christmas and New Year) and the sharing picture, `python3 _art/preview.py <folder>` makes a copy that runs from any address.
- Run `python3 tools/stamp.py` before committing a change to `assets/hub.*` or `assets/city/`. It puts one code on every file so nobody gets half of an old page.
- Places: Last Fare at the taxi rank, Hue Drift at the big wheel on the Maidan, Arrow Bay at the pier, Bhokatta! at the kite shop on College Street, the studio on Park Street. The first five passengers lead to these, in that order; after them passengers go anywhere. The first ride is eight seconds long. `kl-met` remembers which of the five somebody has driven, so nobody hears the same story twice, and a later evening opens with a short ride as well: Mr Dutta moves up once the big wheel is done, and strangers start with somewhere 90 to 170 metres away. The fifth passenger, Mr Dutta, needs a website for his clock shop: that ride, the board of bulbs on the studio's roof (three short lines, big enough to read from the taxi rank), the line on the first screen and `Need a website?` inside the studio are for the shop owners who come here to see what Rohan can build.
- Stars: three a game, twelve in all. Three send up paper lanterns, six put lit kites over the streets, twelve set off fireworks (on 31 December and 1 January everybody gets them). Limits are at the top of `hub.js`. A new star pays ₹100, fares pay by distance with a tip for a quick ride, and money buys things for the taxi at the studio.
- `Start the taxi`: the first passenger opens the door, gets in, and the taxi drives off by itself until somebody steers. An arrow key or a held thumb hands over the wheel at once. While the taxi drives itself, each ride has one film shot (`V.film`): low, from the kerb, as the taxi passes a sight from `SIGHTS` in `sim.js` with the big wheel, Howrah Bridge or Park Street behind it. Steering ends it, and it never happens from the driver's seat or with reduced motion.
- Nobody is left parked. After a ride there are two buttons, `Play …` and `Drive on`, which names who is waiting and for what. Stand still and `onward()` in `hub.js` sends the next passenger over by itself. Passengers are seen getting in and out, and two heads show in the back window. They talk on the way: `say` in `sim.js` ties a line to a place on the map or to a share of the ride.
- The self-driving taxi finds its way with `route`, which weighs the road against the lamp-lit path over the Maidan, takes the path when it is clearly shorter, and would rather arrive on its own side of the street than across it. It brakes for bends in time (`curve`), counts cars that cross or come towards it where they will be when it gets there (`soon`), overtakes on the right only with road enough (`past`), steers round parked cars (`skirt`) at the wheel angle that clears them (`creep`) and turns round in three moves where the road is narrow (`edge`). Over the last 14 metres it draws in and stops along the kerb. It pays off on the road, never on a pavement or inside a shop.
- Traffic looks along its own lane and leaves free the stretch the taxi is about to use. Only when the taxi has been truly held up for more than four seconds does `W.slip` let it through, and what it passes through goes faint for that moment. A ride should never stand still for more than two or three seconds. Judge a change to traffic over many starting moments, never by one good ride. `node tools/drive.js` checks all of it: `places`, `riders`, `stuck` and `traffic`, each with an optional season.
- The studio's stop (`at` in `plan.js`) is short of the crossing, because from there the sign on its roof fits an upright phone. Its own `door`, where nobody parks, counts as being there too. Once the taxi stands, the camera comes round until the sign is in the middle (`look`, `eyes()` in `view.js`); in the driver's seat the head turns and ducks to see it under the top of the windscreen.
- Up to the map and down again the camera keeps over its own street until it is above the roofs (`ROOFS` in `view.js`). Only up there is the city drawn as a map and do the signs show.
- Park Street dresses up by the date in Kolkata: a Merry Christmas gate from 14 to 26 December, a Happy New Year one to 5 January, with paper stars over the kerbs, red caps, no rain and a few passengers of its own. `Plan.season` holds the dates. Add `?day=2026-12-25` (any date) to the address to see another day.
- The camera button (P) takes a postcard: the same view drawn once more at 1620 by 1080, or 1080 by 1350 on an upright phone, with an enamel sign for the street and the site's name on a number plate. Phones that can share a file get `Send it`; everyone can save it. `STREETS`, `SIGHTS` and `whereabouts()` in `hub.js` name the place.
- The driver's seat is optional: `Drive from inside` on the first screen, `Get in` and `Get out` at the top (words for the first three rides, then only the wheel), or C. It is remembered. The change is a clean cut, through black when the camera was in front of the taxi. A coin picked up from the seat hops over the bonnet, never through the windscreen. In the seat the passenger's card keeps to the bottom right and only new lines open it, so the dials and the road stay clear. Everything in the cab is geometry except the dials, the radio and the driver's card. The wheel, both hands, the needles, the wipers, the garland, the kite on its string and the clay horse all move with the car. The mirror is a real picture of the street behind and the passenger on the back seat. The card on the dashboard has the driver's name, that he builds websites, and the address. Street lamps light the inside only through the windows (`through()` in `F_CAB`). Raindrops stand the street on its head by reading the wet road's reflection. From inside, the street is heard through glass and the rain drums on the roof.
- The taxi radio plays old tunes long out of copyright on a plucked string. They are in `SONGS` in `sound.js`. In reverse it plays the tune every car in the city plays (`BACK`).
- `Games` always reaches every game without driving. It is also what the page shows without JavaScript. Without fast WebGL 2 the street is a still picture and every game still opens.
- Five quality levels. The first is guessed from the graphics chip, then the page watches how long frames take and settles where they are quick enough. Phones never go below 1.5 drawn pixels per screen pixel: reflections, rain and distance go first. Last Fare follows the same rule here; keep it when its build is replaced.

## How the street should look
- Everything is lit by something you can see: lamps, shop fronts, festival bulbs, headlights, the moon on grass. The road is wet, so every light is there twice.
- Kolkata by its own things: Ambassadors, trams, hand-pulled rickshaws, louvred shutters and balconies, phuchka and tea stalls, paan shops, Howrah Bridge, the Victoria Memorial, street kites. If something could be any city, it is wrong.
- Signs are hand-painted in Bengali and English. Invented shops only, no real brands. Boards of bulbs have a solid back, so what is behind one never shows through it.
- Windows show rooms that fit the sign: a shoe shop has shoes. `ROOM` in `plan.js` gives four trades a room of their own; the others go by trade.
- People have faces, clothes that move and somewhere to go. No two heads are alike: `vSeed` in `look.js` sets the skull, jaw, nose, hair, brows and stubble, and `look` in `folk.js` and `sim.js` adds age, bald crowns and caps. Elbows bend. Now and then somebody stands reading a lit phone. Check them close up, not just from the taxi. Park Street has the evening crowd: couples, friends and families walking in step, and a balloon seller where the first picture can see him.
- Three trees, all in `tree()` in `street.js`: the rain tree that forks low and spreads wide, the narrow debdaru, and the royal palm. `MIX` in `plan.js` says which street has which. Leaf clumps turn to face whoever is looking, and catch the street lamps from below. Trunks carry the city's white paint with a red band. Palms line the walk to the Memorial because broad crowns would hide it.
- The taxi is on screen the whole time and fills it in the opening shot, so look at it from three metres too. `loft` in `movers.js` cuts the bodywork along the line where one painted picture meets the next, or the edges of the windows turn to saw teeth. The cabin has a dark floor under the glass so the body's yellow never shows through it, the wipers rest on the windscreen, and chrome darkens toward the road.
- Only the player's taxi has the studio's name on its sun strip and the plate WB 04 1962. The others share eight more numbers.

## Signs and plates
- Yellow plate with black type and a double edge, after Kolkata's commercial number plates: the main action, one a screen where possible.
- Blue enamel with a white line, after the city's street signs: names of places. Nothing else is blue.
- White-outlined squares: small tools (the driver's seat, camera, sound, close).
- The fare shows in red lamps on black, like a taxi meter. That red is used nowhere else except the brake.
- Panels are flat, dark and unbordered. The words on the first screen stand on a soft dark ground that hugs them and leaves the big sign alone.
- Over the street: money top left, tools top right, map bottom left, passenger bottom right on a computer. On an upright phone the passenger is a slim strip under the money and the buttons sit at the bottom beside the map; on a sideways phone the passenger goes under the tools. The passenger's line shows for six seconds, then gives way to `I'll drive` on phones. Hints come one at a time, beside the map or at the top. Messages (a tip, a star) sit beside the money, or centred above the road on an upright phone. Both have the same dark ground as every panel, and neither ever covers the middle of the picture on a computer.

## Type
Anek Bangla throughout, heavy and tight for names, 500 for reading. 16px or larger; 15px only for star rows and on very short screens. Sentence case. `anek-bangla-hud.woff2` holds Latin, ₹, arrows and only a few Bengali letters.

## Other pages
Game pages, privacy, terms and 404 use `assets/site.css` with the same signs and plates. Game pages come from `tools/gamepages.py`.
Hue Drift's own art is bright pink enamel for daylight; the copy played here has a dark aubergine ground so the site stays dark. Its press material keeps the original pink.
