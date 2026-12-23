# train: J. M. W. Turner, Rain, Steam and Speed, The Great Western Railway (1844)

Rebuild: `. env.sh`, then `python build.py` (the storm, the train, the strokes) and `python build_sunset.py` (the Temeraire). `build.py labels` stops after the labels. `panorama.py` paints both skies all the way round, `look.py` makes labelled enlargements of the scan.
Served code: `world.js` (what happens when), `place.js` (heights, where one can stand), `build.js` (everything that stands still), `train.js`, `weather.js` (rain, steam, smoke, veils), `paint.js` (soft edges, the painted train), `sunset.js`.

## His, and mine
- **His:** 50,700 canvas strokes seen from the front, and the engine as he painted it (1,565 strokes lifted off the canvas), which rolls out of the picture and changes into a solid one as it comes near. The 498 strokes every invented thing is laid with, and the colours. The rain falls along his slant. His boat, dancers and ploughman are where he put them. The hare on the track is hard to find in the picture; here it runs ahead of the engine.
- **Invented:** the wooden landing at the frame, the stairs down and the jetty with its lantern; the left parapet's near end, the backs and undersides of the bridge and its arches; the engine from the side, tender and open carriages with passengers; the river behind the painter, the fields, hedges, trees and hills all round; three quarters of the sky.
- Distances are read off the picture where it allows: the rails run to one vanishing point, and the chimney touches the horizon. Water 11.6 m below the landing, rails 2.2 m below.
- Haze is made of strokes, not fog: half-transparent sweeps hang at many depths, open as you walk into them and close behind you.

## The train
It sets off half a second after you step in and passes the landing at about 5 s: the boards tremble, and everything goes gold and white for a moment. It comes back about every 70 s (at the landing again 68–70 s after you entered). The parapet keeps you out of its way.

## The surprise
Once a train has passed, wait on the left bank, best at the end of the jetty ("-28,32.4,-1.745,.06"). After 3 s of waiting (longer further from the jetty) the storm starts to open, and within another 15 s *The Fighting Temeraire* (1839) lies over the river: 31,500 strokes from its own scan, the tug smoking, the water moving. It closes again some 25 s after you leave the bank. The tour (78 s) ends there.

## Sources
Both are National Gallery, London, public domain (he died in 1851), from Wikimedia Commons:
- `source/train.jpg`: https://commons.wikimedia.org/wiki/File:Turner_-_Rain%2C_Steam_and_Speed_-_National_Gallery_file.jpg (came with the brief)
- `source/temeraire.jpg`: https://commons.wikimedia.org/wiki/File:The_Fighting_Temeraire%2C_JMW_Turner%2C_National_Gallery.jpg (the one file I fetched)

## Numbers
8.9 MB. 60,900 solids (guideline 60,000), 18,500 strokes in the train, 17,300 in the sky. Compare: 3.7/255, colour shift .4.
Script time per frame .2–1.0 ms at 1600 x 900 (the ENGINE.md loop, which does not wait for the graphics card). With a forced read-back it was 6.9 ms, on a machine that was very busy.
Random walks (60 x 6000 steps): no jumps, nobody stuck. Afterwards the jetty was lengthened to the shore (it began 1.1 m above the river bed, so nobody could step onto it) and the tour was led round the edge of the bank; walked down the stairs, onto the jetty and back.
`look.sh slow`, on the same busy machine (load 30–45): one frame of 74–100 ms in nearly every run, where the stroke library is unpacked. No code of this world runs in it, and `field` has the same frame at 58–78 ms. The longest piece of `solids()` between two pauses takes 13–20 ms. In single runs other frames reached 98, 141 and 149 ms; I did not find the cause of each.

## Weak
- From 1–3 m, hedges, leaves, dancers and passengers are coarse single strokes; engine and carriages are rough within 2 m.
- A soft reddish smear along the tops of the parapets at middle distance.
- The step between the Temeraire's water and the near river can still be seen.
- The two yellow willows behind the right parapet are plain, round and alike.
- Between z 5.8 and 8 the far bank breaks up into flecks while his strokes give way to invented ones.
- The old road bridge is only meant to be seen across the water; you cannot walk to it.
- Tried in a phone-shaped window, not on a real phone.

## Best poses
`{steps:N}` lets N seconds go by first.
- the train passing the landing: "1.9,7.4,.6,-.1,{steps:4.5}"
- on the bridge, the next train coming: "3.8,14,0,-.1,{steps:67}"
- the Temeraire from the jetty: "-28,32.4,-1.745,.06,{steps:45}"
- bridge and stairs from the bank: "-24,30,1.75,.12,{steps:4}"
- under the stairs, looking back at the bridge: "-8,24,2.4,.15,{steps:5}"
- the fields, with the train crossing: "58,14,-1.4,.03,{steps:5}"
