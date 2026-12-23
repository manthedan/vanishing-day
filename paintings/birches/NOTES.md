# birches: Gustav Klimt, Birch Forest (1903)

## Sources (all public domain, Wikimedia Commons; page addresses in `source/*.json`)
- `wood.jpg` 3199 × 3200, the painting. 110 × 110 cm, private collection.
- `kiss.jpg` 5723 × 5851, The Kiss (1907–08): gold ground, robe squares, flower meadow.
- `stoclet4.jpg` 4746 × 9000, working drawing for the Stoclet Frieze (1910–11): spirals' gold, eyes, blossoms, bells, the black bird.

Everything you see is cut from these three. Shaders only place, turn, tint and light it.

## His and invented
- **His:** everything inside the frame from where you stand in the hall; eleven trunks and the saplings, traced and set at their distances; bluebells and ferns; the wall of far trunks.
- **Invented:** all other trunks, the canopy, whatever is behind you or to the side, and the back of every trunk. All of it is made of his paint.
- **The surprise:** gold. One leaf in a hundred, then one in ten, then ornaments, then a clearing with the Tree of Life in a meadow from The Kiss.

Best poses (x, z, yaw, pitch): join `0,3.25,0,0` · bluebells `22.8,12.3,.75,-.25` · under the leaves `3,14,2,1` · first gold on the bark `8,40,.4,0` · gold through the trees `-1,24,-.2,.05` · Tree of Life `-3.6,42.6,-.32,.33`

## From scan to world
1. `trunks.py`: every trunk traced by eye (row, left edge, right edge; the row of its foot gives its distance).
2. `build.py`: labels the picture, lifts off the bluebells and ferns, finds his strokes and puts each at its own depth (trunks as round fronts), makes the stroke library, `scene.json`, `orn.webp` (with `ornaments.py`).
3. `sheets.py`: grows carpet, wall of far trunks, boughs, leaves, gold and meadow with `quilt.py` (image quilting: real pieces of paint, cut where they differ least).
4. `bark.py`: unrolls each trunk; his own paint in front, the same paint from the same height round the back.
5. `pack.py`: margins, joins the sheets, writes the webp files and `painting.jpg`. Always the last step, since `build.py` writes a larger `painting.jpg`.

Rebuild: `build.py`, `sheets.py`, `bark.py`, `pack.py`, one at a time.

## The world (`web/worlds/birches`)
- `wood.js` says where things stand, `paint.js` how they look, `world.js` ties them together, with walking and the tour.
- **No edge.** The wood is a ring in both directions, 153.6 m round. Walk straight on and you are back at the frame.
- **Pattern before depth.** `spread()` lays the leaves as flat tiles that grow with distance much faster across your line of sight than a real floor would allow, so the carpet stays a mosaic up to the horizon. The canopy is the same thing at 8.6 m; the wall of trunks behind everything is his own background, seven times round.
- **The join.** His strokes give way to standing trunks between about 16 and 40 % of the way to each; the dark behind his trees goes first (2–8 %), otherwise the top of the canvas shows as an edge in the wood. Invented trunks inside his field of view stay hidden until you have walked 3.5–7.7 m.
- **Bark.** Narrow barks only on thin trunks. On thick ones they smear, and repeating them makes wallpaper. The edge between his paint and the grown paint is ragged on purpose.
- **Gold** (`goldAt`) falls off from the clearing at (-6, 50): single leaves first, then squares from the robe on the bark, then the whole wood. Facets brighten with where you stand, so they glint as you move and are still when you are.
- **Tree of Life** (`treeOfLife`): spirals packed as circles, each leaving its neighbour along a crossed-belt tangent, so every curve runs on. It is flat like the frieze and turns slowly to face you.
- **Movement:** 90 leaves in the air, leaves stirred by your last six steps, slight sway in bluebells and ferns.
- **Walking:** you slip round trunks and never stick. 720,000 random steps, nobody trapped.
- Tour: 89 s, through the gap, a look up, a look back at the frame, then the gold and the tree.

## Measured (RTX 3090, 2560 × 1440)
Join 5.7/255 against an area average of the scan. `look.sh compare` prints about 13, because it shrinks this very fine paint without averaging. Frame 1.0–2.8 ms. Load 0.8 s, build 1.3 s. 11.9 MB.
`look.sh slow`: no held-up frames on a quiet machine. With a load average near 30 it lists one to four of 52–106 ms; none of the steps in `wood.js` runs longer than a few milliseconds without a pause.

## Still weak
- The scan is 3200 px for 110 cm, so bark closer than about half a metre is soft, and the darkest bark (W2, grown partly from a thin trunk) is stretched sideways.
- Between the hall and the frame (z 0.5–2.5) his far, thin trunks cross-fade and look doubled for a moment.
- The rich green canopy is invented: the painting shows almost none. It grew from the sapling at the top left.
- The tree is flat: run round it fast and you can catch it edge-on before it has turned.
- Frame times are from a fast card; not tried on a phone, only in a phone-sized window.
