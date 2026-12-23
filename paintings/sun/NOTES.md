# The Sun — Edvard Munch, 1910–11

Build: `nice $PY paintings/sun/build.py` (after `. paintings/sun/env.sh`; one to two minutes, needs `source/sun.jpg`). `land.py` is the coast as a height map, `tour.sh` takes stills from the tour. The page part is `web/worlds/sun/world.js` and `shaders.js`; both are written by hand, everything else there comes from the build.

## What is his
- The view from the frame: every stroke of his canvas, cut out and set at its depth. `compare` from the painter's spot: 5.2/255.
- About 2,000 of his separate marks on rock and meadow, laid in the land where he saw them. They take over when you leave his spot (drawn with strokes from the library, chosen by colour and shape).
- The library of 484 strokes, all cut from this canvas, and the angles of his main rays.
- His blotchy painted border (left, right, bottom) is cropped off.

## What is invented
- The coast beyond his edges: ledged, ice-worn rocks behind the frame, the shore, the reef on the right that you can walk out on, islets, a sheltered shelf with pines behind the left headland.
- The rays and rings of dashes all the way round to the point opposite the sun. On land the coloured lines are arcs about the sun too, bent a little by the rock. Faces turned from the sun are violet and blue; shadows point away from it.
- Movement: marks drift outwards along the rays and are laid again; every 7.5 s two rings of light run out from the sun over sky, sea and land, like a heartbeat; the sea glitters on the sun's road.

## The surprise
Go down to the water (or out on the reef, or to the pines) and stay. After five seconds the white night comes, mark by mark, in about fifteen: the sun sinks and is the moon, with its pillar of light on the water, after his *Summer Night's Dream (The Voice)*, 1893. From the pine shelf you see it between the trunks, with the boat of that picture and three people in it. Walk back up the green slope and it is morning again.

## Best poses
- `0,20,0,0` down over the green hollow
- `-14,40,.4,0` the sea and the big ray
- `-1,61,0,0,{steps:60}` the moon from the beach
- `-27,63,.1,.05,{steps:60}` The Voice, between the pines
- `17,103,3.3,0,{away:true}` looking back from the end of the reef
- `-14,-22,2.2,-.05,{away:true}` the coast behind the frame

## Checks
8.3 MB. Frame time with the GPU made to finish each frame: 1–3 ms at 1600 × 900 (the graphics card was shared, one run gave 6). 400 random walks of 300 m: nobody stuck, and the walkable land is one piece, so you can always get back. Phone window (390 × 844) looked at. No console errors.

## Weak spots
- Close to your feet some of his broad marks on the meadow and the dark hollows in the right-hand rock are soft, or read as bundles of parallel strokes.
- Rocks far behind the frame are rounder and simpler than his.
- Trunks look blurred within about a metre.
- Night on the meadow, looking away from the moon, is plain.
- From the hall, the painting only starts to breathe when you are right in front of it.

## Source
Scan: *Edvard Munch – The Sun – Google Art Project.jpg*, Wikimedia Commons, public domain. Munchmuseet, Oslo, inv. MM.M.00963, oil on canvas, about 450 × 772 cm. This is the museum's version, not the mural in the university's Aula. *The Voice* was used from memory only; no scan of it is in here.
