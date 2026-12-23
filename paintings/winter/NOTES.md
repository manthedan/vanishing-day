# Winter Night in the Mountains (Harald Sohlberg, 1914)

## What is his, what is invented
- **His:** the canvas, taken apart into about 18 000 strokes, each at its own depth. The mountains are a height map whose outline from his spot is exactly his. His trees are traced branch by branch and sent forwards or back from their trunks. The star is his. So is the "face" in the small far mountain: it is in the paint, not a fault of the model.
- **Invented:** the snow behind his trees (filled from the snow beside it), all land outside his view, the round hills on the other sides, about 100 more pines, bare trees and snags, the ski trail, the drifting snow, the later stars and the northern lights. Their snow, sky and wood use strokes and colours cut from this painting. The lights and the later stars are drawn by the shader, in colours chosen by eye.

## What happens
- The star flickers, the light on the snow breathes, powder snow drifts low, your own footprints stay (the last 420).
- **Surprise:** after 45 seconds inside, or as soon as you pass z = 62 on the ice, northern lights rise over 16 seconds and more stars come out with them.
- **Walk:** follow the ski trail out through the trees, over the ice and up the small round mountain to its top (10.6, 182). Slopes that are too steep let you slip sideways. The walk ends on a circle of 178 m round (0, 55).

## Best poses
- wood behind you: "3,12,2.6,.1"
- lights over the ice: "13.9,74,-.12,.2,{steps:60}"
- lake: "16,60,.1,.12"
- foot of the small mountain: "15,100,-.1,.25"
- back from the top: "10.6,182,3.14,-.05"

## Checked
Front view against the scan: mean difference 3.5/255. Sixty walks from random places all came back out through the frame, fourteen of them from behind it; forty long random walks never got stuck. Tour: 70 s, fastest turn 22 degrees a second (measured before its last three stops were moved closer; they turn less). Frame time 0.6 to 1.1 ms with the GPU finished, about 5 ms in the first second. Phone window 390 x 844 looked at. No console errors.

## Weak spots
- His right-hand trees, seen from the side, are a dense tangle: the depth of each branch is a guess.
- On the far ice, just inside the frame, a few dark specks remain where trees were painted out.
- The invented pines are more alike and more tidy than his.
- Far hills have a thin stair-stepped edge on some ridges when looked at closely.

## Files and sources
Run `build.py` (it calls `picture.py`, `land.py` and `trees.py`; `env.sh` sets the Python and port). Scan: Wikimedia Commons, "Harald Sohlberg - Winter Night in the Mountains - Google Art Project.jpg", public domain. No other pictures used.
