# A Sunday on La Grande Jatte (Georges Seurat, 1884-86)

## What is his, what is invented
- **His:** the empty island, taken apart into about 62 700 strokes, each at its own depth; every person, dog, boat, parasol and trunk that could be cut out, standing on the grass at the depth its feet give. The scan was brightened gently.
- **Healed:** the grass, trees and river behind the people, filled from the paint beside them.
- **Bodies:** each figure is a shallow rounded relief. The front is his paint. The back is the same outline mirrored, repainted in the same tones without the face. Seen from the side the paint breaks into loose dots.
- **Invented:** all land outside his view: the island behind the frame, the wood, the river going on both ways, the far bank, the landing stage, some two dozen more Sunday people and two dogs (his own figures again, turned, resized and in other colours). Grass, water, sky and leaves are dots whose colours are dipped from the two paintings at run time, so shade is blue, violet and green side by side and never their average.

## What happens
- Nobody moves. The light trembles slightly in every dot, the water glitters, sails glide, the steamer smokes, four butterflies fly.
- The little girl in white turns her face to you, wherever you stand.
- **Surprise:** from the bank behind the frame a landing stage crosses the river. Over there lie the men of *Bathers at Asnieres* (1884). At (-20.5, -8), looking along yaw -.698, everything lines up with that painting, and its boy calls through his hands.
- **Walk:** among the people, along the water, under the trees on both sides of the frame, over the landing stage and along the other bank. The river stops you, and so do people and trunks.

## Best poses
- just inside: "0.2,3.7,0,0"
- on the bank: "-1,8.5,-.1,-.05"
- back at the frame, with the girl: "-.85,10.9,-3.05,-.04"
- landing stage: "-3.6,-6.2,-2.2,-.05,{away:true}"
- the Bathers: "-20.5,-8,-.698,0,{away:true}"
- under the trees behind the frame: "7,-20.5,-.7,-.1,{away:true}"

`away:true` is needed for places with z below 3.2.

## Checked
- Front view against the scan: mean difference **8.0/255, above the 6 asked for**; colour shift about -1. After a 2 px blur it is 2.7, so what differs is the fine grain and thin outlines. By eye it looks like the painting.
- Walk: 60 455 of 60 457 free spots can be reached (the other two are tiny gaps beside a bather), 288 000 random steps never got stuck and never went under water.
- Tour: 73 s, fastest 1.57 m/s and 30 degrees a second, never pushed aside. Frames looked at all along it.
- Frame time with the GPU finished: 1.2 to 4.5 ms, on a card that was busy with other work. The slowest are the places with many crowns in view (behind the frame, just inside).
- Loading: one frame of 53 to 57 ms when the machine is quiet; 68 to 93 ms when it was busy.
- Phone window 390 x 844 looked at. No console errors. 8.3 MB, solids 0 (figures are a mesh).
- Glitter and trembling light compared in two frames 1.5 s apart. The sound was never listened to.

## Weak spots
- Figures seen exactly edge-on are simple bottle shapes, and the backs of heads are plain. The trumpet player's hands are lumpy from behind.
- The small figures far back (soldiers, the couple with the baby) are coarse when you stand beside them.
- Two trunks of the wood at the right show a slight joint where his paint ends and the invented trunk begins.
- On the last 3 m to the Bathers' spot the river goes through a blurry in-between state. From a few metres off that spot the bathers are thin reliefs too.

## Files and sources
`env.sh` sets the Python and port; `l.sh` is `tools/look.sh` for this world only, use it instead. Rebuild with `build.py` (about 50 s). It reads what two earlier steps left in `build/`: run `stage1.py` again only if outlines in `figures.py` or `masks.py` change, and `bathers.py` only if the outlines of the Bathers change. People, trees and paths that are invented are lists in `island.py`. The shore is written twice, in `land.py` and `web/worlds/jatte/plan.js`: change both. Checks: `cmp.py` (after a shot `e` at "0,0,0,0"), `walktest.js`, `tourtest.js`, `tourshots.sh`.

Both scans are from Wikimedia Commons, marked public domain:
- "Georges Seurat - A Sunday on La Grande Jatte -- 1884 - Google Art Project.jpg" (Art Institute of Chicago)
- "Baigneurs a Asnieres.jpg" (National Gallery, London)

## Changed after hand-in

- `in1` in `paint.js`: seen through the frame, the living dots used to stay hidden in a band 34 px wide just outside the canvas, which showed as a torn white line on the way in. They now begin 6 px inside its edge.
