# Every past bug, for every world

Twenty-three bugs were found in this museum by walking through it. Each stood in one or two worlds, but nearly all of them could have stood in any. So none of them is replayed here: each is turned into something that must hold for **all seventeen worlds**, and for every world that is added to `web/museum.js` later.

```
node tests/bugs/run.mjs                        everything, about three minutes
node tests/bugs/run.mjs edge                   one family
node tests/bugs/run.mjs --world jatte          one world
node tests/bugs/run.mjs --seed 7               other random places, walks and orders
node tests/bugs/run.mjs --list                 what each family says
```

It needs node, `agent-browser` and a graphics card, and nothing has to be running. The places, walks and orders are random but come from `--seed`, so a run can be repeated exactly. When something fails, the case is made as small as it goes and printed as a command to run again (`again:`), with a picture of it in `/tmp/museum-bugs/`.

## The families

"Put back" is the smallest change that brings the old fault back. Each was put back once in a copy outside the repository (`--over DIR` takes the files in DIR before those in `web/`, `--root DIR` takes another checkout), and the family failed.

| Family | What must hold | Bugs | Put back to see it fail |
|---|---|---|---|
| `hall` | from across the hall a picture is the whole untouched painting, and nothing in it vanishes or appears while it opens | 1, 2, 7 | `whole` ignored in scene.js; church without its woman |
| `crossing` | the last picture outside the frame and the first inside are the same | 2, 3, 6 | the train that is there only once you are inside |
| `edge` | the edge of the canvas never shows, walking up to the frame and just inside | 3, 6 | jatte's dots held back 34 pixels outside the canvas; rocket's old fade |
| `far` | nothing far away ends in a long straight step of colour | 4 | shower's water without its fade |
| `bare` | the ground has brush marks as far as you can see, also from the far end of a walk and looking back | 23 | the wheatfield without its `rings: 8, reach: 170` |
| `behind` | what stands behind a thing keeps its own colour, and the thing isn't painted there a second time | 5, 7 | harbour's bank coloured from her dress; ejiri's tree left in the flat picture |
| `close` | brush marks that face you stay small however near you come; what is only painted for further off keeps you off | 14, 15 | no limit on their length in shaders.js; stacks that let you up to .2 m |
| `still` | turning the head by a hair makes nothing flicker, at ten stops of each walk as well, **on two cards** | 18, 19, 20 | jatte's `flat` taken out; the whole of a1566e4 |
| `ways` | every place you can reach can be left again, and no step is higher than a person can take | 8 | the jetty 1.1 m higher |
| `tours` | no guided walk is faster than 3 m/s, snags, or ends elsewhere than at its last key, wherever you started it from | 8, 9 | keys too close in time (sun); the wrong world in a key (stacks); walking through the benches |
| `lives` | built, freed, put back, visited, card lost and given back, in any order: then it draws the same as a fresh one | 10, 11 | worlds that don't notice that the card has gone |
| `memory` | when a world is freed, the card holds exactly what it held before | 12 | programs not deleted in free() |
| `visit` | on a long walk past many pictures, no more than six worlds are on the card at once | 12 | nothing freed in main.js |
| `loading` | a world can be put back at any moment while it loads, and nothing holds the picture up for long | 10, 13 | `laid` ignored in reset(); pictures sent whole; loops without breathe() |
| `labels` | painter, title, date and credit are there, and label, list, notes and code agree | 16 | an empty credit; a quotation that isn't in the notes; another painter |
| `files` | a world asks only for its own files, of kinds that a hosted page gives to everybody | 17 | a `.bin` asked for directly |
| `limits` | a graphics card that takes no picture over 4096 pixels gets every picture of a world, small enough | 21 | `unpack()` in gl.js that doesn't ask the card |
| `phone` | on every touch screen the buttons are whole, large enough for a finger and clear of each other, and the ones for walking stay where they are | 22 | "Drag to look around" kept inside a painting, which makes a third row of buttons |

## Bug 20 and the other card

A sky that stood still here boiled on a Mac, because that card rounds in another way. `othercard.js` imitates one: depth is a 32-bit float, and every corner drawn lands a hair nearer than it was told to. Families marked `cards: true` (`still`) run on both. `--card other` runs anything you name on the imitated card alone. It is an imitation: it finds what leans on two depths being exactly equal, and nothing else that a Mac may do differently.

## How `loading` is kept from crying wolf

Two of its three limits don't depend on time at all: no more than 6 MB of a picture and 24 MB of numbers may go to the card in one go. The third is the longest moment the page could do nothing else, at most 160 ms. Other work on the machine can only make that longer. So a fixed piece of work is timed before and after, the quickest of three, and the wait is divided by how much slower than usual that was (at most 4 times), and a world only fails when the best of four tries is too long.

## Families from elsewhere

`--from DIR` runs the families in another folder with the same runner and `kit.js`; `--all` gives them every case they know. `tests/invariants/page` uses this.

## Adding a world

Nothing needs to be added here. Three lists hold what a program can't know:
- `SOFT` in `close.js`: marks that are meant to be large, such as mist, rain and flat patches of a print.
- `OFF` in `close.js`: things that keep you at a distance, and how far.
- `OWN` in `edge.js`: something in the picture that really stands along that side of it.

## What it can't see

- Whether a picture is beautiful or like the painter. It only notices what is torn, missing, doubled, stuck or restless.
- Phones, other than where the buttons are and how large a picture may be, and how fast it runs once loaded. Sound, keys and mouse, and the order in which worlds come and go, are in `tests/invariants/`.
- Known and left alone: jatte's figures are flat from the side, the people in the shower are flat close up, near leaves in the jungle cut through each other.
- Numbers close to their limit, so that a small change may cross it: harbour in `still` on the other card (20 of 25), garden in `behind` (22 of 25), harbour in `crossing` (.95 of 1).
- Other seeds than the default may, about once in two thousand cases, take something harmless for a fault: in `edge` leaves of the garden that happen to end along the canvas edge, in `crossing` two brush marks on Münter's wall that change places at the very rim of the screen. Look at the picture before you look for the bug.
