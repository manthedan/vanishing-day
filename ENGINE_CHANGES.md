# Changes to web/engine and tools made while worlds are being built (newest last)
- 23:22 (museum) `tools/queue_up.py`: importing paint.py now takes one of five places and waits while less than 5 GB of memory is free (another job on this machine needs a lot tonight). It prints a line when it waits. If it gives up after nine minutes, go on writing and run the script again later. If you have scripts that load big arrays without paint.py, put `import queue_up` first. Close your browser (`tools/look.sh close`) whenever you won't need it for a while.
- 00:30 (museum) solidStrokes: strokes that face the viewer never look longer than half their distance, so foliage in your face no longer turns into big blurred slabs. Surface strokes (with a normal) are as before. gl.js uploads pictures in strips (`textureInSteps`), same pixels.
- 00:35 (museum) `w.pixels()` reads big pictures in strips; `reset()` of a world is no longer called before its setup() has run. New: `tools/look.sh slow` (page open) loads your world again and lists every frame it held up. Worlds load while the visitor is strolling past other pictures, so long loops in setup(), solids() and build() must pause every few milliseconds: `yield` in solids() after every few hundred strokes, `if (!(i & 255)) await breathe();` elsewhere. Please run it before you report; aim for no frame over 60 ms.

- `free(w)` in a world's definition: called whenever its memory is given back. The engine deletes `w.tex`, `w.B` and `w.P` by itself; delete there what else you made on the graphics card (a framebuffer for a mirror, say). For drawing without buffers use `emptyArray()` from world.js, never a vertex array of your own kept in `w.state`: it doesn't survive the card being taken away.
- `whole: true` in a world's definition: until the picture opens, the engine shows `flat.jpg` (the untouched painting) and not `painting.jpg`, which may have lost whatever was lifted out of it (crows, a cat, flowers).
- Raw `.bin` files are packed as text (`x.bin.json`) by `tools/pack_bins.py`, because the hosted page doesn't give `.bin` files to visitors on a public link. World code still says `'x.bin'` and still gets the same bytes. Run the tool after a build script that writes a `.bin`.

## Skies that stand still
- Sky strokes are drawn without leaving their depth (`laySky`, `layStrokes` in world.js), so the order of painting decides which one is on top, never the depth buffer. A first try only put them all at the very end of the depth range (`z = w`). That held on an NVIDIA card and flickered wildly on a Mac, whose card rounds `w / w` to a hair less than 1.
- New uniform `uPart` in `canvasStrokes()`: 0 all strokes, 1 only the sky, 2 all but the sky. `inOrder(rows, key)` in gl.js sorts rows; `makeSky` returns them shuffled. The library sky is drawn before the canvas. New hook: `def.late(w, V, gl)`, after the canvas.
- keitele, shower, murnau and sun had their own ways of layering the sky by depth; now they sort their rows. sun paints its light in two passes, day and night, over the canvas.
- church: the whorls no longer break off at the edge of his canvas where a tree or a roof reaches it (`sky.png`, `build.py`).
- jatte: the dots on the lawn changed colour from frame to frame, because the number their colour is drawn from was interpolated. It is `flat` now.

## Every past bug, for every world
- `tests/bugs/`: what the bugs so far have in common, as things that must hold for every world. `node tests/bugs/run.mjs --world <name>` before you say a world is done.
- New in every shader: `over()`, 0 in the hall and 1 from well before the frame on. What looks different inside changes with this and no longer with `uMode`, so nothing jumps while you step over the frame. `canvasStrokes()` and `groundStrokes()` do so by themselves.
- Also new there: `trim()`. A brush mark that lies on something and reaches through the frame is cut off at the frame now, not left out until you are inside. `solidStrokes()` does it by itself; a world that replaces text in that shader must look for the new lines.
- New in a world's definition: `strip` (ground strokes come up to the edge of the canvas sooner) and `enter()` (called when a visitor steps over the frame).
- A guided walk that starts behind a bench now goes round it (`roundBenches` in visitor.js).
- `free()` gives back everything a world had on the card, programs and vertex arrays too, also when it is freed half way through loading.

## On a phone
- Two round buttons for a thumb, `#hold` and `#step`: forward and back, in `#thumb`. They stay where they are, so the foot of the page has two rows at most on a phone: `tests/bugs` family `phone`.
- `unpack()` never gives a picture larger than the card takes (4096 on many phones), whatever `most` says; it halves it. Read places in a picture as parts of its size, not as pixels: family `limits`.

## Laws nobody had written down
- `tests/invariants/`: what must be true of the museum in general, tried out in every order. `node tests/invariants/run.mjs wiring --world <name>` tells you whether your world gives its shaders all they ask for (and no NaN) and leaves the graphics card as it found it.
- `build()` (world.js): one build of a world at a time. One that was overtaken, because the world was freed or the card went, stops at its next pause, gives back what it made, and is no failure; the next one waits for it. `free()` during a build leaves the clearing up to that build, so `w.tex`, `w.B` and `w.P` stay what they are until your `build()` has ended. New: `stop()`.
- A new card gets nothing until the work for the last one has ended (`open()` in main.js), and nothing is drawn or walked in that isn't ready (`show()`).
- Only what may stay is hung (`stock()`): standing still between many pictures no longer builds and frees for ever.
- visitor.js: a guided walk starts from standing, and ends before a picture that can't be had. Walking goes in steps of a centimetre at most (times the size of the world), so `walk()` in your world is called several times a frame, about four at a walk. What it does must depend on where the visitor is and wants to go, not on how often it is asked: a pull of so much per call (harbour had one) becomes several times as strong. And whoever you put back to a wall stands on its very edge, where rounding may say "inside": give a rule like "never hold somebody who is already in there" a centimetre of slack (murnau let everybody into its houses for want of it). `node tests/invariants/run.mjs push --world <name>` finds both.

## Sooner
- The hall opens with its first picture and nothing else: 0.4 MB instead of 15. The other pictures come one after the other, nearest first, and until then a primed canvas hangs in their frame. Then the world before you, then those you come near.
- `frame` and `about` of every picture are in `web/museum.js`; a world's `world.js` takes them from there and is fetched only when you come near. Until `w.learn()` has come, `w.def` is only these two.
- A picture whose `world.js` can't be had hangs all the same, and stays shut. Only without its `flat.jpg` is it left off the wall. That goes for the first picture too: the hall no longer waits for its world.
- `canvas.json` is `canvas.bin` now (paint.py writes it), packed like every `x.bin`: column by column, deflated, as text in `x.bin.json`. 40 MB of numbers became 10. `w.files.x` of an `x.bin` is the ArrayBuffer itself, without `await …arrayBuffer()`; `strokes(raw)` in gl.js makes numbers of a canvas. `python3 tools/pack_bins.py show WORLD/x.bin` prints one. The same tool turns every `x.png` into an `x.webp` without loss, half as big: say `sky.webp`, `ground.webp` and so on in `files`. The page needs a browser with DecompressionStream: Safari 16.4, Chrome 80, Firefox 113.
- The transparency of the `.webp` files with soft edges is packed again, tighter (`tools/pack_bins.py alpha`): 3.1 MB less, the same pixels, the same time to unpack.
- `build()` no longer waits until `load()` is done, it does both at once: while `setup()` and `solids()` have the main thread, the pictures are unpacked and put on the card and the shaders compiled. `w.files.x` is only there once it has come (`await w.on.x`); `w.pixels(x)` waits by itself, and by the time `setup()` runs everything is there but `paint` and `atlas`. `programs()` is asked twice, before `setup()` and after `solids()`. Unpack your own pictures in `build` with the `unpack` you are handed: it has begun already. A world given up while its files are still coming stops at once.
- Pictures are unpacked by a helper beside the page (a worker, in gl.js), which hands them over without a copy; in the page that copy stopped a frame for up to 60 ms. Nothing changes for a world: `unpack` is the same. Where there can be no helper, or it breaks off or keeps silent for ten seconds, the page does it as before.
- `breathe()` lets the page have its turn and comes back at once; it used to wait for a timer, which comes after 4 ms, and only once a second in a tab that nobody looks at. A museum opened in a tab behind the one you read is ready there now.
- `await caughtUp()` after every large thing you ask of the card (`textureInSteps` does it for you): the card works through what it was asked in order, and the next frame waits behind all of it.
- `stop()` forgets at once whatever a build at work has put on the card that has gone, not only when that build has come to its end.
- Laying strokes makes no throwaway lists any more. If you pick strokes yourself, brush.js has the pieces: `looks(atlas)` (the colours of a library as flat numbers), `closest(looks, list, rnd, tries, r, g, b)` and `tinted(…)`. `b.pick` is as it was. The rule for every short cut in there: leave out only what is surely further off, and measure the rest as before, so that not a bit changes.

## One state at a time
- world.js: how much of a world is on the card is one thing now, `w.card`: off, hanging, dropped, ready or failed. `w.ready`, `w.building` and `w.failed` still say so, but can only be read. `w.turn` is gone: your `build(w, { …, gone })` asks `gone()` after every `await` instead. `build()` on a world that is ready does nothing.
- sound.js: `is` instead of `on`. garden, jungle, harbour: `does`, `storm` and `painter` instead of 15 flags. How they go from one to the next is in ENGINE.md, "One thing at a time". What was there before, with the places where two flags could contradict each other (`!`):

A world: `ready`, `building` (`{ turn, done }`), `turn`, `failed`, written in three files. Only code could get to the two marked places, by calling `free()` or `build()` at the wrong moment; no visitor could.

```mermaid
stateDiagram-v2
    [*] --> nothing
    nothing --> building: build()
    building --> ready_and_building: all of it is there
    ready_and_building --> ready: a moment later
    ready_and_building --> leaked!: free() in that moment
    ready --> leaked!: build()
    ready --> nothing: free(), stop()
    building --> nothing: free(), stop(), or the card went
    building --> failed: it can't be built, and it was main.js that asked
```

The sound: `on`, turned over by every answer of the browser, however many were still to come.

```mermaid
stateDiagram-v2
    [*] --> off
    off --> on: click, and then the answer
    on --> off: click, and then the answer
    on --> on_and_unavailable!: click, and the answer is no
```

The cat: `mode`, `wait`, `want`.

```mermaid
stateDiagram-v2
    [*] --> walking
    walking --> sitting: it is there
    sitting --> walking: it has sat long enough
    walking --> fleeing: nearer than 1.45 m
    sitting --> fleeing: nearer than 1.45 m
    fleeing --> walking: further than 3.4 m
    fleeing --> fleeing_and_sitting!: chased to its door
```

The storm: `flashT`, `flashAt`, `flash`, `boltNew`, `boltAt`.

```mermaid
stateDiagram-v2
    [*] --> calm
    calm --> flash: its time has come
    flash --> calm: after 3.2 s
    flash --> no_light_but_flashT_runs!: you leave
    no_light_but_flashT_runs! --> flash: you are back, and the light is there at once
```

The painter: `come`, `look`, `was`, `off`, `strokes`, `grow`, `hand`.

```mermaid
stateDiagram-v2
    [*] --> not_there
    not_there --> there: you are more than 13 m away
    there --> there: you look again after more than 1.1 s
    there --> not_there_but_for_her_hand!: reset()
    not_there_but_for_her_hand! --> there: you are more than 13 m away
```

## Said once
What seventeen worlds each wrote out for themselves is in the engine now, once. The card gets the same shaders, numbers and pictures in the same order as before; the text of a shader is still whole when it reaches the card, only put together from pieces.
- `w.use(w.P.name, V, { … })` gives back the program with `tell({ … })`, which knows from the program whether a name is a whole number, a broken one or a list. Your `uniforms(w, V)` hands back such an object instead of setting the numbers itself. `gl` is no longer handed to `draw`, `late` and `uniforms`; import it from gl.js if you need it.
- gl.js: `cards(buffer)`, `triangles(buffer)`, `glaze()` … `solid()`, `mirror(slot, w, h)`, `refill(buffer, data)`, `feed()` for a buffer with two kinds of rows; `lerp`, `turned`, `seenAt(D, x, y, z)` (a spot on the canvas at depth z, as a place in the world), `seenIn(p, V)` (the camera as a world further in sees it).
- world.js: `eyes(V)`, `rings(P)`, `ring(P, level, R, M)`. `build(w, { hang })`: `await hang('uExtra', 'map', { most: 2048 })` unpacks, measures, puts on the card a part at a time, and by itself goes no further when the world has been given back in the meantime; `gone()` is no longer handed to `build`, `hang()` asks it for you.
- brush.js: `vec.aim(az, el)`, `members(atlas, groups)`, `overhead(atlas, …)` (the straight-up end of a sky), `tinted()`; `closest()` has a last number for chance.
- shaders.js has the pieces that several worlds' shaders share, each under a name: `inputs(n)`, `corner`, `pushed`, `cell`, `elsewhere`, `ring`, `ownColour`, `dye`, `bristles`, `fromLibrary`, `cutEdge`, `skyAt`, `depthOf()`. `swap(text, [old, own], …)` takes one of the engine's shaders and changes lines of it, and says so when a line isn't there any more.
- A world no longer spreads `...pictures.name` into itself; the engine takes `frame` and `about` from museum.js. Defaults are not written out in a world: what is there differs from what the engine would do.
- Gone, because nothing used them: `program`, `picture`, `pixels` (gl.js; `compile`, `hang()` and `pixelsInSteps` do that now), `sizeOf`, `drawMesh`, `emptyArray`; lines in shaders whose result nothing read.
- paint.py has names for what every builder spelled out in OpenCV: `soften`, `scaled`, `dilate`, `carry` and so on (ENGINE.md). The builders write the same files as before, byte for byte.
- `tools/look.sh tour` replaces the painters' own scripts that took stills of a guided walk.

## Four that a second reader found
All older than the last rewriting. Each failed in a test first.
- **Safari: after the graphics card had been away, no picture ever opened again.** Safari's engine forgets that a page asked for KHR_parallel_shader_compile when the card goes, and answers `null` from then on; that was read as "still compiling". `compile()` asks for it with every program now, and only a plain "no" means still busy. Chrome never did this, so no test in Chrome could see it; the make-believe card of tests/invariants now forgets as Safari does.
- **Every frame broke off** when the card came back while the visitor stood in the garden or the church and looked back out at the field: the inner world hangs first, and the way out was drawn into a field that wasn't there yet. The way out opens when the world outside is ready.
- **A download that fell silent held up everything after it**, for ever. When no file has come to its end for a minute, what is open is given up, and from then on the page listens for every byte (not from the start: that made the longest frame on a phone half as long again) and calls a line dead when nothing at all has come for half a minute. What was given up or broke off is asked for once more, so a phone that changes from one network to another no longer loses a picture for the whole visit. `world.js` files are fetched by the browser itself (`import()`), and can still be waited for.
- **The two round buttons did nothing without a finger.** From a keyboard, a switch or a screen reader each click is a stride, and Enter held down walks on.

## A name, and a lighter door
- The museum is called Vanishing Day. The name, a few lines about it and the r on the frame are printed on the first wall by the hall itself: the sheet with the labels has one more row, and the wall reads it as ink (`ink()` in `web/worlds/gallery/world.js`). The letters are outlines (`web/brand/word.js`, made by `brand/make.py`), so no font is served.
- **Whoever only opens the page downloads one world and not five** (12 MB, not 43): until the visitor has moved, turned the head or started a walk, `stock()` in `main.js` hangs only the picture they stand before.
- "Varnishing the paintings" stands in the middle of the page while the first picture comes. It stood at the foot of it, and on a narrow screen behind the buttons.
- Labels: a title that is too long for one line stands in two (it was squeezed to little more than half its width), and what is written after the gap, the way in, is all in darker ink.

## Music, and sound on a phone
- Two visitors heard nothing. An iPhone whose switch is on silent mutes a web page unless it says that it plays something to be listened to (`navigator.audioSession`): now it does. The hall was silent too, so the button seemed to do nothing: now music begins at once. The button says what a click will do (`Turn sound on`), and after a call or another app the sound comes back at the next tap.
- Every place has a piece of music of its own, from around the painter's time: `web/music/programme.js` says which, played by whom, under which licence; `tools/music.py` makes the files; `engine/music.js` plays them. `sound.play()` wants the name of the place first. A new world needs an entry and an `.mp3`, or it has only its weather.
- `def.sound` may have `whistle`, a number: when it goes up, a steam whistle is heard far off.
- train: the next train comes a few seconds after the last one has gone (it took three quarters of a minute, and people thought it had left for good), whistles, and is seen from afar by its steam.
