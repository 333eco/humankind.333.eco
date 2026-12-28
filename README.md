# humankind.333.eco — the Forest of Humankind

One public page: each tree is a family whose relatives have confirmed to one another how they are related, drawn as one forest.
Plain static files, no build: `index.html` · `scene.js` (the whole picture: one pure function from the day's file, the viewer's
moment and a width to an SVG) · `page.js` (fetch, check, draw) · `lang.js` · `forest.css`. `hb.css` and `theme.js` are
login.333.eco's, byte-identical (pinned by `test/deploy.test.mjs`). `analytics.js` is the estate's visit counter.

**The data.** The page reads ONE file a day, made by login.333.eco from its kinship layer, with every floor applied there (no tree
below a floor of people, none until enough families pass it, a size and generation pair drawn only when several trees share it,
counts rounded down, no id, the order reshuffled daily). Imagined (shown first) reads `forest.sample.json`: **invented families**,
made by running login's own function on made-up links, so the sample can show no more than the real file will. ⛔ This repo never
holds that function or the spec: login's repo is private and holds both. The floors themselves are published in `legal/privacy.md`
(founder 2026-11-30), a promise they only ever change to protect families more. ⛔ Notes for counsel never go here (the repo is public).

**Imagined and Real** (founder 2026-11-30, *"show a toggle to switch to made-up data (default is made-up data)"*; 2026-12-01, *"Keep it,
Imagined first"*, amending the 11/29 rule that the sample stopped itself on 7 January 2027): a switch under the scene, **Imagined first
on every day**, Real one tap away (`login.333.eco/forest.json`). A file marked `"sample": true` is drawn only as Imagined and always under
its note; a real file only as Real. The deploy refuses an imagined day that is not marked a sample (`scripts/check-sample.mjs`, the first
step of `.github/workflows/pages.yml`; Pages deploys only through that workflow). The sample files stay. The named-crawler `noindex`
lines are gone: the page is open to search (founder 2026-12-01: *"lift it"*).

**The first screen is the scene** (`.forest-first`, 100svh; ⚠️ never hb.css's own first-screen class, which is centered and padded). The words keep two bands (the bar, the title and one line on the open sky on top, in the sky's own ink: `data-phase`, the sample note at the bottom over the undergrowth, never over a tree); `page.js` measures both and the scene fits between them, growing taller than the screen rather than drop or hide a tree. A **Full screen** button shows where the browser allows an element to go full screen (not iPhone Safari).

**The forest is 3D** (founder 2026-11-30): `world.js` is the pure model (each tree in its own hex cell, wider than the largest crown, taken from the day's seed and never its size; the undergrowth and the B-Bots' path outside the trees) and `backdrop()` the painted sky and rain, which is never given the file. `3d/main.js` (three.js 0.170.0, built to `dist/forest3d.js` (built output lives in `dist/`; `/check` skips it when it walks a folder, but its commit hook still reads it and prints MEDIUM warnings for the minified three.js, which never block) by `cd 3d && npm run build`; CI's `npm run check` fails if the served bundle is not the build of the source) only draws them: the sky behind, the forest in 3D in the middle (a camera six forest-radii away with the lens narrowed to fit, so perspective stays small), the rain in front. It drifts slowly; a sideways drag turns it, an up-down swipe still scrolls. The page loads it after the flat drawing has painted; under reduced motion, without WebGL, or on any failure the flat drawing (`scene.js`) stays. ⚠️ Headless Chrome's screenshot does not capture the WebGL canvas: read the frame with `canvas.toDataURL()` (a build with `preserveDrawingBuffer`).

**One look for both drawings:** `LOOK` in `scene.js` holds every color of the sky, the hills, the meadow and the path by the hour; the flat
drawing and the 3D view read the same. The hills read the screen alone; `meadow()` in `world.js` (flowers, lamps, fireflies) reads the date
alone and is always the same number, never one per family. A tree is never planted outside the clearing: it could be read as a family.

**The six cards** below the forest are drawn by `python3 art/cards.py`, which writes them into `index.html`; their colors, by day and by
night, are in `forest.css`. No text and no number in a drawing; the people sit under the Tree of Humanity, which is no one family.

**What the picture will not do**, each held by a test in `test/scene.test.mjs`: re-order trees by size · let two trees overlap or
leave the frame · let the sky, the weather or the rain depend on the data · rain harder anywhere · light one tree more than another ·
keep an earlier day's file. The weather follows the calendar (a downpour on 7 January, lights from 1 December to 7 January, a drizzle
about one day in five) and the sun and moon the viewer's own clock. Under reduced motion the scene is a still frame.

**The characters are stand-ins** drawn in code, not the illustrations: Tonsay™ in the sky form (seven stars holding the moon-bowl,
mute), the B-Elves™ on the moon in the Christmas season, B-Bots™ tending the ground (no heart drawn on them).

**The Khmer is our own draft** until a native reader approves it, and the page says so in Khmer.

**Rebuild the preview card** (`og.png`, no family data in it, sample or real): `node scripts/build-og.mjs`. Tests: `npm test`.

When this README and MA's memory disagree, memory is canonical.
