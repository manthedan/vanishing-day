# Laws nobody had written down

`tests/bugs/` holds what has gone wrong before. This holds what must be true of the museum in general: about worlds coming and going, walking, guided walks, drawing pictures inside pictures, files, and the buttons. Everything runs the real code in `web/`; nothing of it is copied here.

    node tests/invariants/run.mjs                    everything, about five minutes
    node tests/invariants/run.mjs life wiring        these families
    node tests/invariants/run.mjs wiring --world sun one world (families that run in the page)
    node tests/invariants/run.mjs life --replay '…'  one case, as printed by a failure
    EVERY=1 node tests/invariants/run.mjs            every case there is, about forty minutes
    node tests/invariants/witness.mjs                does every law notice when it is broken? most of an hour

A failure is made as small as it goes, and printed with the command that repeats it. The same seed gives the same cases.

## Without a browser: `bench/`

`museum.mjs` runs the real `main.js`, engine and hall in node, against a make-believe page, clock, network, loudspeaker and graphics card. Whatever the page waits for (a timer, a download, a picture being unpacked, the next frame, the card) becomes a task, and one step runs exactly one of them. So the graphics card can go at every single place where the page waits, or during any call, and every run can be repeated. The card knows each thing made on it, on which card, by whom, and whether it was given back.

| family | law | what it goes through |
|---|---|---|
| `life` | Whatever the card does and wherever the visitor goes, the museum comes to rest: the world you stand in, the one round it and every picture open before you are ready; no world is given up that could be had; nothing is drawn with what was given back; nothing is left on the card that no world knows of; never more worlds than fit; the page goes on drawing. | The card lost at every step of five openings and visits, and back after 1 to 60 more, or before anybody noticed; lost during every call of the first 1500; a world given back at every step; stories of up to nine events. |
| `places` | The same from everywhere you can stand, with the real plan and the real frames; and then nothing more is hung or given back. | A grid over the hall, three places in every world, walks between up to five places; computers and phones. |
| `desk` | Whatever is pressed, in any order: you go where you asked; every guided walk ends, doesn't jump, and leaves you standing; with every key up nothing moves, nor does it under the open list; one finger holds a button, whatever a second one does, and a finger that is taken away has let go; off is silent and on is as loud as the place you are in. | Every two things after one another from five beginnings; stories of up to 17 events. The keyboard behaves like a Mac's: with Cmd down, no key is said to come up; with Option down, it comes up under another name. |
| `downloads` | Whichever files are missing, cut off, nine seconds late, or never end and never say so: the others hang, nothing is asked for more than twice, a line that failed once costs no world, a world that lacks a file isn't shown, and who can't be shown anything is told so. A line that is slow but goes on is never given up. Who only opens the page, and neither turns nor walks, pays for one world: the one they look at (which one that is, `places` knows). | Every file alone in every way, for good and only the first time, the code of a world too; up to seven at once; lines from 20 to 400 KB a second for each file. |
| `files` | What Python wrote is what the page reads: files, sizes, frames, strokes, packed numbers (both ways a browser can unpack them), colours, order. A piece of music for every world, whose player and licence stand in the list and in `CREDITS.md`. | Every world and every packed file. |
| `sound` | The button says what a click will do, and the last click counts, however long the browser takes to let the page be heard, and whether it does or not. | Every order of up to seven clicks and answers, the answers in either order; a computer that can't play anything. |
| `music` | Every place has its own piece, and it is heard nowhere else: it comes a little after you, goes when you go, goes on from there when you come back, and leaves you alone for a minute after its end; the weather makes room for it; the page says what begins; off, hidden, or while a call has the loudspeaker it is silent, and goes on afterwards. | The sound turned on in three places, and then every two of ten things that can come next (another place, the page hidden, a call, files that can't be had, the pause key, the end of the piece); stories of up to eleven events. The make-believe player starts only inside a tap, as on a phone. |
| `card` | A world is on the card, on its way there, given up on its way, not there, or impossible to hang; it ends up as it was last asked to be, everybody who asked gets the answer, and only what is ready has anything on the card. | One world, hung, given back, broken and wanted again, the card gone and back, also so quickly that whoever waits never sees it, or in a tab nobody looks at: at every step of being hung, and in between, before the page itself gets a turn. A file that never comes; the helper that unpacks pictures refused, dead or silent at every step. |

The worlds in all but `places` and `files` are toys (`toys.mjs`) with the habits of the real ones on the card, and next to nothing in them.

## In the page: `page/`

The same shape as the families in `tests/bugs/`, run by its `run.mjs --from tests/invariants/page`, for every real world.

| family | law |
|---|---|
| `wiring` | A world gives its shaders every number and picture they ask for, all of them numbers; uses nothing another world left bound; leaves the card as it found it; never more than one picture open inside another, and each one closed again. |
| `across` | In over the frame and straight back out: the same place, height, speed and direction. The maps of hall and world undo each other. |
| `stride` | A frame that took long carries nobody through what would have stopped them in short ones. |
| `push` | Whoever presses on against a wall, a person or a tree never gets into it; nothing carries them off faster than twice their own pace; one walk in over the frame takes them over it once. |
| `loss` | The card goes at any call while a world is being hung, or while you stand in it: it hangs again by itself and looks as before. |
| `halfway` | A world given back at any moment of its build leaves nothing on the card. |
| `unpacked` | A picture unpacked by the helper beside the page is the same to the last pixel as when the page does it, also when it is halved for a phone; and the page does it when the helper is not allowed, isn't there, dies, can't, or keeps silent. |
| `pick`, `idle` | With the museum running by itself: a picture chosen from the list is where you are a moment later; standing still, everything comes to rest. |
| `stories` | What happens in a world by itself never contradicts itself, however you come, go and turn back: the cat in the garden sits with nobody at its side, doesn't waver when you stand half near, and gets home; lightning in the jungle comes up softly, only while you are there, and each time with a bolt of its own, and no tiger lets you come close; the painter in Lorient adds a stroke when you have looked away for a while, never while you look; the sheets at Ejiri come down on every visit, and once; the rower on Keitele and the painter are put back whole; the train is followed by another, and that one is never far. |

## What is assumed

- The make-believe card loses everything at once, at any call. Browsers do less than that. Half the runs hand out `null` for things made on a lost card, as some do. It draws nothing: whether a picture is right is for the page.
- A page may lose the card any number of times, but gets it back only after it has heard that it went.
- An extension is forgotten with the card, as in Safari's engine: until the page asks for it again, what it is for answers `null`.
- A world whose files can't be had, asked for twice, is given up for the whole visit. When it is the first picture, the page says so and doesn't start. That a `world.js` never comes isn't tried: the browser fetches it, and nobody can tell it to stop.
- Two exceptions stand in `page/wiring.js`, with the reason: numbers that a world leaves at 0 on purpose (train, shower), and a mirror its shader doesn't look at when it hasn't been drawn (harbour).
- `stride` compares one frame of a twentieth of a second, the longest there is, at a run, with 60 to 480 frames a second. Guided walks are not cut into short steps.
- `push` allows two worlds more than a hand of being pushed aside: somebody comes to stand where you are (stacks), and off the rails when the train comes (train).

## When you change something

A new law needs a line in `witness.mjs`: which text in `web/` upholds it. The text is taken out in a copy, and the law must fail by its own name. If the text isn't there any more, `witness.mjs` says so.
