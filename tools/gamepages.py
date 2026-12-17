"""Builds /games/arrow-bay/ and /games/hue-drift/ (game page + press kit). Run: python3 tools/gamepages.py"""
import os, zipfile, pathlib, html
ROOT = pathlib.Path(__file__).resolve().parent.parent
LOGO = '<svg width="34" height="40" viewBox="0 0 34 40" aria-hidden="true"><g stroke="#fffaf0" stroke-width="2" stroke-linejoin="round"><path d="M17 2 31 14 17 19Z" fill="#f5b82e"/><path d="M17 2 3 14 17 19Z" fill="#2f7de1"/><path d="M3 14 17 19 17 38Z" fill="#2fb36d"/><path d="M31 14 17 19 17 38Z" fill="#e8453c"/></g></svg>'

def size(p):
    b = os.path.getsize(p)
    return f'{b / 1048576:.1f} MB' if b >= 1048576 else f'{round(b / 1024)} KB'

GAMES = {
 'arrow-bay': dict(
  title='Arrow Bay', cls='ab', theme='#0a4757',
  meta='Arrow Bay is an arrow puzzle on a riverside pier by Kite Lab Games: push crates onto a seven-slot barge, three of a colour sail away. Fact sheet, screenshots, covers and trailers.',
  status='Coming first to CrazyGames',
  pitch='Every crate on the pier knows one direction. The puzzle is the order you push them in.',
  body=['Click or tap a crate and it slides off the pier the way its arrow points, as long as nothing stands in its way. Crates land on a seven-slot barge. Three of a colour sail away, but seven aboard sinks it, so the question is never only which crate can move, but which one should go first.',
        'Hundreds of piers grow from a 3×3 warm-up to a packed 7×9, and a bot plays every one before each build to prove it can be cleared.'],
  device='<div class="device"><video src="press/preview-portrait-1080x1620.mp4" poster="/assets/media/arrow-bay-play.jpg" autoplay muted loop playsinline preload="metadata" aria-label="Arrow Bay trailer"></video></div>',
  cta='<a class="btn buoy" href="/#play">Play a level on the home page</a><a class="btn" href="#press">Press kit</a>',
  shots=[('thumb-screenshot-1-crate-in-flight.jpg', 'screenshot-1-crate-in-flight-1080x1920.png', 'A crate in flight to the barge'),
         ('thumb-screenshot-2-three-sail-away.jpg', 'screenshot-2-three-sail-away-1080x1920.png', 'Three yellows sail away'),
         ('thumb-screenshot-3-full-pier.jpg', 'screenshot-3-full-pier-1080x1920.png', 'A packed 7×9 pier'),
         ('thumb-screenshot-4-level-cleared.jpg', 'screenshot-4-level-cleared-1080x1920.png', 'Pier cleared')],
  facts=[('Developer', 'Kite Lab Games, Kolkata, India'), ('Release', 'CrazyGames first (web). Version 0.3.0 is the release candidate.'),
         ('Platforms', 'Any modern browser, desktop or phone'), ('Price', 'Free'), ('Size', '114 KB for the whole game, fonts included'),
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
  title='Hue Drift', cls='hd', theme='#0b0d18',
  meta='Hue Drift is a one-thumb colour arcade game by Kite Lab Games: spin the ring so every falling orb lands on its own colour. Play it here, plus fact sheet and press kit.',
  status='In development · Google Play first',
  pitch='Four colours, one ring, and orbs that refuse to slow down.',
  body=['Tap left or right to spin the ring so each orb lands on the segment of its own colour. Every catch makes the next one fall faster, and one miss ends the run.',
        'It is made for the minute you spend waiting for a bus: no signal needed, one thumb, and a run is over before the bus is.'],
  device='<div class="device phone"><div class="cover" data-cover><video src="/assets/media/hue-drift-play.mp4" poster="/assets/media/hue-drift-play.jpg" autoplay muted loop playsinline preload="metadata" aria-label="Hue Drift gameplay"></video><button class="btn buoy" type="button" data-play>Play it here</button></div></div>',
  cta='<a class="btn" href="#press">Press kit</a>',
  shots=[('thumb-screenshot-1-start.jpg', 'screenshot-1-start-1080x1920.png', 'The start screen'),
         ('thumb-screenshot-2-catch.jpg', 'screenshot-2-catch-1080x1920.png', 'Two orbs on the way down'),
         ('thumb-screenshot-3-faster.jpg', 'screenshot-3-faster-1080x1920.png', 'Fourteen in, and faster')],
  facts=[('Developer', 'Kite Lab Games, Kolkata, India'), ('Release', 'Google Play first. Playable on this page now.'), ('Platforms', 'Android (coming), any modern browser'),
         ('Price', 'Free. Ads only after a run ends, and a continue only if you ask for it.'), ('Size', '5 KB for the web version'), ('Input', 'One thumb. Left and right arrow keys on a computer.'),
         ('Offline', 'Yes, no signal needed'), ('Language', 'English')],
  features=['One-touch controls: you are playing within a second.', 'Speed rises with every catch, so no two runs feel the same.',
            'Your best score is kept on your device, nowhere else.', 'Small enough to play on the oldest phone in the house.'],
  controls=[('Tap the left half', 'Spin the ring left'), ('Tap the right half', 'Spin the ring right'), ('← →', 'Spin on a computer'), ('Space', 'Start a new run')],
  kit=[('cover-landscape-1920x1080.png', 'Cover, landscape'), ('feature-graphic-1024x500.png', 'Feature graphic, Google Play size'), ('icon-512x512.png', 'Icon'),
       ('screenshot-1-start-1080x1920.png', 'Screenshot 1, start screen'), ('screenshot-2-catch-1080x1920.png', 'Screenshot 2, a catch'),
       ('screenshot-3-faster-1080x1920.png', 'Screenshot 3, faster'), ('gameplay-portrait-540x960.mp4', 'Gameplay, portrait, 18 s, silent')]),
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
<meta name="theme-color" content="{theme}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/anton.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top solid {cls}"><div class="wrap">
  <a class="logo" href="/" aria-label="Kite Lab Games, home">{logo}<b>Kite Lab <span>Games</span></b></a>
  <nav aria-label="Main"><a href="/games/arrow-bay/"{ab_cur}>Arrow Bay</a><a href="/games/hue-drift/"{hd_cur}>Hue Drift</a><a href="/#studio">Studio</a><a href="/#contact">Contact</a></nav>
</div></header>

<main id="main">
  <section class="band {cls} gp" aria-labelledby="title">
    <div class="wrap game{flip}">
      {device}
      <div>
        <span class="status"><i></i>{status}</span>
        <h1 class="title" id="title">{title}</h1>
        <p class="pitch">{pitch}</p>
        {body}
        <div class="ctas">{cta}</div>
      </div>
    </div>
  </section>

  <section class="shots" aria-labelledby="shots-title">
    <div class="wrap">
      <h2 class="tag" id="shots-title">Screenshots</h2>
      <ul>{shots}</ul>
    </div>
  </section>

  <section class="sheet" aria-labelledby="facts-title">
    <div class="wrap">
      <div>
        <h2 class="h" id="facts-title">Fact sheet</h2>
        <dl>{facts}</dl>
      </div>
      <div>
        <h2 class="h">Features</h2>
        <ul class="feat">{features}</ul>
        <h2 class="h">Controls</h2>
        <table><tbody>{controls}</tbody></table>
      </div>
    </div>
  </section>

  <section class="kit" id="press" aria-labelledby="press-title">
    <div class="wrap">
      <span class="tag">Press kit</span>
      <h2 class="title" id="press-title">Take what you need.</h2>
      <p class="intro">Covers, screenshots and video for {title}, free to use in coverage, listings and videos about the game. Need another size, a build to review or a quote? Write to <a href="mailto:hello@kitelabgames.com?subject={title}">hello@kitelabgames.com</a> and you'll have it the same day.</p>
      <a class="btn buoy zip" href="press/{zipname}" download>Download everything<small>ZIP · {zipsize}</small></a>
      <ul class="files">{kit}</ul>
    </div>
  </section>
</main>

<footer><div class="wrap">
  <span>© 2026 Kite Lab Games · Made in Kolkata</span>
  <nav aria-label="Footer"><a href="/work/">Client work</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="mailto:hello@kitelabgames.com">hello@kitelabgames.com</a></nav>
</div></footer>
{script}
</body>
</html>
'''
HD_SCRIPT = '''<script>
document.querySelector('[data-play]').addEventListener('click',function(){
  var f=document.createElement('iframe');f.src='play.html';f.title='Hue Drift';f.allow='autoplay';
  document.querySelector('[data-cover]').replaceWith(f);f.addEventListener('load',function(){try{f.contentWindow.focus()}catch(e){}});
});
</script>'''

for slug, g in GAMES.items():
    d = ROOT / 'games' / slug; press = d / 'press'
    zipname = f'{slug}-press-kit.zip'
    with zipfile.ZipFile(press / zipname, 'w', zipfile.ZIP_STORED) as z:
        for f, _ in g['kit']: z.write(press / f, f'{slug}-press-kit/{f}')
    e = html.escape
    out = PAGE.format(
        slug=slug, title=g['title'], meta=e(g['meta']), theme=g['theme'], cls=g['cls'], logo=LOGO,
        ab_cur=' aria-current="page"' if slug == 'arrow-bay' else '', hd_cur=' aria-current="page"' if slug == 'hue-drift' else '',
        flip='' , device=g['device'], status=g['status'], pitch=e(g['pitch']),
        body=''.join(f'<p>{e(p)}</p>' for p in g['body']), cta=g['cta'],
        shots=''.join(f'<li><a href="press/{full}"><img src="press/{th}" width="540" height="960" loading="lazy" alt="{e(cap)}"></a><span>{e(cap)}</span></li>' for th, full, cap in g['shots']),
        facts=''.join(f'<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>' for k, v in g['facts']),
        features=''.join(f'<li>{e(x)}</li>' for x in g['features']),
        controls=''.join(f'<tr><th>{e(k)}</th><td>{e(v)}</td></tr>' for k, v in g['controls']),
        zipname=zipname, zipsize=size(press / zipname),
        kit=''.join(f'<li><a href="press/{f}" download><b>{e(label)}</b><span>{f.rsplit(".", 1)[1].upper()} · {size(press / f)}</span></a></li>' for f, label in g['kit']),
        script=HD_SCRIPT if slug == 'hue-drift' else '')
    (d / 'index.html').write_text(out)
    print(slug, 'ok', size(press / zipname))
