# garden: Vincent van Gogh, Daubigny's Garden (Auvers, July 1890)

Rebuild: `python build.py` (about a minute when the machine is calm; caches in `build/`). Compare: shoot `x` at "0,0,0,0", then `python check.py`.
`clean.py` tidies the scan, `labels.py` says what each part is, `plan.py` holds the ground plan, `study.py` takes the first version apart. Served code: `world.js`, `planting.js` (everything that stands), `cat.js`.

## His, and mine
- **His:** all 73,000 canvas strokes seen from the front; the 510 strokes every invented thing is laid with; the colours, read from the painting wherever he saw the thing. Leafy strokes turn to face you, so a bush keeps his paint as you walk round it. From much nearer than he stood they give way to finer library strokes.
- **Invented:** the backs and sides of everything; the lawn and two apple trees behind the painter; the walls (white on the right as he began it, pink behind and left); climbers; the front of the house below the limes, with its shutters and door; three more limes; the hedges that close the garden; the lane, nine village houses, hills and woods. The women's faces and arms.
- The distances are guesses that make a walkable plan: bed 5–11 m, table 18 m, women 23 m, limes 39.5 m, house 43.5 m, church 104 m. The real garden was laid out differently.
- The cat was lifted from the canvas and the lawn healed. From outside you see the painted one (a sprite). Inside, one of about 280 strokes on bones walks, sits, looks round and trots off when you come within 1.5 m.

## The surprise
Stand at x .1, z 4.75 facing yaw .262, just inside the frame. It opens once you have been more than 11 m into the garden, or have stood there for six seconds. From 8.5 m the colours cool stroke by stroke; within 1.9 m his first version (June 1890) lays itself over the garden in its own perspective, 35,000 strokes from its own scan. Once open, the cat walks home to that spot. The tour (75 s) ends there.

## Sources
`source/basel.jpg` (this picture) and `source/study.jpg` (first version, Van Gogh Museum, Amsterdam) came with the brief; I fetched nothing. Both paintings are in the public domain (he died in 1890). The Commons pages are in the .json files beside the scans.

## Numbers
11.2 MB. 95,000 solids (guideline 60,000), 31,000 sky strokes. Script time per frame .4–.6 ms at 1600 x 900 (the ENGINE.md loop, which does not wait for the graphics card). 200 random walks of 900 steps: nobody left the plan, everyone got back to the frame.
`check.py`: 8.3/255, above the 6 asked for. Colour shift is 0, and it falls to 3.4 after a one-pixel blur, so it is fine paint texture and about half a pixel of offset, not misplaced strokes.

## Weak
- With your face in a hedge or crown the leaves thin out and you see through.
- The hedge along the lane and those at the far end are thinner than his.
- The canvas half and the invented top of the dark tree at left do not quite match in tone.
- The study's top and bottom edges can be made out, most of all in a tall phone window.
- The far lawn before the house is plain. Not tried on a real phone.

## Best poses
- first step in: "0,4.5,0,0"
- across the lawn: "-1.8,13,0,0"
- the two women: "-2.6,20.2,-.45,-.08"
- under the limes: "9,33,-.6,.1"
- back towards the frame: "1.2,12,2.75,-.05"
- the first version: "0.1,4.75,.262,-.25,{steps:14}"
