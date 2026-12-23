# murnau: Wassily Kandinsky, Murnau, Village Street (1908), letting go into Improvisation 26 (Rowing) (1912)

Rebuild, from the project folder: `nice $PY paintings/murnau/build.py` (about a minute; `$PY` is the Python that has the modules of `tools/paint.py`). It writes everything in `web/worlds/murnau/` except the three .js files. `rowing.py`, called by it, takes the picture of 1912 apart.
Compare: `WORLD=murnau PORT=8815 tools/look.sh shot x "0,0,0,0"`, then `$PY paintings/murnau/check.py`.
Served code: `world.js` (ground, sky, tour, walking), `village.js` (houses, trees, fences, church, hills, all laid in bricks), `letgo.js` (the shaders in which things let go).

## His, and mine
- **His, 1908:** all canvas strokes seen from the front, the strokes that every house, tree and field is laid with, the colours of the walls he painted.
- **His, 1912:** the forms in the air on the hill. Each is cut from the scan of Improvisation 26 with its own colour and edge. The colours of the hill and of the bare canvas sky are read from it too.
- **Invented:** the sides of the houses he could not see, the street behind him, everything round the corner: gardens, washing, fences, church with onion tower, hill, Alps. The real Murnau looks different. The outlines of the forms were drawn by hand on the scan, and so were their distances.

## How things let go
One number drives it: how far up the walk you stand (z 16 = 0, z 95 = 1). Every wall, roof slope, shutter, tree and outline is a part with its own moment. The houses lean, the outlines come off and turn into whips, walls round off into loose patches, 1908 strokes are swapped one by one for strokes of 1912. The ground and the sky go the same way. The street itself lets go only about half, so that from the hill it can still be read as a village. Nothing is stored: walk back and the same number puts it together again.

- z 0–30: solid. Smoke from one chimney, later washing on a line.
- z 40–50: past the last fence the ground turns first, then the church. Of the church remain three black lines and a yellow patch.
- z 55–95: the fence posts have become oars, two rows, rowing together. Clouds of colour, arcs and lines hang over the road, each to its own beat. They turn a little with every step you take and make way within 9 m.
- z 98: the hill ends.

## The surprise
On the top, "4,98", looking on: the loose forms gather and are, exactly, Improvisation 26. Turn round: the village lies below, red and violet between the oars, a composition too. Walk on past the edge and there is no ground: each step lays a few strokes of its own.

## Sources
Both scans are marked public domain on Wikimedia Commons (he died in 1944):
- `source/street.jpg`, 3223 x 2250, https://commons.wikimedia.org/wiki/File:Murnau_-_Dorfstrasse_by_Wassily_Kandinsky.jpg (came with the brief)
- `source/rowing.jpg`, 2000 x 1808, https://commons.wikimedia.org/wiki/File:Wassily_Kandinsky_-_Improvisation_26_%28Rudern%29_-_GMS_66_-_Lenbachhaus.jpg (the only file I fetched)

## Numbers
8.2 MB. 66,800 strokes for the things (guideline 60,000), 29,000 for the sky of 1908, 15,000 for the bare canvas, 58,400 small pieces for the forms (drawn only on the hill).
From the painter's spot: 2.9/255 from the painting, no colour shift. Frame time 1.4 to 2.7 ms at 1600 x 900 when the graphics card is waited for, measured while others used it too; single runs went up to 4.5 ms in the street.
40 random walks and the road up and down by script: nobody stuck, everybody could leave.
Nothing in `web/engine` or `tools` was changed.

## Weak
- With your nose to a wall the bricks are large blurred slabs.
- The west side of the hill, round "-10,85", is a wide plain yellow slope.
- In the first steps a few dark, smeared strokes of the painted sky show at the left edge of the canvas.
- While the church lets go (z 47 to 52) the white wall of the tower stands for a moment like a loose sheet.
- Improvisation 26 is exact only from "4,98". A step aside and it comes apart; that is meant, but one can miss it.
- The tour takes 82 s, a little longer than asked, because the road is 105 m long.
- Tried in a phone-shaped window, not on a real phone.

## Best poses
- street: "1.5,8,.1,.05"
- round the corner: "14,33,.6,.05"
- letting go: "20,50,-.1,.2"
- oars on the hill: "15,70,-.2,.28"
- Improvisation 26: "4,98,0,0"
- the village from the top: "4,98,3.14,-.12"
