# harbour: Berthe Morisot, The Harbor at Lorient (summer 1869)

Rebuild: `python build.py` (about 80 s; `build.py depth` redoes only the canvas strokes, 11 s; caches in `build/`). `plan.py` is the ground plan, `figures.py` the bodies of Edma, Berthe and a townswoman.
Served code: `world.js` (ground, sky, tour, the picture on the easel), `plan.js` (heights, parapet, bridge), `town.js` (everything that stands), `moving.js` (figures, boats, gulls), `water.js`, `wash.js` (flat colour under the strokes, and the upside-down view the water mirrors).

## Hers, and mine
- **Hers:** all 77,600 canvas strokes seen from the front, the strokes everything invented is laid with, and the colours. Edma keeps her painted strokes while you stand near the painter's place; as you walk round her, strokes on a modelled body take over, coloured from the painting wherever it shows her.
- **Invented:** Edma from the side and behind; the near bank, its trees and the red shed's surroundings; the head of the basin with the plank bridge; the quay on the left beyond the frame, with houses, a church, a street or two, clipped limes, barrels, nets and townspeople; steps and a landing stage; the blue and the green boats; the ships' far sides; the open sea.
- The distances are guesses that make a walkable plan. It is not a map of Lorient.
- Water: a small upside-down view of the world is drawn each frame, and level and upright dabs take their colour from it, so reflections are right from anywhere. The strip of water the parapet hid from her carries on from the nearest water she did paint.

## The surprise
Walk more than 13 m from the frame and look back: Berthe is sitting where you came in, painting her sister. The harbour on her canvas is done; Edma is only bare primed canvas with a few brush lines. Each time you look away for about a second and look back (from up to 46 m), one more stroke goes on and her arm moves. There are over 300, so nobody will see it finished.

## Sources
`source/harbour.jpg`, National Gallery of Art, Washington (Ailsa Mellon Bruce Collection), via Wikimedia Commons, CC0; it came with the brief. I fetched nothing else. The painting is in the public domain (she died in 1895).

## Numbers
- 9.0 MB. 71,400 solid strokes (guideline 60,000), 30,000 on things that move, 28,000 in the sky.
- 1.0-2.0 ms a frame at 1600 x 900 in four places, waiting for the graphics card.
- Compared from "0,0,0,0": 5.7/255, no colour shift.
- `look.sh slow`: at most one or two frames over 60 ms while building (61 ms in the last run, 66 and 76 ms in the one before). `field` and `garden` had similar ones on the same busy machine.
- 180 random walks: nobody got stuck. A flood test reaches 99.6 % of the ground you can stand on from the frame; the rest I looked at lies behind or inside houses.
- Tour: 71.5 s, at most 1.61 m/s and 24 degrees/s. No console errors in a fresh browser.

## Weak
- Faces are a few dabs. From an arm's length Edma and above all Berthe look like dolls; from two metres they are fine.
- Walking round Edma, there is a moment when painted and modelled strokes are mixed, and green from inside the parasol shows through it.
- A hard-edged darker strip shows on the steep bank just past Edma when you look down along it.
- Some posts, the landing stone by the frame and the stair risers show smooth colour between few strokes.
- A few upright dabs in the open water answer to nothing you can see.
- You can walk down the sloping banks to the water's edge, where the ground is plain.
- Tried in a phone-sized window, not on a phone.

## Best poses
- Edma: ".9,2.8,.35,-.1"
- the town over her parasol: "3.2,2.6,-1,-.1,{away:true}"
- look back from the bridge, Berthe at work: "-10.3,-9.2,.75,-.06,{away:true,steps:20}"
- blue boat from the landing stage: "-22.6,24.4,.1,-.05"
- along the far quay: "-31.6,9,.45,-.02"
- up the steps to the town: "-22,24,-1.3,.1"
- over Berthe's shoulder: "-1.3,-2.4,.3,-.02,{away:true}". `pose` resets the world, so set `state.come = true` on it afterwards and step, or she is not there.

## Changed after hand-in

- `background` in `world.js`: quay walls and sloping banks no longer take their colour from the canvas in front of them (the bank beside Edma was picking up her dress).
