"""Builds /games/last-fare/, /games/arrow-bay/ and /games/hue-drift/ (game page + press kit). Run: python3 tools/gamepages.py (add --zip to rebuild the press kits)"""
import os, sys, zipfile, pathlib, html
ROOT = pathlib.Path(__file__).resolve().parent.parent

def size(p):
    b = os.path.getsize(p)
    return f'{b / 1048576:.1f} MB' if b >= 1048576 else f'{round(b / 1024)} KB'

GAMES = {
 'last-fare': dict(
  title='Last Fare',
  meta='Last Fare is a 3D night taxi game by Kite Lab Games: race each fare across rainy Kolkata before the meter runs out. Play it in the browser, plus fact sheet, screenshots and press kit.',
  status='Playable now, only on this site',
  pitch='Get every fare to the stop before the meter runs out. Skim past traffic to win time.',
  body=['You drive a yellow Ambassador taxi across Kolkata on one rainy night, through Park Street, the Maidan, Howrah Bridge and College Street. Every bus, tram and auto you pass closely wins you time and money, and fills your boost.',
        'Every stop hands you the next passenger, with a dare that pays a tip. Fares buy engine, tyres, a boost tank and paint in the garage. Every shop sign is drawn for the game, and every shop is invented.'],
  device='<div class="phone land"><video data-loop src="press/gameplay-720x450.mp4" poster="/assets/media/last-fare-play.jpg" muted loop playsinline preload="metadata" aria-label="Last Fare gameplay: a yellow taxi weaves through traffic on a wet street at night"></video></div>',
  cta='<a class="plate" href="/#last-fare">Play</a><a class="plain" href="#press">Press kit</a>',
  shots=[('thumb-screenshot-1-park-street.jpg', 'screenshot-1-park-street-1080x1920.jpg', 'Park Street'), ('thumb-screenshot-2-festival-gate.jpg', 'screenshot-2-festival-gate-1080x1920.jpg', 'Through the festival gate'),
         ('thumb-screenshot-3-howrah-bridge.jpg', 'screenshot-3-howrah-bridge-1080x1920.jpg', 'Howrah Bridge'), ('thumb-screenshot-4-college-street.jpg', 'screenshot-4-college-street-1080x1920.jpg', 'College Street')],
  facts=[('Developer', 'Kite Lab Games, Kolkata, India'), ('Release', 'Version 0.2.1, playable on this site now'), ('Platforms', 'Any browser with WebGL 2, desktop or phone'), ('Price', 'Free'),
         ('Size', size(ROOT / 'games/last-fare/play.html') + ' for everything, fonts and signs included'), ('Input', 'Keyboard or touch'), ('Language', 'English, with shop signs in Bengali and English')],
  features=['Boost, a garage, passenger dares, roadworks, and traffic that signals before it changes lane.', 'Six kinds of traffic: Ambassadors, hatchbacks, autos, buses, minibuses and trams.',
            'Real 3D written from scratch, with no engine and nothing more to download.', 'A test driver has to finish 60 different nights before a build passes.'],
  controls=[('Hold the left or right side', 'Steer, on a phone'), ('Hold both sides', 'Brake, on a phone'), ('Hold the round button', 'Boost, on a phone'), ('← → or A D', 'Steer'), ('Space', 'Boost'), ('↓ or S', 'Brake'), ('Enter', 'Start'), ('M', 'Sound on or off'), ('Esc', 'Leave')],
  kit=[('cover-landscape-1200x800.jpg', 'Cover, landscape'), ('screenshot-1-park-street-1080x1920.jpg', 'Screenshot 1, Park Street'), ('screenshot-2-festival-gate-1080x1920.jpg', 'Screenshot 2, festival gate'),
       ('screenshot-3-howrah-bridge-1080x1920.jpg', 'Screenshot 3, Howrah Bridge'), ('screenshot-4-college-street-1080x1920.jpg', 'Screenshot 4, College Street'), ('gameplay-720x450.mp4', 'Gameplay clip, silent')]),
 'arrow-bay': dict(
  title='Arrow Bay',
  meta='Arrow Bay is an arrow puzzle on a riverside pier by Kite Lab Games: push crates onto a seven-slot barge, three of a colour sail away. Fact sheet, screenshots, covers and trailers.',
  status='Coming first to CrazyGames',
  pitch='Every crate on the pier knows one direction. The puzzle is the order you push them in.',
  body=['Click or tap a crate and it slides off the pier the way its arrow points, as long as nothing stands in its way. Crates land on a seven-slot barge. Three of a colour sail away, but seven aboard sinks it, so the question is never only which crate can move, but which one should go first.',
        'Hundreds of piers grow from a 3×3 warm-up to a packed 7×9, and a bot plays every one before each build to prove it can be cleared.'],
  device='<div class="phone wide"><video data-loop src="press/preview-portrait-1080x1620.mp4" poster="/assets/media/arrow-bay-play.jpg" muted loop playsinline preload="metadata" aria-label="Arrow Bay trailer"></video></div>',
  cta='<a class="plate" href="/#arrow-bay">Play</a><a class="plain" href="#press">Press kit</a>',
  shots=[('thumb-screenshot-1-crate-in-flight.jpg', 'screenshot-1-crate-in-flight-1080x1920.png', 'A crate in flight to the barge'),
         ('thumb-screenshot-2-three-sail-away.jpg', 'screenshot-2-three-sail-away-1080x1920.png', 'Three of a colour sail away'),
         ('thumb-screenshot-3-full-pier.jpg', 'screenshot-3-full-pier-1080x1920.png', 'A packed 7×9 pier'),
         ('thumb-screenshot-4-level-cleared.jpg', 'screenshot-4-level-cleared-1080x1920.png', 'Pier cleared')],
  facts=[('Developer', 'Kite Lab Games, Kolkata, India'), ('Release', 'CrazyGames first (web). Version 0.4.0 is the release candidate.'),
         ('Platforms', 'Any modern browser, desktop or phone'), ('Price', 'Free'), ('Size', '120 KB for the whole game, fonts included'),
         ('Input', 'Mouse, keyboard or touch'), ('Levels', 'Hundreds, from 3×3 to 7×9'), ('Language', 'English'),
         ('Accessibility', 'Every colour has its own shape, so colour is never needed. Full keyboard play.')],
  features=['Three lifebuoys a level. Pushing a blocked crate costs one.', 'One undo and two hints per level for when you are stuck.',
            'Progress saves on its own, so you pick up where you left off.', 'No engine and no download: it starts in a moment on a cheap phone.'],
  controls=[('Click or tap a crate', 'Push it the way its arrow points'), ('Arrow keys or WASD', 'Move the cursor'), ('Space or Enter', 'Push the crate under the cursor'),
            ('Z or U', 'Undo the last push'), ('H', 'Hint'), ('R', 'Restart the level'), ('M', 'Sound on or off')],
  kit=[('cover-landscape-1920x1080.png', 'Cover, landscape'), ('cover-portrait-800x1200.png', 'Cover, portrait'), ('cover-square-800x800.png', 'Cover, square'),
       ('screenshot-1-crate-in-flight-1080x1920.png', 'Screenshot 1, a crate in flight'), ('screenshot-2-three-sail-away-1080x1920.png', 'Screenshot 2, three sail away'),
       ('screenshot-3-full-pier-1080x1920.png', 'Screenshot 3, a full pier'), ('screenshot-4-level-cleared-1080x1920.png', 'Screenshot 4, level cleared'),
       ('preview-landscape-1920x1080.mp4', 'Trailer, landscape, 18 s, silent'), ('preview-portrait-1080x1620.mp4', 'Trailer, portrait, 18 s, silent')]),
 'hue-drift': dict(
  title='Hue Drift',
  meta='Hue Drift is a one-thumb colour arcade game by Kite Lab Games: turn the wheel so every falling piece lands on its own colour. Play it here, plus fact sheet and press kit.',
  status='In development · Google Play first',
  pitch='Turn the wheel. Catch every piece on its own colour. It only gets faster.',
  body=['A one-thumb game painted like an Indian truck. Tap left or right to turn the wheel so each falling piece lands on its own colour. Every catch makes the next one fall faster, and one miss ends the run.',
        'It is made for the minute you spend waiting for a bus: no signal needed, one thumb, and a run is over before the bus is.'],
  device='<div class="phone"><video data-loop src="/assets/media/hue-drift-play.mp4" poster="/assets/media/hue-drift-play.jpg" muted loop playsinline preload="metadata" aria-label="Hue Drift gameplay"></video></div>',
  cta='<a class="plate" href="/#hue-drift">Play</a><a class="plain" href="#press">Press kit</a>',
  shots=[('thumb-screenshot-1-start.jpg', 'screenshot-1-start-1080x1920.png', 'The start screen'),
         ('thumb-screenshot-2-first-turn.jpg', 'screenshot-2-first-turn-1080x1920.png', 'The first turn'),
         ('thumb-screenshot-3-faster.jpg', 'screenshot-3-faster-1080x1920.png', 'Thirty-one in, and faster'),
         ('thumb-screenshot-4-run-over.jpg', 'screenshot-4-run-over-1080x1920.png', 'A run ends')],
  facts=[('Developer', 'Kite Lab Games, Kolkata, India'), ('Release', 'Google Play first. Playable on this page now.'), ('Platforms', 'Android (coming), any modern browser'),
         ('Price', 'Free. Ads only after a run ends, and a continue only if you ask for it.'), ('Size', size(ROOT / 'games/hue-drift/play.html') + ' for the web version'), ('Input', 'One thumb. Left and right arrow keys on a computer.'),
         ('Offline', 'Yes, no signal needed'), ('Language', 'English'), ('Accessibility', 'Every colour has its own shape, so colour is never needed.')],
  features=['One-touch controls: you are playing within a second.', 'Speed rises with every catch, so no two runs feel the same.',
            'Your best score is kept on your device, nowhere else.', 'Small enough to play on the oldest phone in the house.'],
  controls=[('Tap the left half', 'Turn the wheel left'), ('Tap the right half', 'Turn the wheel right'), ('← →', 'Turn on a computer'), ('Space or Enter', 'Start a new run')],
  kit=[('cover-landscape-1920x1080.png', 'Cover, landscape'), ('feature-graphic-1024x500.png', 'Feature graphic, Google Play size'), ('icon-512x512.png', 'Icon'),
       ('screenshot-1-start-1080x1920.png', 'Screenshot 1, start screen'), ('screenshot-2-first-turn-1080x1920.png', 'Screenshot 2, the first turn'),
       ('screenshot-3-faster-1080x1920.png', 'Screenshot 3, faster'), ('screenshot-4-run-over-1080x1920.png', 'Screenshot 4, run over'), ('gameplay-portrait-540x960.mp4', 'Gameplay, portrait, 18 s, silent')]),
}

PAGE = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · Kite Lab Games</title>
<meta name="description" content="{meta}">
<meta property="og:title" content="{title} · Kite Lab Games">
<meta property="og:description" content="{meta}">
<meta property="og:type" content="website">
<meta property="og:url" content="https://kitelabgames.com/games/{slug}/">
<meta property="og:image" content="https://kitelabgames.com/games/{slug}/press/thumb-cover.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b0714">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/anek-bangla-hud.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="logo" href="/" aria-label="Kite Lab Games, home"><img src="/favicon.svg" alt="" width="22" height="27"><span>Kite Lab Games</span></a>
  <nav aria-label="Main"><ul>{nav}<li><a href="/">The city</a></li></ul></nav>
</header>

<main id="main">
  <section class="intro" aria-labelledby="title">
    <div class="tell">
      <h1 class="sign" id="title">{title}</h1>
      <p class="rule">{pitch}</p>
      {body}
      <p><b>{status}.</b></p>
      <div class="do">{cta}</div>
    </div>
    {device}
  </section>

  <section class="shots" aria-labelledby="shots-title">
    <h2 id="shots-title">Screenshots</h2>
    <ul>{shots}</ul>
  </section>

  <section class="sheet" aria-labelledby="facts-title">
    <div><h2 id="facts-title">Fact sheet</h2><dl>{facts}</dl></div>
    <div><h2>Features</h2><ul>{features}</ul>
      <h2>Controls</h2><table><tbody>{controls}</tbody></table></div>
  </section>

  <section class="kit" id="press" aria-labelledby="press-title">
    <h2 id="press-title">Press kit</h2>
    <p>Covers, screenshots and video for {title}, free to use in coverage, listings and videos about the game. Need another size, a build to review or a quote? Write to <a href="mailto:hello@kitelabgames.com?subject={title}">hello@kitelabgames.com</a> and you'll have it the same day.</p>
    <a class="plate" href="press/{zipname}" download>Download everything <small>ZIP, {zipsize}</small></a>
    <ul>{kit}</ul>
  </section>
</main>

<footer class="end"><span>© 2026 Kite Lab Games</span><nav aria-label="Footer"><a href="/work/">Client work</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="mailto:hello@kitelabgames.com">hello@kitelabgames.com</a></nav></footer>
<script>
/* Clips play only while they are on screen. */
(function () {{
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(es => es.forEach(e => {{ if (e.isIntersecting) e.target.play().catch(() => {{}}); else e.target.pause(); }}));
  document.querySelectorAll('video[data-loop]').forEach(v => io.observe(v));
}})();
</script>
</body>
</html>
'''

for slug, g in GAMES.items():
    d = ROOT / 'games' / slug; press = d / 'press'
    zipname = f'{slug}-press-kit.zip'
    if not (press / zipname).exists() or '--zip' in sys.argv:
      with zipfile.ZipFile(press / zipname, 'w', zipfile.ZIP_STORED) as z:
          for f, _ in g['kit']: z.write(press / f, f'{slug}-press-kit/{f}')
    e = html.escape
    out = PAGE.format(
        slug=slug, title=g['title'], meta=e(g['meta']), 
        nav=''.join(f'<li><a href="/games/{s}/"' + (' aria-current="page"' if s == slug else '') + f'>{x["title"]}</a></li>' for s, x in GAMES.items()),
        device=g['device'], status=g['status'], pitch=e(g['pitch']),
        body=''.join(f'<p>{e(p)}</p>' for p in g['body']), cta=g['cta'],
        shots=''.join(f'<li><a href="press/{full}"><img src="press/{th}" width="540" height="960" loading="lazy" alt="{e(cap)}"></a><span>{e(cap)}</span></li>' for th, full, cap in g['shots']),
        facts=''.join(f'<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>' for k, v in g['facts']),
        features=''.join(f'<li>{e(x)}</li>' for x in g['features']),
        controls=''.join(f'<tr><th>{e(k)}</th><td>{e(v)}</td></tr>' for k, v in g['controls']),
        zipname=zipname, zipsize=size(press / zipname),
        kit=''.join(f'<li><a href="press/{f}" download><b>{e(label)}</b><span>{f.rsplit(".", 1)[1].upper()}, {size(press / f)}</span></a></li>' for f, label in g['kit']))
    (d / 'index.html').write_text(out)
    print(slug, 'ok', size(press / zipname))
