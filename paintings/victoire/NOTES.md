# Mont Sainte-Victoire (`victoire`)

Paul Cézanne, two pictures of the same mountain, one country to walk in.

| | picture | file | licence |
|---|---|---|---|
| the way in | *Mount Sainte-Victoire*, c. 1904, Cleveland Museum of Art 1958.21 | `source/cleveland.jpg`, https://commons.wikimedia.org/wiki/File:Paul_C%C3%A9zanne_-_Mount_Sainte-Victoire_-_1958.21_-_Cleveland_Museum_of_Art.jpg | public domain |
| the surprise | *Mont Sainte-Victoire*, c. 1887, Courtauld, London | `source/courtauld.jpg`, https://commons.wikimedia.org/wiki/File:Cezanne_-_Mont_Sainte-Victoire%2C_Courtauld.jpg | public domain |

## What you can do
- Step in and go down over the orange earth between the trees, over the lip, into the valley: fields, a road, red roofs, orchards, and the viaduct at the far end (x -88..88, z -52..139). The mountain is always there and grows. Behind the frame a wood closes the rise.
- **Surprise.** Follow the bank to the left (from about z 12) for fifty metres. Sky, mountain and valley go over from the blue of 1904 to the grey and green of 1887, and between 10 m and 2 m from the spot (-46, 18) the Courtauld picture is laid stroke by stroke, until the bough of the pine follows the outline of the mountain as he saw it. A step aside and it is a place again: his strokes stand at their own depths.
- **Movement.** Almost still. The planes of the mountain turn a little warmer or cooler as you move, each in its own time, as if he were looking again. A little wind in the pines, most in the needles over the Courtauld view.
- The tour (64 s) goes the same way: in, along the bank, a look back at the frame, and ends at the Courtauld spot.

## What is his, what is made up
- **His:** all paint. Strokes are cut from the two scans. Cleveland gives earth, trees, mountain, sky and contour lines; Courtauld gives fields, needles, bark, and the whole of the second view (33,780 strokes). From the entrance every stroke lies where he put it: mean difference to the picture 4.3/255, no colour shift.
- **From his pictures:** the mountain is one solid that matches the outline of both. The big trees, the farm, the houses in the valley, the hedge and the viaduct stand where the pictures put them.
- **Made up:** the shape of the land between the two views, the side of the mountain neither picture shows (its colours come from the nearest planes that are seen), the houses and orchards to the sides, the wood behind the frame, the hills all round. That the two viewpoints lie 50 m apart is made up too.
- **Constructive stroke:** ground, foliage, walls, mountain and sky are all laid in small groups of parallel strokes; neighbours share a direction and shift their colour in steps, warm to the light, cool away from it. The dark blue contours are drawn two or three times, not quite on top of each other.

## How it is made
`build.py` (needs `labels.py`, `c_labels.py`, `land.py`) writes everything in `web/worlds/victoire/` except `world.js`, `things.js`, `land.js`. `grids.py` and `grids2.py` only print the scans with a grid, for placing things. `land.py` and `land.js` hold the same height function: change both.
- `mount.bin`: mountain strokes with a place and a colour for each of the two pictures. `view2.bin`: Courtauld strokes with depth; kind + 100 marks far strokes that carry an edge of the pine in their paint, shown only on the spot itself.
- `world.js` has its own programs for mountain, contour lines and second view, and changes the canvas, sky and ground programs by `swap()`, which throws if the engine's text has changed. **If this world stops loading after an engine change, look there first.**

## Numbers
10.2 MB. Strokes: 68,765 solids, 32,480 canvas, 33,780 second view (drawn within 11 m only), 16,960 sky, 5,531 mountain, 2,225 contour lines. Frame time 1.5 to 2.9 ms at 1600 x 900 (RTX 3090, waiting for the card). `look.sh slow`: nothing held up while loading; one frame of 54 to 79 ms while building, on a loaded machine, in the engine's own upload of painting and atlas (`field` gave 79 to 109 ms at the same moment). 108 random walks: never stuck, always a way home.

## Best poses
- `painting`: `0,0,0,0`
- `courtauld`: `-46,18,.15,0`
- `valley_road`: `-6,56,0,0`
- `farm`: `-52,30,.2,0`
- `viaduct`: `25,112,.6,0`
- `lip`: `2,20,.4,0`

## Weak spots
- Smaller round trees and bushes still read as balls of strokes, most of all the green ones on the bank.
- Close to the viaduct the foothills behind it are strokes seen too large.
- Between 10 m and 4 m from the Courtauld spot two ways of painting stand side by side: his thin 1887 paint and the thicker patches of 1904.
- The turning colours and the wind are slight; many visitors will not notice them.
- The hills to the sides and behind are simple.
- Solids are above the guideline of about 60,000, and the size is above the 6 to 9 MB aimed for.
