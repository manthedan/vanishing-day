# Step into the painting: how to build a world

A web page with a museum hall. Every picture on the wall is a doorway: walk up, the canvas opens into depth, step over the frame, and you stand inside the painting and can go anywhere, look back, look up. No libraries, plain WebGL 2. The finished example is `web/worlds/field` (Van Gogh, *Wheatfield with Crows*), built with the v1 scripts in `paintings/field/v1`. `web/worlds/keitele` is a good one to copy from.

## What makes it good

1. **Everything is the painter's paint.** Two sources only. *Canvas strokes*: the painting itself, cut into ~50–90,000 strokes, each pushed back to its true depth. *Library strokes*: 300–450 of the best strokes, cut out of the scan, reused for everything the painter didn't paint (the ground beyond the frame, the backs of things, the rest of the sky). No plain polygons, gradients, smooth shading or photo textures in sight. If you see a flat colour, cover it with strokes.
2. **From the painter's spot it IS the painting.** `pose(0,0,0,0)` and stepping up to the frame must match the original almost exactly (paint.py's `compare`, mean difference under ~6/255).
3. **From anywhere else it is a place.** Things have fronts, sides and backs. You can walk round the haystack, behind the tree, down the road and past what was the edge of the canvas. Look back: the frame stands there, open, with the gallery beyond, and the land goes on behind it as this painter would have painted it.
4. **It speaks in this painter's hand.** Seurat's world is dots, Cézanne's is slanted parallel patches, Hiroshige's is flat colour, clean black line and paper grain. Stroke shape, size, direction, density, colour jumps: study the scan close up and set `size`, `aspect`, `cell`, `lay`, `dir`, `sky` to suit. A world that could be anyone's is a failure. Go beyond the hooks (own shader programs in `programs`/`draw`) when the painter's language needs it.
5. **It is alive.** One or two things move, in the spirit of the picture, slowly and with a reason: rain, leaves, a tail, ripples, a passing train. And there is **one surprise** for those who walk far enough: something true to this painter (another of their public-domain motifs, a view that lines up with a second real painting, a small story), never a gimmick.
6. **It invites a walk.** Something draws you on: a path, a light, a far shore. The guided tour (30–75 s) is a good short film of it.

## Ground rules for builders

- Your files: `paintings/<name>/` (scripts, scans, notes) and `web/worlds/<name>/` (what is served). **Don't edit** other worlds, `index.html`, `main.js` or the gallery; in `museum.js` only your own entry in `pictures`. In `web/engine/` and `tools/` fix only a true bug, with the smallest edit that works for everyone (other builders are using these files this minute), and add a line to `ENGINE_CHANGES.md`. If you want a new feature, build it in your own `world.js` through the hooks.
- The machine is shared and busy. Prefix heavy jobs with `nice`. Run `free -g` first and hold off if less than 6 GB is available. One Python job at a time. Never kill processes you didn't start. Never `pkill` by a loose pattern.
- Python: `$PY` is a Python 3.11 or later with `requirements.txt` in it: `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt`, then `export PY=$PWD/.venv/bin/python`.
- Do the work yourself; start no subagents. Look at your pictures (Read the PNGs): judge by eye, like a painter, again and again. Most of the quality comes from the fifth to fifteenth look.
- Public-domain works only. Fetch extra scans with `tools/fetch_scan.py` (wait a few seconds between files; Commons is often "too busy", so retry). Never send names, emails or project details to any site.
- Size: aim for 6–9 MB per world, 12 at most.
- Speed: `portal` runs on phones too. Keep solids ≤ ~60,000 strokes, sky ≤ 32,000, `lay` cheap.

## Coordinates

Metres. x right, y up, z into the picture. The painter's feet are at (0, 0, 0), the eye E at (0, EYE, 0), and the canvas plane at z = ZC. You enter by crossing z = ZC between ±HW. Picture coordinates are always in a copy 1600 px wide: x right, y down, horizon (eye level) on row HOR.

`EYE` is how high the painter's eye was, in the world's metres: 1.6 standing on flat ground, more on a bridge, bank or hill. The hall visitor's eye is always 1.6, so the world is `K = EYE/1.6` times larger than its picture on the wall: `ZC = 3.2 K`, and everything you write in world metres stays true metres. `EYE > 1.6`: the visitor starts at that height at the frame and comes down to 1.6 further in (default: over the next 2.5 ZC). With `eye(x, z)` in the world def you decide it yourself, and with `height`/`terrain` you can build the hill they stand on (terrain is where feet are; the eye is `height + eye`; at the frame `height + eye` must equal EYE).

`hw`: half the picture's width on the wall. The bottom edge must stay above the floor: `hw ≤ 1.48·800/(H−HOR)`; the top must stay under 4.35 m: `1.6 + HOR/F·3.2 ≤ 4.35` with `F = 1600·3.2/(2 hw)`. Typical: 2.4 for a wide picture, 1.4–1.9 for upright ones. Larger `hw` = wider field of view = deeper-feeling world. Choose the horizon honestly: vanishing lines, eye level of people, the far shore.

Seen depth: ground at row y is `EYE·F/(y−HOR)` metres away. Check sizes against real things (a person 1.6–1.7 m, a door 2 m) and pick EYE so they come out right.

## Step by step

1. `mkdir -p paintings/<name>/look`; read the scan at several zooms (`p.grid(box=…)` writes a labelled enlargement to `paintings/<name>/build/`). Decide horizon, EYE, hw, what each part is, how far away, and what surrounds the picture on all sides.
2. Write `paintings/<name>/build.py` (`paintings/keitele/build.py` is a good one to copy from): crop, label with polygons, `show_labels()`, look, refine until object edges are right to ~3 px. **Labels decide quality**: a stroke never crosses a label border, and a sloppy border leaves a halo of tree on the sky. For soft or lacy borders refine by colour (Lab distance, GrabCut) inside a polygon.
3. `find_strokes` → give each stroke a depth → `canvas(z)`. `behind(...)` for each thing that stands in front of something. `candidates` → `library`. `sky`. `Map(...).write` for a ground plan if the ground has shapes (paths, shadows, water). `export(scene=…)` with any numbers `world.js` needs.
4. Give the picture its entry in `pictures` in `web/museum.js` (below), and write `web/worlds/<name>/world.js` (below that).
5. Look: `export WORLD=<name> PORT=<yours>`; `tools/look.sh serve` once; `tools/look.sh open`; `tools/look.sh shot a "0,0,0,0" b "0,4,0,0" …`; `tools/look.sh sheet S a b c d`; Read the PNG in `paintings/<name>/look/`. After changing files, `open` again. `tools/look.sh tour 0 4 12 …` takes stills of the guided walk at those seconds. `tools/look.sh close` when finished (and stop your server).
6. Repeat 2–5 until it is beautiful from everywhere, then tour, surprise, performance, notes.

The slow steps are cached in `build/cache`, so a rerun with unchanged labels takes seconds.

## paint.py

A builder starts with `import sys; sys.path.insert(0, sys.path[0]+"/../../tools")` and `from paint import *`. That gives numpy as `np`, `cv2`, `Image`, `ROOT`, `smooth`, and:

- For pictures: `soften(im, sigma)`; `scaled(im, to)` and, for labels, `scaled_hard(im, to)`, `to` being `(width, height)` or how many times as large; `lab_of(bgr)`, `grey(bgr)`; `save_jpg(file, im, quality)`, `save_webp(file, im, quality)`.
- For masks: `dilate`, `erode`, `closed`, `opened`, each `(mask, n)` with `n` the pixels across, or `(high, wide)`, and `oval=True` for a round brush; `big_parts(mask, least)`, `biggest_part(mask)`.
- `carry(values, known)` gives every spot the value of the nearest known one: a cut-out's own colour carried past its edge, a sky carried outwards. `lean(grey, sigma)` is the way the paint runs. `heading(az, el)` is a direction in the world.

- `p = Painting(name, scan, crop, hor, hw, eye, longest=4096, adjust=None)`. `p.small` (1600 wide, BGR), `p.big` (≤4096), `p.full`, `p.cls` (labels, 1600 wide), `p.F`, `p.ZC`, `p.H`.
- Labels: `p.poly(kind, polygon, …)`, `p.show_labels()`, or write to `p.cls` directly; `p.cls[p.spot(x, y)]` reads them at any places. Kinds: 1 is sky (depth ~200, never sways). 2 crop and 5 bushes sway by default. 3 path, 4 grass, 6 and up your own.
- `p.heal(mask)` paints something out using nearby paint. `p.lift(mask)` first cuts it out as a sprite (a bird, a boat, a person). Lift, then heal: then the thing can move, turn to face you, or stand at its own depth with nothing behind it missing.
- `p.find_strokes(size=1, layers=…, angle=…)`: array of `[x, y, angle, length, width, kind, layer]`. `size` .5 for fine work, 1.5 for broad.
- Depth helpers: `p.ground_z(x, y, far, level)`, `p.march(x, y, surface)` for hills and crops, `p.at(x, y, z)` → world point, `p.px(X, Y, Z)` → picture point. For round things give the depth of the front surface; for walls the depth of the plane.
- `p.canvas(z, kind)` writes the strokes, and `build/depth.png` to check (near = blue, far = red).
- `p.behind(mask, depth, kinds, groups)` lays library strokes where something in front hid what is behind, so no hole opens as you walk round it.
- `c = p.candidates()` measures strokes that can be cut out: `c["kind"], c["L"], c["a"], c["b"], c["ang"], c["len"], c["wid"], c["x"], c["y"]`. `p.library({"name": (mask, how_many), …}, cell=(512, 80), cols=8)`: at most 512 in all; `cell` is each stroke's box in the atlas (dots: `(96, 96)`, with `candidates(aspect=(.8, 2), min_len=8…)`; broad patches `(384, 128)`). Look at `build/library.png`: throw out muddy or double strokes with tighter masks. Give every surface its own light, middle and dark groups.
- `p.sky(tone, wobble, scale, warp, colour=f(az, el), angle=f(az, el))` writes the sky all round. Look at `web/worlds/<name>/sky.png` (until it is packed). For a sky with a clear structure (rays, bands, gradation) give your own `colour` and `angle`.
- `g = Map(x0, z0, size)`: a ground plan. `g.shape(polys)`, `g.line(points, half)` (signed distance and direction of a path), `g.distance(mask)`, `g.seen(p)`, `g.write(p, [r, g, b], [r, g, b])`.
- `compare(p, "look/x.png")` from a shot of `"0,0,0,0"`.
- After every build: `python3 tools/pack_bins.py`. It packs each `x.bin` as `x.bin.json` and each `x.png`, without loss, as `x.webp`; these are what the page reads. When all is done, `python3 tools/pack_bins.py alpha <name>/strokes.webp` (and for any other `.webp` with soft edges) packs its transparency tighter, with the same pixels.

## museum.js

What the hall must know of a picture before its world has come. The hall opens with this and `flat.jpg` alone; the world's own module and its other files follow when you come near. Until then a world knows only its `frame` and `about` (`w.def`); `await w.learn()` adds what `world.js` says, and `w.build()` does so by itself, fetches the files, runs `setup()` and `solids()` and puts everything on the card, all at the same time. The first name in `hall` is the picture visitors start in front of: the lines at the top of `index.html` ask for its files before there is any code, so change them with it.

```js
export const pictures = {
  name: {
    frame: { H, HOR, HW, EYE },          // must equal build.py's
    about: { who, title, when, lines: ['up to 5 short lines for the wall label', '', 'last lines: an invitation'], credit: 'Scan: museum.' },
  },
```

## world.js

```js
import { clamp, mix, ease, random } from '../../engine/gl.js';
export default {                         // frame and about are in museum.js
  files: { ground: null, sprites: 'sprites.webp' },   // defaults: painting.jpg strokes.webp sky.webp ground.webp canvas.bin scene.json. null = not used
  terrain: `return 0.;`,                 // GLSL body of float terrain(vec2 p), p = (x, z)
  height: (x, z) => 0,                   // the same in JS
  eye: (x, z) => 1.6,                    // optional, see Coordinates
  walk: (x, z, S, w) => [x, z],          // optional: keep the visitor off walls, trunks, deep water. S.x, S.z = where they are now
  tone: `vec3 tone(vec3 X) { … }`,       // bare ground colour between strokes; may use uGround
  lift: 0, reach: 115,                   // height of the crop above terrain; how far the ground plane goes
  rings: 7,                              // optional: how far ground strokes are laid. 7 reach some 80 m, each more doubles it. Where the visitor can look further over open ground, raise both, or a bare strip stands on the horizon
  skyish: 0,                             // 1 if the sky is blue and the ground isn't: keeps scraps of sky out of the ground. 0 when the ground itself is blue
  sway: `float swayOf(float kind, vec3 X) { … }`,  fade: `vec2 fadeOf(float kind) { return vec2(.40, .74); }`,
  lay: `void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) { … }`,
  solids(b, w) { … },                    // or *solids(b, w) with yield now and then for long jobs
  sky: { groups, layers: [[8000, 1.5], [24000, 1]], size: 1, pull: .62, jitter: .35 },   // false = no sky strokes
  strip: '.1, 1.3',                      // optional: how far past the painter's spot (hung metres) ground strokes come right up to the edge of the canvas. Sooner ('.02, .35') when bare ground shows there as a band
  setup(w) {}, step(w, dt, me, calm) {}, reset(w) {},   // w.state is yours; me = { x, y, z, right } or null when nobody is inside
  enter() {}, free(w) {},                // optional: the moment a visitor steps over the frame; when the world's memory is given back
  programs: (D, def, sh, R) => ({ name: [vertex, fragment] }), build(w, tools) {}, draw(w, V) {}, late(w, V) {}, uniforms: (w, V) => ({ uMine: 1 }),
  sound: { wind: 1, leaves: 0, rain: 0, water: 0 },   // the weather, made of noise. whistle: how often a steam whistle has been blown; count it up and it is heard (train)
  light: [1, 1, 1],   // light: colour of daylight on frames standing in this world
  tour: [[seconds, x, z, yaw, pitch], …],
};
```

**Canvas strokes** fade out as you leave the painter's spot (`moved(X)`: distance from E over distance of X from E, between the two numbers of `fadeOf`), because then they are seen from the side they weren't painted for. Library strokes must be there to take over: the ground does it by itself; for things, `solids`.

**`lay`** is called for every ground stroke. Set `s.grp = G_<group>` always. Flat strokes: `s.flat_ = true; s.ax = direction`. Standing ones (crop, grass): `s.flat_ = false; s.phi = lean`, and raise `s.y`. Also `L, thin, heff` (how much paint), `shade, bias, g` (0 = none here), `sway, tint, toward, xz`. Helpers: `vnoise(vec2)`, `hash3`, `terrain`, `gust`, `onCanvas(X)`, `moved(X)`, `uGround`, `uPaint`, `uTime`. See the struct in `web/engine/shaders.js` and `lay` in the field.

**`solids(b, w)`**, a `Brush`: every stroke is picked from the groups you name, closest to the colour you ask for (0–255 rgb), then tinted towards it (`pull`). Take colours from the painting: `const px = await w.pixels('paint')` in `setup` (async), or numbers in `scene.json`.
- `b.face(o, u, v, { L, dir: (s, t) => [along u, along v], colour: (s, t, p) => rgb, groups, inside: (s, t) => bool, flip })`: a flat four-sided face. Strokes with a normal are only drawn as seen from both sides, so build both sides if it is a thin wall.
- `b.drum([x, 0, z], y0, y1, r0, r1, …)`: cone or cylinder. `b.blob(centre, [rx, ry, rz], …)`: foliage. `b.band(r, y0, y1, …)`: hills, woods or a town all the way round. `b.stroke(p, dir, L, { n, W, groups, rgb, sway })`: anything else.
- **Strokes that hang at one distance flicker** unless their order is fixed: their depths differ by less than the depth buffer can tell, so the one on top changes with every small turn of the head. Giving them all the same depth is **not** enough: cards round differently, and on a Mac equal depths come out unequal in every frame, which is far worse. So sky strokes are never compared with each other: they are drawn without leaving their depth (`depthMask(false)`), at `gl_Position.w * FARTHEST`, and the order of the rows decides, last on top. The engine does this for the sky strokes of the canvas and for `skyData`. If you draw them yourself, use `laySky(buffer, …)` for sky alone and `layStrokes(P, buffer)` for a program made from `canvasStrokes()` (both from world.js), and order the rows with `inOrder(rows, key)` from gl.js. Order of drawing: background, sprites, ground, solids, `def.draw`, library sky, canvas, `def.late(w, V)` (for marks painted over his canvas).
- A number used to pick something at random in a fragment shader (`hash3(int(v * big))`) must arrive `flat`, or it picks something else from one frame to the next.
- Strokes the painter could see from E are held back until you walk away, automatically (`hidden`), so solids never spoil the view from the frame. That test uses the canvas strokes' depths, so put solids at the same depth as the paint they continue.

**Sprites** (from `lift`): fill `w.spriteData = new Float32Array(n * 12)` in `setup`, one row each: x, y, z, wing (0), width, height, roll, 1 = turns to face the viewer / 0 = flat to the canvas, u0, v0, u1, v1 (from `w.scene.sprites[i].uv`), and call `w.updateSprites()` in `step` when they move. Bottom of the sprite at `y − height/2`.

**`programs`/`draw`**: your own passes. `V` = camera; `const P = w.use(w.P.name, V, { uMore: 1 })` takes the program and sets the common uniforms, those of your `uniforms(w, V)` and the ones you give with it; `P.tell({ uMore: 2 })` changes some between two drawings. A whole number or a broken one, a list of 2, 3, 4 or many: `tell` knows from the program what each one is, and passes over names it hasn't got. Then draw, with what gl.js and world.js have for it: `cards(buffer)` (strokes and sprites, one card per row), `triangles(buffer)` (a mesh; `triangles()` alone fills the screen), `rings(P)` and `ring(P, level, R, M)` (squares round the visitor), `glaze()` … `solid()` round anything see-through, `mirror(slot, w, h)` for a picture to draw into. `sh.common(D, terrain)` has all the helpers and `proj`, `projCard`, `flatten`; `sh.atlasFrag(D)` draws a library stroke. Pieces of shader that several worlds share have a name in shaders.js (`toAtlas`, `tintOf`, `through`, `fromLibrary`, `skyAt` …); `swap(text, [old, own], …)` puts your own line in the place of one of the engine's and complains when that line has changed.
In a vertex shader, honour looking in from outside: `uMode == 0` → `float fl = flatten(X.z); C = E + (X − E) * fl`, scale offsets by `fl`, and drop what is nearer than the canvas plane or `cut(X)`. Whatever else looks different inside must not change with `uMode`, or it jumps in the very moment you step over the frame: use `over()`, which is 0 in the hall and has come to 1 well before the frame, as in `mix(outside, inside, over())`. Extra files go in `files` and arrive as blobs in `w.files`. `build(w, { hang, texture, buffer, addTexture, unpack, UNIT })` puts them on the card: `await hang('uExtra', 'map', { most: 2048 })` hangs the picture `files.map` in the slot `uExtra` (there are `uExtra` to `uExtra4`; `first: true` when it is what shows of the world from across the hall), with the options of `texture()`: `mips`, `near`, `wrapX`, `wrapY`. `texture(list, { data: [w, h] })` makes one of numbers; give it to `addTexture(UNIT.uExtra2, t)`. What you hang and what you keep in `w.B` is given back with the world, also when the world is given up while your `build` is at work.

**Tour**: seconds, x, z, yaw, pitch. yaw 0 = into the picture, positive = right, may run past ±π so turns go the short way. z up to ZC is outside. Start about `z = −4.1` (in *hung* metres × K), pause ~2 s at z = 0 where it matches the painting, cross, walk slowly (≤ 1.6 m/s), turn gently (≤ 40°/s), look back at the frame once, end on the best view.

**In the page**: `await portal.pose(x, z, yaw, pitch, { away: true, time: 20, steps: 0 })`. `z ≤ ZC` counts as outside looking in; `away: true` puts you behind or beside the frame inside the world. `time` sets the world's clock, `steps` runs that many seconds with you inside. `portal.worlds.get(name)`, `portal.quality`.

## One thing at a time

Things that happen by themselves are kept as one value that says what is going on and carries what belongs to it, never as flags side by side that could contradict each other: `s.storm = { is: 'flash', t, az }`, not `flashing`, `flashT` and `flashAz`. What follows from it is worked out (`glow(w)`), not kept. A single yes or no, a counter or a clock stays what it is. `reset()` puts the whole value back. In `tests/invariants/page/stories.js` there is a place for what must hold about it; try it just on either side of every distance and every number of seconds.

How much of a world is on the graphics card (`w.card` in world.js; `w.ready`, `w.building` and `w.failed` are read from it):

```mermaid
stateDiagram-v2
    [*] --> off
    off --> hanging: build()
    hanging --> ready: all of it is there
    hanging --> failed: its files can't be had, or it can't be built
    hanging --> off: the card went
    hanging --> dropped: free(), stop()
    dropped --> off: it has stopped, and given everything back
    dropped --> hanging: build(), which waits for that
    ready --> off: free(), stop()
    failed --> hanging: build()
```

The sound (`is` in sound.js; what is asked is whether the browser lets the page be heard):

```mermaid
stateDiagram-v2
    [*] --> off
    off --> asked: click
    asked --> on: yes
    asked --> off: click, or no
    on --> off: click
```

The page out of sight, or a call, only holds it up: it stays `on`, and goes on when the page is seen again or at the next tap.

The music beside it (`piece` and `#gone` in music.js; which piece belongs where stands in `music/programme.js`, and `tools/music.py` makes the files). It goes on the loudspeaker's own clock, which stands still while the sound is off:

```mermaid
stateDiagram-v2
    [*] --> quiet
    quiet --> playing: its time has come, and the file is here
    playing --> fading: you are somewhere else
    fading --> playing: you are back within 3 s
    fading --> quiet: 3 s later. Its time comes 8 s after you came
    playing --> quiet: it has ended, or can't be played. Its time comes a minute later
```

The cat in the garden (`does` in cat.js). On its way home, or not, goes with all three:

```mermaid
stateDiagram-v2
    [*] --> going
    going --> sitting: it is there, or stuck for 4 s
    sitting --> going: it has sat long enough, or shows you the way home
    going --> fleeing: you are nearer than 1.45 m
    sitting --> fleeing: you are nearer than 1.45 m
    fleeing --> going: you are further than 3.4 m
    fleeing --> sitting: it has reached its own door
```

The storm in the jungle (`storm`), and the painter in the harbour (`painter`, null until she comes):

```mermaid
stateDiagram-v2
    [*] --> calm
    calm --> flash: its time has come, and you are inside
    flash --> calm: after 3.2 s, or you leave
```

```mermaid
stateDiagram-v2
    [*] --> null
    null --> there: you are more than 13 m from where you came in
    there --> there: you look again after more than 1.1 s (one stroke more)
    there --> null: reset()
```

## Before you say it is done

- [ ] `compare` from "0,0,0,0" under ~6/255, no visible seams or specks; the view from the hall ("0.6,-4,-.05,0") looks like the painting.
- [ ] Shots just inside the frame, at 2–4 places in the scene (yaw every 60° at the main one), far out beyond the picture, up at the sky (pitch 1), down at your feet (pitch −.9), and back at the frame from inside. In none of them: holes, bare background, floating strokes, stretched cards, hard rectangular edge of the original canvas, things you can see through, repeated patterns.
- [ ] Walk the join between canvas strokes and invented ones: step z = ZC+.5, +1, +2, +4, +8 and compare. No popping, no colour jump.
- [ ] `walk` stops you where a body would stop, never traps you (test by script: many random walks), and you can always get back to the frame.
- [ ] Movement, surprise and tour looked at in several frames each.
- [ ] A phone-shaped window (`tools/look.sh open 390 844`) still shows the picture well.
- [ ] `node tests/bugs/run.mjs --world <name>` holds: every bug this museum has had, looked for in your world (see `tests/bugs/README.md`).
- [ ] No console errors. Frame time: `tools/look.sh eval "(async()=>{const g=portal,t=performance.now();for(let i=0;i<60;i++){g.step(.016);g.render()}return (performance.now()-t)/60})()"` ≤ ~3 ms here.
- [ ] `paintings/<name>/NOTES.md`: what is the painter's and what is invented, the surprise, sources and licences, known weak spots, 3–5 poses that show it at its best.
